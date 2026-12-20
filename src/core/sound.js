// Sound effects, made on the fly with Web Audio (no sound files: nothing to download, nothing to license).
//
// Each object or room makes its own sounds from the small building blocks here:
//   sfx((ctx, out, t) => { tone(ctx, out, t, {...}); noise(ctx, out, t + 0.1, {...}); })
// The recipe gets the audio context, where to connect, and the start time. It is only called when sound
// is on and unlocked, so a silent game costs nothing. Recipes are plain functions of (ctx, out, t), so
// they also render in an OfflineAudioContext for testing.
//
// For a sound that goes on for a while (brushing, the TV), use loopSound(every, recipe): it plays the
// recipe every `every` seconds until you call the stop function it returns.
//
// iPad Safari only lets a page make sound after a tap, so the audio starts on her first touch.
// The round speaker button (#sound in index.html) turns all sound off or on; that is saved on the device.
// There is no background music, on purpose.
import { load, save } from './save.js';

const KEY = 'milas-room-sound-v1';
const settings = load(KEY, { muted: false });

let ctx = null;
let master = null;
let noiseBuf = null;

function setup() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.8;
  // a gentle limiter so several sounds at once never get harsh
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12; comp.ratio.value = 6;
  master.connect(comp).connect(ctx.destination);
  return ctx;
}

// Every tap tries to (re)start the audio: the first one unlocks it on iPad, and later ones wake it
// after Safari pauses it (switching apps, a phone call...).
function unlock() {
  if (settings.muted || !setup()) return;
  if (ctx.state !== 'running') {
    ctx.resume().catch(() => {});
    // older iOS also wants a sound started inside the tap
    const s = ctx.createBufferSource();
    s.buffer = ctx.createBuffer(1, 1, 22050);
    s.connect(ctx.destination);
    s.start(0);
  }
}
['pointerdown', 'touchend', 'click', 'keydown'].forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));

export const isMuted = () => settings.muted;
export function setMuted(m) {
  settings.muted = !!m;
  save(KEY, settings);
  if (ctx) {
    if (settings.muted) ctx.suspend().catch(() => {});
    else unlock();
  }
  showButton();
}

/** Play a sound recipe (ctx, out, t) => {...} now, or `delay` seconds from now. Quietly does nothing while muted. */
export function sfx(recipe, { delay = 0, volume = 1 } = {}) {
  if (settings.muted || !ctx || ctx.state !== 'running') return;
  const out = ctx.createGain();
  out.gain.value = volume;
  out.connect(master);
  try { recipe(ctx, out, ctx.currentTime + 0.01 + delay); } catch (e) { /* a broken sound never breaks the game */ }
  setTimeout(() => out.disconnect(), (delay + 4) * 1000);
}

/** Play a recipe every `every` seconds (a number, or a function giving the next gap) until stop() is called. */
export function loopSound(every, recipe, opts) {
  let timer = null;
  const next = () => {
    sfx(recipe, opts);
    timer = setTimeout(next, 1000 * (typeof every === 'function' ? every() : every));
  };
  next();
  return () => { clearTimeout(timer); timer = null; };
}

// ---------------------------------------------------------------------------
// building blocks for recipes
// ---------------------------------------------------------------------------
/** A shaped volume: quick rise to `gain`, then fade away over `decay` seconds. */
export function envelope(ctx, t, { gain = 0.3, attack = 0.005, hold = 0, decay = 0.3 } = {}) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.setValueAtTime(gain, t + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + decay);
  return g;
}

/**
 * One note. freq can glide to `to` (Hz) over the note. type: 'sine' | 'triangle' | 'square' | 'sawtooth'.
 * filter: optional { type: 'lowpass' | 'bandpass' | 'highpass', freq, q }.
 */
export function tone(ctx, out, t, { freq = 440, to = null, type = 'sine', gain = 0.2, attack = 0.005, hold = 0, decay = 0.3, filter = null } = {}) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  const len = attack + hold + decay;
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  const env = envelope(ctx, t, { gain, attack, hold, decay });
  let node = o;
  if (filter) node = node.connect(makeFilter(ctx, filter));
  node.connect(env).connect(out);
  o.start(t);
  o.stop(t + len + 0.05);
  return o;
}

/** A burst of hiss (crunches, swishes, brushing). filter as for tone(); `to` sweeps the filter. */
export function noise(ctx, out, t, { gain = 0.2, attack = 0.003, hold = 0, decay = 0.1, filter = { type: 'bandpass', freq: 2000, q: 1 }, to = null } = {}) {
  if (!noiseBuf || noiseBuf.sampleRate !== ctx.sampleRate) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  const len = attack + hold + decay;
  const f = makeFilter(ctx, filter);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + len);
  const env = envelope(ctx, t, { gain, attack, hold, decay });
  s.connect(f).connect(env).connect(out);
  s.start(t, Math.random() * 0.5);
  s.stop(t + len + 0.05);
  return s;
}

function makeFilter(ctx, { type = 'lowpass', freq = 2000, q = 1 } = {}) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}

// ---------------------------------------------------------------------------
// the mute button
// ---------------------------------------------------------------------------
const ICON_ON = '<svg viewBox="0 0 48 48"><path d="M8 18h8l11-9v30l-11-9H8z" fill="#7a5aa6"/><path d="M32 17c3 2 4 4.5 4 7s-1 5-4 7M36 11c5 3.5 7 8 7 13s-2 9.5-7 13" fill="none" stroke="#7a5aa6" stroke-width="4" stroke-linecap="round"/></svg>';
const ICON_OFF = '<svg viewBox="0 0 48 48"><path d="M8 18h8l11-9v30l-11-9H8z" fill="#b9a9d0"/><path d="M33 18l12 12M45 18L33 30" stroke="#ff5f98" stroke-width="4.5" stroke-linecap="round"/></svg>';
let button = null;
function showButton() {
  if (!button) return;
  button.innerHTML = settings.muted ? ICON_OFF : ICON_ON;
  button.classList.toggle('off', settings.muted);
}
function hookButton() {
  button = document.getElementById('sound');
  if (!button) return;
  showButton();
  button.addEventListener('click', (e) => { e.stopPropagation(); setMuted(!settings.muted); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hookButton);
else hookButton();

// for automated tests
window.__milasSound = {
  get muted() { return settings.muted; },
  setMuted,
  get state() { return ctx ? ctx.state : 'none'; },
};
