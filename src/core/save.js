// Saving to the device (localStorage). Each feature keeps its own key so features never clash.
export function load(key, defaults) {
  const value = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (saved && typeof saved === 'object') Object.assign(value, saved);
  } catch (e) { /* storage unavailable */ }
  return value;
}
export function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
}
