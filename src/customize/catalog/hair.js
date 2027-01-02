// Hairstyles and hair colours. Add new entries at the END: saved looks remember them by position.
// A style with a `price` is locked until Mila buys it with coins (customize/shop.js).
// A new style id also needs its 3D shape in customize/hair.js and its picture in customize/icons.js.

export const HAIR = {
  styles: [
    { id: 'pigtails', name: 'Pigtails' },
    { id: 'ponytail', name: 'Ponytail' },
    { id: 'short', name: 'Short' },
    { id: 'long', name: 'Long' },
    { id: 'braid', name: 'Long Braid', price: 4, twirl: true }, // twirl: she spins round to show it off
    { id: 'bun', name: 'Bun' },
    { id: 'shortbraid', name: 'Short Braid', twirl: true },
  ],
  colors: [
    { id: 'blond', name: 'Blond', color: '#f2c463' },
    { id: 'brown', name: 'Brown', color: '#6b3a22' },
    { id: 'black', name: 'Black', color: '#2b2226' },
  ],
  // ribbon and bow colours (bows on pigtails, ponytail and bun, a hair clip on short and long hair)
  ribbons: [
    { id: 'pink', name: 'Pink', color: '#ff74a6' },
    { id: 'red', name: 'Red', color: '#e8364f' },
    { id: 'purple', name: 'Purple', color: '#9b6dff' },
    { id: 'blue', name: 'Blue', color: '#3fa9f5' },
    { id: 'yellow', name: 'Yellow', color: '#ffc81f' },
    { id: 'none', name: 'No ribbon', color: null },
  ],
};

