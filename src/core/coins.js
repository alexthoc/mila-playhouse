// Coins: Mila's reward money. Alex gives coins for real-life chores, she spends them on locked things in the game.
//
// How many she has EARNED comes from coins-earned.js next to index.html, which Alex edits by hand (on GitHub, the
// Pages build publishes it with the game). It is read when the game starts and whenever the game comes back
// to the front, so a new coin shows up without a new build. What she SPENT and what she bought are saved on the
// device. Coins she has = earned - spent.
//
// Other code: coins(), isUnlocked(key), buy(key, price), shakeCoins(), onCoinsChange(fn).
// The round coin counter is #coins in index.html (top right, next to the sound button).
import { load, save } from './save.js';
import { sfx, tone } from './sound.js';

const KEY = 'milas-room-coins-v1';
// earned: the last number read from coins-earned.js (so it still shows offline); spent; unlocked: keys like 'shirts:popstar'
const wallet = load(KEY, { earned: 0, spent: 0, unlocked: [] });
const listeners = [];

export const coins = () => Math.max(0, wallet.earned - wallet.spent);
export const isUnlocked = (key) => wallet.unlocked.includes(key);
export function onCoinsChange(fn) { listeners.push(fn); }
function changed() {
  save(KEY, wallet);
  show();
  listeners.forEach((fn) => fn());
}

/** Spend `price` coins on `key`. Returns false (and shakes the counter) if she hasn't got enough. */
export function buy(key, price) {
  if (isUnlocked(key)) return true;
  if (coins() < price) { shakeCoins(); return false; }
  wallet.spent += price;
  wallet.unlocked.push(key);
  sfx(kaching);
  bump('spend');
  changed();
  return true;
}

// Load a small script file by name; resolves true if it was there.
function loadScript(name) {
  return new Promise((resolve) => {
    const tag = document.createElement('script');
    tag.src = name + '?t=' + Date.now();
    tag.onload = () => { tag.remove(); resolve(true); };
    tag.onerror = () => { tag.remove(); resolve(false); }; // missing or offline
    document.head.appendChild(tag);
  });
}
// For Alex's testing only: an untracked coins-local.js next to index.html (in .gitignore, never published) can set
// window.MILA_COINS_LOCAL = 999 to replace the earned number on his own PC. Not looked for on the live site.
const LIVE = location.hostname.endsWith('github.io');

/**
 * Read coins-earned.js again (and coins-local.js when testing). They are loaded as <script>s (not fetched), so
 * this also works when index.html is opened straight from a folder (file://), where browsers block fetch.
 * New coins make the counter jump and jingle.
 */
export async function refreshCoins() {
  if (!(await loadScript('coins-earned.js'))) return; // offline: keep the last known number
  let value = window.MILA_COINS_EARNED;
  if (!LIVE) {
    delete window.MILA_COINS_LOCAL;
    if ((await loadScript('coins-local.js')) && window.MILA_COINS_LOCAL != null) value = window.MILA_COINS_LOCAL;
  }
  const earned = Math.max(0, Math.floor(Number(value) || 0));
  if (earned === wallet.earned) return;
  const more = earned > wallet.earned;
  wallet.earned = earned;
  changed();
  if (more) { sfx(jingle); bump('earn'); }
}
refreshCoins();
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshCoins(); });

// ---------------------------------------------------------------------------
// sounds
// ---------------------------------------------------------------------------
// buying: a bright two-note "ka-ching"
function kaching(ctx, out, t) {
  tone(ctx, out, t, { freq: 1318, type: 'triangle', gain: 0.16, decay: 0.12 });
  tone(ctx, out, t + 0.08, { freq: 1976, type: 'triangle', gain: 0.18, decay: 0.45 });
  tone(ctx, out, t + 0.08, { freq: 3952, type: 'sine', gain: 0.05, decay: 0.3 });
}
// new coins arrived: a little rising coin jingle
function jingle(ctx, out, t) {
  [1568, 1976, 2349, 3136].forEach((f, i) => tone(ctx, out, t + i * 0.09, { freq: f, type: 'triangle', gain: 0.13, decay: 0.3 }));
}
// not enough coins: a soft low "uh-uh"
function nope(ctx, out, t) {
  tone(ctx, out, t, { freq: 330, to: 300, type: 'sine', gain: 0.18, decay: 0.16 });
  tone(ctx, out, t + 0.2, { freq: 262, to: 240, type: 'sine', gain: 0.18, decay: 0.22 });
}

// ---------------------------------------------------------------------------
// the coin counter
// ---------------------------------------------------------------------------
export const COIN_SVG = '<svg viewBox="0 0 48 48"><circle cx="24" cy="25" r="20" fill="#d99a1e"/><circle cx="24" cy="23" r="20" fill="#ffd23f"/><circle cx="24" cy="23" r="14.5" fill="none" stroke="#f0a91c" stroke-width="3"/><path d="M24 14.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" fill="#fff6c9"/><path d="M11 17a14 14 0 0 1 7-7" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.7"/></svg>';
let el = null, num = null;
function show() { if (num) num.textContent = String(coins()); }
function bump(kind) {
  if (!el) return;
  el.classList.remove('earn', 'spend', 'shake');
  void el.offsetWidth; // restart the animation
  el.classList.add(kind);
}
export function shakeCoins() {
  sfx(nope);
  bump('shake');
}
function hook() {
  el = document.getElementById('coins');
  if (!el) return;
  el.innerHTML = `<span class="coin">${COIN_SVG}</span><span class="num"></span>`;
  num = el.querySelector('.num');
  el.addEventListener('animationend', (e) => { if (e.target === el) el.classList.remove('earn', 'spend', 'shake'); });
  show();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
else hook();

// for automated tests
window.__milasCoins = {
  get coins() { return coins(); },
  get wallet() { return wallet; },
  refresh: refreshCoins,
  /** pretend coins-earned.js says `n` */
  setEarned(n) { wallet.earned = n; changed(); },
  buy,
};
