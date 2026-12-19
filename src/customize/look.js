// Her current look (outfit + hair), saved on the device.
// New kinds of customisation (makeup, accessories...) add their own field here with a default.
import { load, save } from '../core/save.js';

const SAVE_KEY = 'milas-room-outfit-v1';
export const look = load(SAVE_KEY, { shirt: 0, pants: 0, dress: -1, shoes: 0, hair: 0, hairColor: 1, ribbon: 0 });
export function saveLook() { save(SAVE_KEY, look); }
