// 連線模組：以 6 碼房號配對。訊息用房號推導的金鑰做 AES-GCM 加密，
// 同時走多個公開 MQTT（WebSocket）中繼站，任一站可用就能玩。重複訊息由上層以版本號忽略。
(function () {
  const RELAYS = [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://test.mosquitto.org:8081/mqtt',
  ];
  const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // 去掉易混淆的 0 O 1 I
  const enc = new TextEncoder(), dec = new TextDecoder();
  const rnd = n => crypto.getRandomValues(new Uint8Array(n));
  const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');

  const newCode = () => Array.from(rnd(6), x => ALPHABET[x & 31]).join('');
  const cleanCode = s => String(s || '').toUpperCase().replace(/[^2-9A-HJ-NP-Z]/g, '').slice(0, 6);
  const newId = () => hex(rnd(12));

  async function derive(code) {
    const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('kaidan-files-v3'), iterations: 200000 }, base, 384));
    return {
      key: await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']),
      topic: 'kaidan-files/v3/' + hex(bits.slice(32)),
    };
  }

  // ---- 最小的 MQTT 3.1.1 用戶端（只用 QoS 0）----
  const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  function packet(type, body) {
    const len = []; let n = body.length;
    do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 128; len.push(b); } while (n);
    return Uint8Array.from([type, ...len, ...body]);
  }
  function relay(url, topic, onData, onStatus) {
    let ws, ping, retry, note, wait = 1000, up = false, stopped = false, buf = new Uint8Array(0);
    // 字條留在中繼站上（MQTT retain），之後才來的人也收得到；內容是空的就代表撕掉
    const post = () => note && ws.send(packet(0x31, [...str(topic + '/open'), ...note]));
    const setUp = x => { if (x !== up) { up = x; onStatus(); } };
    function open() {
      clearTimeout(retry);
      if (stopped) return;
      buf = new Uint8Array(0);
      let sock;
      try { sock = ws = new WebSocket(url, 'mqtt'); } catch { retry = setTimeout(open, wait); wait = Math.min(wait * 2, 15000); return; } // 瀏覽器直接不准連
      sock.binaryType = 'arraybuffer';
      const giveUp = setTimeout(() => sock.close(), 10000);
      sock.onopen = () => sock.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 30, ...str('kf' + hex(rnd(9)))]));
      sock.onmessage = e => {
        const add = new Uint8Array(e.data), all = new Uint8Array(buf.length + add.length);
        all.set(buf); all.set(add, buf.length); buf = all;
        for (;;) {
          let i = 1, n = 0, m = 1, b;
          do { if (i >= buf.length) return; b = buf[i++]; n += (b & 127) * m; m *= 128; } while (b & 128 && i < 5);
          if (buf.length < i + n) return;
          const type = buf[0] >> 4, body = buf.slice(i, i + n);
          buf = buf.slice(i + n);
          if (type === 2) {
            if (body[1] !== 0) return sock.close();
            sock.send(packet(0x82, [0, 1, ...str(topic), 0, ...str(topic + '/open'), 0]));
          } else if (type === 9) {
            clearTimeout(giveUp); wait = 1000;
            clearInterval(ping); ping = setInterval(() => sock.readyState === 1 && sock.send(Uint8Array.of(0xc0, 0)), 20000);
            post(); setUp(true);
          } else if (type === 3) {
            onData(body.slice(2 + (body[0] << 8 | body[1])));
          }
        }
      };
      sock.onclose = () => {
        clearTimeout(giveUp);
        if (sock !== ws) return;
        clearInterval(ping); setUp(false);
        if (!stopped) { retry = setTimeout(open, wait); wait = Math.min(wait * 2, 15000); }
      };
    }
    open();
    return {
      get up() { return up; },
      send(bytes) { if (up && ws.readyState === 1) ws.send(packet(0x30, [...str(topic), ...bytes])); },
      leaveNote(bytes) { note = bytes; if (up && ws.readyState === 1) post(); },
      wake() { if (!up || ws.readyState !== 1) { wait = 1000; const old = ws; ws = null; try { old.close(); } catch {} clearInterval(ping); setUp(false); open(); } },
      stop() { stopped = true; clearTimeout(retry); clearInterval(ping); ws?.close(); },
    };
  }

  // join(code, 自己的 id, 收到訊息, 連線狀態改變) → { send, note, wake, stop, online }
  async function join(code, me, onMessage, onStatus) {
    const { key, topic } = await derive(code);
    const seen = new Set();
    async function onData(bytes) {
      try {
        if (bytes.length < 29 || bytes.length > 20000) return;
        const tag = hex(bytes.slice(0, 12));
        if (seen.has(tag)) return; // 同一則訊息從另一個中繼站又來一次
        const raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12));
        if (seen.has(tag)) return;
        seen.add(tag); if (seen.size > 500) seen.delete(seen.values().next().value);
        const m = JSON.parse(dec.decode(raw));
        if (m && m.from !== me && (!m.to || m.to === me)) onMessage(m);
      } catch { /* 不是我們的訊息，忽略 */ }
    }
    async function seal(m) {
      const iv = rnd(12);
      const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify({ ...m, from: me }))));
      const out = new Uint8Array(12 + body.length); out.set(iv); out.set(body, 12);
      return out;
    }
    const status = () => onStatus(links.some(l => l.up));
    const links = [];
    for (const u of RELAYS) links.push(relay(u, topic, onData, status));
    return {
      get online() { return links.some(l => l.up); },
      async send(m) {
        const out = await seal(m);
        links.forEach(l => l.send(out));
      },
      async note(m) {
        const out = m ? await seal(m) : new Uint8Array(0);
        links.forEach(l => l.leaveNote(out));
      },
      wake() { links.forEach(l => l.wake()); },
      stop() { links.forEach(l => l.stop()); },
    };
  }

  window.Net = { newCode, cleanCode, newId, join };
})();
