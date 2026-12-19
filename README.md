# Mila's Room (prototype v0.3)

A cosy, low-poly 3D bedroom for Mila. Tap the closet and she walks over, opens it and picks an outfit.

**What's in this version**
- One bedroom (bed, closet, bookshelf, window, fairy lights, toys, bean bag)
- The main character, a girl with pigtails, who idles, blinks, walks and twirls
- Little bubbles float above the things you can use. Tap a bubble (or the thing itself) and she walks over.
- The closet: 3 tops, 3 pants, 3 dresses and 3 pairs of shoes. A dress replaces the top and pants. Picking a top or pants takes the dress off.
- The dressing table: 4 hairstyles (pigtails, ponytail, short, long) in 3 colours (blond, brown, black)
- Tap anywhere on the floor and she walks there, finding her way around the furniture (a little pink ring shows where you tapped)
- Her outfit and hair are remembered on the device
- Drag to turn the room a little. Everything else is a tap.

## Play it

**On this PC:** double-click `index.html`. It works offline, no install needed.

**On the iPad (same Wi-Fi):**
1. Double-click `serve-for-ipad.bat`. It needs Python or Node.js on the PC. Allow it through the Windows firewall if asked.
2. On the iPad, open Safari and go to the address the window shows, e.g. `http://192.168.x.x:8080`.
3. Share › **Add to Home Screen** makes it open full-screen like an app.

## Changing it

The source is `src/main.js`. `game.js` is the bundled build that the page loads (three.js included). To rebuild after editing:

```
npm install
npm run build
```

## Ideas for next iterations
- More rooms and furniture you can move
- Needs (sleepy, hungry, bored) and actions like the bed or toy box
- A pet
- Hosting on GitHub Pages, then a Claude Project to add features in parallel
