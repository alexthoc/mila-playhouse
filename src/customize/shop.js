// Locked clothes and hairstyles: a catalogue entry with a `price` (in coins) starts locked.
// A price of 0 works the same: she still buys it, it just costs nothing.
// Locked clothes are sold in the mall's clothes shop (mall/shops/clothes/); the closet leaves them out until then.
// In a panel, a locked item shows a padlock and its price. The first tap makes the price a big green "buy"
// button on the item; tapping it again spends the coins, unlocks it for good and puts it on. Without enough
// coins the item and the coin counter give a little shake. No words needed.
import { coins, isUnlocked, buy, shakeCoins, COIN_SVG } from '../core/coins.js';

const LOCK_SVG = '<svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="12" rx="3" fill="#b9a6d3"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#b9a6d3" stroke-width="3"/><circle cx="12" cy="16" r="2" fill="#fff"/></svg>';

let asking = null; // the key of the locked item showing its big buy button, if any

export const shopKey = (list, item) => `${list}:${item.id}`;
export const isLocked = (list, item) => item.price != null && !isUnlocked(shopKey(list, item));

/**
 * Dress up a panel button `b` for a catalogue item. Returns true if the item is locked.
 * onPick() runs when she taps an unlocked item, or right after she buys a locked one.
 * redraw() re-renders the panel (to show or hide the buy button).
 * tryOn(): optional (the mall's clothes shop). The first tap on a locked item shows it on her, enough coins or not.
 */
export function shopButton(b, list, item, onPick, redraw, tryOn = null) {
  const key = shopKey(list, item);
  if (!isLocked(list, item)) {
    b.addEventListener('click', () => { asking = null; onPick(); });
    return false;
  }
  b.classList.add('locked');
  if (asking === key && coins() >= item.price) b.classList.add('asking');
  b.insertAdjacentHTML('beforeend', `<div class="price">${COIN_SVG}<span>${item.price}</span></div><div class="lock">${LOCK_SVG}</div>`);
  b.addEventListener('click', () => {
    if (tryOn && asking !== key) { asking = key; tryOn(); redraw(); return; }
    if (coins() < item.price) {
      if (!tryOn) asking = null;
      shakeCoins();
      b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope');
      return;
    }
    if (asking !== key) { asking = key; redraw(); return; }
    asking = null;
    if (buy(key, item.price)) onPick();
  });
  return true;
}
/** Forget a half-done purchase (e.g. when the panel opens again). */
export function cancelAsking() { asking = null; }
