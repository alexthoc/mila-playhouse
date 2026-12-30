// Everything she can wear from the closet. Add new items at the END of a list: saved outfits remember items by position.
// `rumi: true` shows the Rumi girl picture on its button instead of the item.
// An item with a `price` is locked until Mila buys it with coins in the mall's clothes shop. After that it's in her closet.
// Each item's 'style' / 'pattern' must be one that customize/clothes.js (3D) and customize/icons.js (panel picture) know how to draw.

export const OUTFITS = {
  shirts: [
    { id: 'heart', name: 'Heart Tee', color: '#ff8fb8', color2: '#ffffff', pattern: 'heart' },
    { id: 'star', name: 'Sunny Star Top', color: '#ffd45c', color2: '#ff9f43', pattern: 'star' },
    { id: 'stripe', name: 'Mint Stripes', color: '#6fd6c0', color2: '#ffffff', pattern: 'stripes' },
    { id: 'rainbow', name: 'Rainbow Tee', color: '#ffffff', color2: '#ffffff', pattern: 'rainbow' },
    { id: 'daisy', name: 'Daisy Top', color: '#9fd8ff', color2: '#ffffff', pattern: 'flower' },
    { id: 'elftop', name: 'Elf Top', color: '#e0312f', color2: '#ffffff', pattern: 'elf' },
    { id: 'pjtop', name: 'Moon Pajama Top', color: '#a9b8f5', color2: '#fff3b0', pattern: 'moons' },
    { id: 'popstar', name: 'Pop Star Top', color: '#7b4dff', color2: '#ffd23f', pattern: 'sparkle', price: 2 },
    { id: 'yellowjacket', name: 'Rumi Jacket', color: '#ffc928', color2: '#ffffff', pattern: 'jacket', price: 3, rumi: true },
  ],
  pants: [
    { id: 'jeans', name: 'Blue Jeans', color: '#4f78d1', style: 'long' },
    { id: 'leggings', name: 'Purple Leggings', color: '#a678e6', style: 'slim' },
    { id: 'shorts', name: 'Denim Shorts', color: '#73a9ec', style: 'shorts' },
    { id: 'tutu', name: 'Pink Tutu', color: '#ff9fc4', color2: '#ffd6e7', style: 'skirt' },
    { id: 'starry', name: 'Starry Leggings', color: '#3f4a9e', color2: '#ffe066', style: 'slim', pattern: 'stars' },
    { id: 'elfstripes', name: 'Elf Stripes', color: '#2f9e5b', color2: '#ffffff', style: 'slim', pattern: 'candy' },
    { id: 'pjpants', name: 'Moon Pajama Pants', color: '#a9b8f5', color2: '#fff3b0', style: 'long', pattern: 'moons' },
    { id: 'heartleggings', name: 'Heart Leggings', color: '#ff74a6', color2: '#ffffff', style: 'slim', pattern: 'hearts', price: 2 },
    { id: 'cutoffs', name: 'Rumi Shorts', color: '#7fa7dc', color2: '#eef4ff', style: 'shorts', pattern: 'frayed', price: 2, rumi: true },
  ],
  dresses: [
    { id: 'princess', name: 'Princess Gown', color: '#c3a2ff', color2: '#f4e9ff', style: 'gown' },
    { id: 'sunflower', name: 'Sunflower Dress', color: '#ffc928', color2: '#ffffff', style: 'dots' },
    { id: 'party', name: 'Party Dress', color: '#ff5f78', color2: '#ff9db0', style: 'tiered' },
    { id: 'rainbowdress', name: 'Rainbow Dress', color: '#ff7a9c', color2: '#ffffff', style: 'rainbow' },
    { id: 'snow', name: 'Snow Princess', color: '#8fd0ff', color2: '#eef8ff', style: 'gown' },
    { id: 'elfdress', name: 'Elf Dress', color: '#e0312f', color2: '#ffffff', style: 'elf' },
    { id: 'nightie', name: 'Moon Nightie', color: '#ffb3d1', color2: '#fff3b0', style: 'nightie' },
    { id: 'school', name: 'School Dress', color: '#1f3a7a', color2: '#ffffff', style: 'gingham' },
    { id: 'popstardress', name: 'Pop Star Dress', color: '#a35cff', color2: '#ffd23f', style: 'popstar', price: 3 },
    { id: 'icequeen', name: 'Ice Princess Dress', color: '#6cc8f5', color2: '#e8f8ff', style: 'ice', price: 4 },
    { id: 'ballerina', name: 'Ballerina Tutu', color: '#ff9cc6', color2: '#ffd9ea', style: 'ballet', price: 1 },
  ],
  shoes: [
    { id: 'sneakers', name: 'Pink Sneakers', color: '#ff74a6', style: 'sneaker' },
    { id: 'ruby', name: 'Ruby Sparkle Shoes', color: '#e3264a', style: 'flat' },
    { id: 'boots', name: 'Rain Boots', color: '#ffd23f', style: 'boot' },
    { id: 'purple', name: 'Purple Sneakers', color: '#a678e6', style: 'sneaker' },
    { id: 'gold', name: 'Golden Party Shoes', color: '#f5c13d', style: 'flat' },
    { id: 'barefoot', name: 'Barefoot', color: '#f6c9a6', style: 'barefoot' },
    { id: 'elfshoes', name: 'Elf Shoes', color: '#2f9e5b', style: 'elf' },
    { id: 'schoolshoes', name: 'School Shoes', color: '#1c1c22', style: 'school' },
    { id: 'rumiboots', name: 'Rumi Boots', color: '#1c1c22', style: 'kneeboot', price: 2, rumi: true },
    { id: 'balletshoes', name: 'Ballet Shoes', color: '#ff8fbd', style: 'ballet', price: 1 },
  ],
  // worn under a dress, skirt or shorts, whatever shoes she has on; look.tights is -1 for none
  tights: [
    { id: 'pinktights', name: 'Pink Stockings', color: '#ffb9d6', price: 1 },
  ],
};
