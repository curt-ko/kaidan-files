# 在 tools/brain 裡執行（zig 用 pip install ziglang 安裝）：
#   python3 -m ziglang cc -target wasm32-wasi -O3 -ffast-math -msimd128 -mexec-model=reactor -Wl,--strip-all -o hell.wasm wasm.c
#   python3 pack.py c.ck
# 把 hell.wasm 與權重（半精度）包成遊戲用的 brain.js
import struct,base64,sys
d=open(sys.argv[1],'rb').read();n=(len(d)-16)//3//4;w=struct.unpack('<%df'%n,d[16:16+4*n]);print(n,'個權重，最大',max(map(abs,w)))
W=base64.b64encode(struct.pack('<%de'%n,*w)).decode();C=base64.b64encode(open('hell.wasm','rb').read()).decode()
open('../../brain.js','w').write('''// 地獄難度的大腦：由四千萬局自我對局訓練出的神經網路，加上推演。由 tools/brain/pack.py 產生，請勿手改。
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.Brain = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const CODE = '%s';
  const NET = '%s';
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  let x;
  // 第一次用到才載入；裝置不支援時回傳 null
  function load() {
    if (x !== undefined) return x;
    try {
      x = new WebAssembly.Instance(new WebAssembly.Module(bytes(CODE))).exports;
      x._initialize(); new Uint8Array(x.memory.buffer).set(bytes(NET), x.weights()); x.init();
    } catch { x = null; }
    return x;
  }
  const move = c => ({ card: c & 127, to: c & 128 ? 'play' : 'discard', draw: c >> 8 === 5 ? 'deck' : c >> 8 });
  const seed = rnd => Math.floor(rnd() * 2 ** 32) | 0;
  function put(v, known, shown) {
    const out = [], add = a => out.push(a.length, ...a);
    add(v.hand); add(known); add(shown); out.push(v.oppHand, v.deck);
    for (const side of v.exp) side.forEach(add);
    v.disc.forEach(add);
    new Uint8Array(x.memory.buffer).set(out, x.input());
  }
  // 困難：每次 next() 推演 25 輪
  function* hard(v, known, rnd) {
    put(v, known, []); x.hstart(seed(rnd));
    for (let round = 24; ; round += 25) { const sure = !!x.hround(); yield { a: move(x.hbest()), round, sure, work: round + 1 }; }
  }
  // 牌庫連續八個自己的回合沒有減少，就一定要抽牌庫，牌局才會結束
  let stuck = { deck: -1, n: 0 };
  function stall(v) { stuck = stuck.deck === v.deck ? { deck: v.deck, n: stuck.n + 1 } : { deck: v.deck, n: 0 }; return stuck.n >= 8; }
  // 地獄：每次 next() 推演一輪。known：對手被看到拿走的牌；shown：我被對手看到拿走的牌
  const TAU = 2; // 網路估分的可信範圍
  function* think(v, known, shown, rnd, only = stall(v)) {
    put(v, known, shown);
    x.start(seed(rnd), 8, TAU, 8, only ? 1 : 0);
    for (let round = 0; ; round++) {
      const sure = !!x.round();
      yield { a: move(x.best()), round, sure, work: x.used() };
    }
  }
  // 多個執行緒各想一份，再把結果合起來選（算式同 brain.h 的 bround）
  const sums = () => Array.from(new Float64Array(x.memory.buffer, x.sums(), x.count() * 5));
  function merge(parts) {
    const s = parts[0].slice(); let b = 0, top = 0;
    for (const p of parts.slice(1)) for (let i = 0; i < s.length; i += 5) for (const k of [2, 3, 4]) s[i + k] += p[i + k];
    for (let i = 5; i < s.length; i += 5) {
      const n = s[i + 4], m = s[i + 2] / n, v = (s[i + 3] / n - m * m) / n + (n < 30 ? 20 / n : 0.01), w = 1 / (TAU * TAU);
      const y = ((s[i + 1] - s[1]) * w + m / v) / (w + 1 / v);
      if (y > top) { top = y; b = i; }
    }
    return move(s[b]);
  }
  return { load, hard, think, stall, sums, merge };
});
'''%(C,W))
