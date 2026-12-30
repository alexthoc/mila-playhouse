// Her current look (outfit + hair), saved on the device.
// New kinds of customisation (makeup, accessories...) add their own field here with a default.
import { load, save } from '../core/save.js';
import { OUTFITS } from './catalog/clothes.js';
import { HAIR } from './catalog/hair.js';

const SAVE_KEY = 'milas-room-outfit-v1';
const DEFAULTS = { shirt: 0, pants: 0, dress: -1, shoes: 0, tights: -1, hair: 0, hairColor: 1, ribbon: 0 };
export const look = load(SAVE_KEY, { ...DEFAULTS });
export function saveLook() { save(SAVE_KEY, look); }

// A saved item this version doesn't have (saved by a newer version, or a bad value) falls back to
// the default, so the room still loads instead of getting stuck.
const LISTS = {
  shirt: OUTFITS.shirts, pants: OUTFITS.pants, dress: OUTFITS.dresses, shoes: OUTFITS.shoes, tights: OUTFITS.tights,
  hair: HAIR.styles, hairColor: HAIR.colors, ribbon: HAIR.ribbons,
};
for (const [key, list] of Object.entries(LISTS)) {
  const i = look[key];
  const ok = Number.isInteger(i) && i < list.length && (i >= 0 || ((key === 'dress' || key === 'tights') && i === -1));
  if (!ok) look[key] = DEFAULTS[key];
}
