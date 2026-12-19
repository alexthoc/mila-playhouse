// Tiny tween system: tween(seconds, k => ...) returns a promise that resolves when it ends.
// updateTweens(dt) is called once per frame by core/loop.js.

const tweens = [];
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export function tween(dur, fn, e = ease) {
  return new Promise((resolve) => tweens.push({ t: 0, dur, fn, e, resolve }));
}
export function updateTweens(dt) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    tw.t = Math.min(tw.t + dt, tw.dur);
    tw.fn(tw.e(tw.t / tw.dur));
    if (tw.t >= tw.dur) { tweens.splice(i, 1); tw.resolve(); }
  }
}
export const wait = (s) => tween(s, () => {});
export function angleLerp(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return a + d * t;
}
