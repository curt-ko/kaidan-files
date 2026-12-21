// 輪到自己的提示音：兩下敲門聲加一聲走音的鐘響，全部即時合成，不載入音檔。
{
let ctx = null, on = true;
try { on = localStorage.getItem('kaidan.sound') !== 'off'; } catch {}

// 瀏覽器規定要先有點按或按鍵才能發聲
function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx ||= new AC();
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
for (const t of ['pointerdown', 'pointerup', 'keydown']) addEventListener(t, unlock, { capture: true, passive: true });

function tone(at, from, to, len, vol, type = 'sine') {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(ctx.destination);
  o.start(at); o.stop(at + len + 0.02);
}
function play() {
  if (!on || !ctx || ctx.state !== 'running') return false;
  const t = ctx.currentTime + 0.02;
  for (const k of [0, 0.17]) { tone(t + k, 190, 70, 0.13, 0.5); tone(t + k, 900, 260, 0.035, 0.12, 'triangle'); }
  tone(t + 0.42, 622, 616, 1.1, 0.2); tone(t + 0.42, 629, 619, 1.0, 0.12); tone(t + 0.42, 1710, 1690, 0.45, 0.05);
  return true;
}
window.Sound = {
  play,
  get on() { return on; },
  toggle() { on = !on; try { localStorage.setItem('kaidan.sound', on ? 'on' : 'off'); } catch {} unlock(); if (on) (ctx?.state === 'running' ? Promise.resolve() : ctx?.resume() ?? Promise.resolve()).then(play); return on; },
};
}
