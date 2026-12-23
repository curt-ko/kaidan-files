// 所有音效都即時合成，不載入音檔。每個音效是一串「在第幾秒發出什麼聲音」。
{
let ctx = null, out = null, noiseBuf = null, on = true;
try { on = localStorage.getItem('kaidan.sound') !== 'off'; } catch {}

// 瀏覽器規定要先有點按或按鍵才能發聲
function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ctx) {
    ctx = new AC();
    out = ctx.createDynamicsCompressor(); // 幾個聲音疊在一起時不會破音
    out.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
for (const t of ['pointerdown', 'pointerup', 'keydown']) addEventListener(t, unlock, { capture: true, passive: true });

function env(at, len, vol, attack) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  g.connect(out);
  return g;
}
// 有音高的聲音：敲擊、鐘響
function tone(at, from, to, len, vol, type = 'sine') {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + len);
  o.connect(env(at, len, vol, 0.008));
  o.start(at); o.stop(at + len + 0.02);
}
// 沙沙聲：紙張摩擦、牌劃過空氣
function hiss(at, from, to, len, vol, attack = 0.006, q = 0.9) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = q;
  f.frequency.setValueAtTime(from, at);
  f.frequency.exponentialRampToValueAtTime(to, at + len);
  s.connect(f).connect(env(at, len, vol, attack));
  s.start(at, Math.random() * 0.4, len + 0.02);
}
const bell = (t, f, len, vol) => { tone(t, f, f * 0.99, len, vol); tone(t, f * 1.012, f * 0.995, len * 0.9, vol * 0.6); tone(t, f * 2.75, f * 2.72, len * 0.4, vol * 0.25); };

const SOUNDS = {
  // 自己的動作
  pick: t => { hiss(t, 2600, 4200, 0.09, 1.3); tone(t, 420, 560, 0.07, 0.2); },
  drop: t => { hiss(t, 3200, 1500, 0.1, 1.1); tone(t, 480, 330, 0.07, 0.15); },
  place: t => { hiss(t, 1900, 700, 0.09, 0.9); tone(t, 170, 75, 0.14, 0.5); },
  bounty: t => { tone(t, 150, 48, 0.24, 0.75); hiss(t, 1200, 350, 0.12, 0.9); bell(t + 0.07, 932, 0.6, 0.13); },
  discard: t => { hiss(t, 3400, 600, 0.24, 0.8, 0.04); tone(t + 0.2, 130, 70, 0.09, 0.25); },
  draw: t => { hiss(t, 900, 4200, 0.16, 0.7, 0.09); hiss(t + 0.17, 3800, 2600, 0.04, 0.5); },
  take: t => { hiss(t, 1500, 3600, 0.1, 0.6, 0.03); hiss(t + 0.12, 2400, 4400, 0.09, 0.6, 0.02); tone(t + 0.13, 520, 700, 0.09, 0.1); },
  got: t => { hiss(t, 2400, 1100, 0.07, 1); tone(t, 260, 150, 0.09, 0.3); },
  undo: t => { hiss(t, 700, 3000, 0.16, 0.5, 0.12); tone(t + 0.05, 620, 390, 0.13, 0.12, 'triangle'); },
  tick: t => { tone(t, 1150, 760, 0.05, 0.22, 'triangle'); hiss(t, 2600, 1500, 0.03, 0.4); }, // 限時最後三秒
  // 對手的動作：比自己的更低沉
  oppIn: t => { hiss(t, 260, 1500, 0.34, 0.9, 0.24, 1.4); tone(t, 92, 138, 0.36, 0.2); },
  oppPlay: t => { tone(t, 125, 40, 0.34, 0.85); hiss(t, 1300, 260, 0.16, 1); tone(t, 330, 120, 0.05, 0.25, 'triangle'); },
  oppBounty: t => { tone(t, 125, 38, 0.4, 0.85); hiss(t, 1300, 260, 0.16, 1); bell(t + 0.08, 466, 0.9, 0.17); },
  oppDiscard: t => { hiss(t, 2200, 380, 0.26, 0.95, 0.02); tone(t, 120, 62, 0.13, 0.4); },
  oppDraw: t => { hiss(t, 600, 2600, 0.22, 0.6, 0.13); },
  oppTake: t => { hiss(t, 900, 2600, 0.14, 0.7, 0.04); tone(t, 440, 330, 0.22, 0.13, 'triangle'); hiss(t + 0.36, 700, 2400, 0.2, 0.5, 0.12); },
  // 輪到自己：兩下敲門聲加一聲走音的鐘響
  turn: t => {
    for (const k of [0, 0.17]) { tone(t + k, 190, 70, 0.13, 0.5); tone(t + k, 900, 260, 0.035, 0.12, 'triangle'); }
    tone(t + 0.42, 622, 616, 1.1, 0.2); tone(t + 0.42, 629, 619, 1.0, 0.12); tone(t + 0.42, 1710, 1690, 0.45, 0.05);
  },
  // 開局與結算
  deal: t => { for (let i = 0; i < 8; i++) { hiss(t + i * 0.065, 1500 + i * 220, 3200 + i * 120, 0.055, 0.6); } tone(t + 0.52, 150, 62, 0.16, 0.4); },
  win: t => { [392, 494, 587].forEach((f, i) => bell(t + i * 0.15, f, 0.7, 0.18)); },
  lose: t => { [392, 370, 294].forEach((f, i) => bell(t + i * 0.2, f, 0.8, 0.16)); },
  tie: t => { bell(t, 440, 0.6, 0.16); bell(t + 0.22, 440, 0.8, 0.16); },
  matchWin: t => { [392, 494, 587, 784].forEach((f, i) => bell(t + i * 0.16, f, 0.8, 0.18)); [392, 494, 587, 784].forEach(f => bell(t + 0.78, f, 1.5, 0.1)); },
  matchLose: t => { [392, 370, 311, 233].forEach((f, i) => bell(t + i * 0.24, f, 1, 0.16)); tone(t + 0.98, 78, 52, 1.2, 0.4); },
  // 介面
  ui: t => { tone(t, 620, 470, 0.07, 0.34, 'triangle'); hiss(t, 2600, 1800, 0.04, 0.6); },
  open: t => { tone(t, 180, 66, 0.12, 0.45); hiss(t + 0.08, 420, 900, 0.34, 0.45, 0.2, 5); tone(t + 0.4, 160, 60, 0.12, 0.35); },
  ok: t => { bell(t, 784, 0.4, 0.14); },
  error: t => { tone(t, 185, 170, 0.11, 0.3, 'triangle'); tone(t + 0.14, 155, 140, 0.16, 0.3, 'triangle'); },
};

function play(name = 'turn') {
  if (!on || !ctx) return false;
  const run = () => SOUNDS[name](ctx.currentTime + 0.01);
  if (ctx.state === 'running') { run(); return true; }
  // 第一次點按時音效系統還在啟動，等它好了馬上補放；太久就算了
  const asked = performance.now();
  ctx.resume().then(() => performance.now() - asked < 400 && run()).catch(() => {});
  return false;
}
window.Sound = {
  play, names: Object.keys(SOUNDS),
  get on() { return on; },
  toggle() { on = !on; try { localStorage.setItem('kaidan.sound', on ? 'on' : 'off'); } catch {} unlock(); play('ok'); return on; },
};
}
