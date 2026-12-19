// Everything she can wear from the closet. Add new items at the END of a list: saved outfits remember items by position.
// Each item's 'style' / 'pattern' must be one that customize/clothes.js (3D) and customize/icons.js (panel picture) know how to draw.

export const OUTFITS = {
  shirts: [
    { id: 'heart', name: 'Heart Tee', color: '#ff8fb8', color2: '#ffffff', pattern: 'heart' },
    { id: 'star', name: 'Sunny Star Top', color: '#ffd45c', color2: '#ff9f43', pattern: 'star' },
    { id: 'stripe', name: 'Mint Stripes', color: '#6fd6c0', color2: '#ffffff', pattern: 'stripes' },
  ],
  pants: [
    { id: 'jeans', name: 'Blue Jeans', color: '#4f78d1', style: 'long' },
    { id: 'leggings', name: 'Purple Leggings', color: '#a678e6', style: 'slim' },
    { id: 'shorts', name: 'Denim Shorts', color: '#73a9ec', style: 'shorts' },
  ],
  dresses: [
    { id: 'princess', name: 'Princess Gown', color: '#c3a2ff', color2: '#f4e9ff', style: 'gown' },
    { id: 'sunflower', name: 'Sunflower Dress', color: '#ffc928', color2: '#ffffff', style: 'dots' },
    { id: 'party', name: 'Party Dress', color: '#ff5f78', color2: '#ff9db0', style: 'tiered' },
  ],
  shoes: [
    { id: 'sneakers', name: 'Pink Sneakers', color: '#ff74a6', style: 'sneaker' },
    { id: 'ruby', name: 'Ruby Sparkle Shoes', color: '#e3264a', style: 'flat' },
    { id: 'boots', name: 'Rain Boots', color: '#ffd23f', style: 'boot' },
  ],
};
