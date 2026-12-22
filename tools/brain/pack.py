# 在 tools/brain 裡執行：python3 pack.py c.ck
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
  let stuck = { deck: -1, n: 0 }; // 牌庫連續幾個回合沒有減少
  // 每次 next() 推演一輪。known：對手被看到拿走的牌；shown：我被對手看到拿走的牌
  function* think(v, known, shown, rnd) {
    const out = [];
    stuck = stuck.deck === v.deck ? { deck: v.deck, n: stuck.n + 1 } : { deck: v.deck, n: 0 };
    const put = a => out.push(a.length, ...a);
    put(v.hand); put(known); put(shown); out.push(v.oppHand, v.deck);
    for (const side of v.exp) side.forEach(put);
    v.disc.forEach(put);
    new Uint8Array(x.memory.buffer).set(out, x.input());
    x.start(Math.floor(rnd() * 2 ** 32) | 0, 8, 2, stuck.n >= 8 ? 1 : 0); // 拖太久就一定抽牌庫，牌局才會結束
    for (let round = 0; ; round++) {
      const sure = !!x.round(), c = x.best(), d = c >> 8;
      yield { a: { card: c & 127, to: c & 128 ? 'play' : 'discard', draw: d === 5 ? 'deck' : d }, round, sure, used: x.used() };
    }
  }
  return { load, think };
});
'''%(C,W))
