// The family's two miniature schnauzers. Rooms let them in with one line: placePets(room, 'roomname').
// Add a new pet by adding a look here (see dog.js for what the colours paint).
import { placePets as letIn } from './pets.js';

export const DOGS = [
  // salt & pepper, the bigger one
  { id: 'salt-pepper', fur: '#7f8084', fleck: '#d8d8d4', furnishings: '#dcdcd8', size: 1.0, hat: '#e0312f' },
  // all black, a bit smaller
  { id: 'black', fur: '#1c1c20', furnishings: '#36363c', size: 0.86, hat: '#2f9e5b' },
];

export const placePets = (room, id) => letIn(room, id, DOGS);
