// Which shop is where (one line each). Slots 0 and 1 are downstairs, right of the elevator; 2 and 3 upstairs.
// The place left of the elevator is kept free for a later shop (mall/stand.js).
import { placeShop } from '../shop.js';
import coffee from './coffee/index.js';
import food from './food/index.js';
import toys from './toys/index.js';
import clothes from './clothes/index.js';

export function placeShops(mall) {
  placeShop(mall, 0, coffee);
  placeShop(mall, 1, food);
  placeShop(mall, 2, toys);
  placeShop(mall, 3, clothes);
}
