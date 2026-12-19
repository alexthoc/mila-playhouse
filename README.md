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

**Online:** https://alexthoc.github.io/mila-playhouse/ (always the latest `main`).

**On this PC:** the game file `game.js` is built from the source, so build it once after getting new code (needs [Node.js](https://nodejs.org)):

```
npm install
npm run build
```

Then double-click `index.html`. It works offline.

**On the iPad (same Wi-Fi):**
1. Double-click `serve-for-ipad.bat`. It builds the game first, then serves it. It needs Node.js (and uses Python too if it's there). Allow it through the Windows firewall if asked.
2. On the iPad, open Safari and go to the address the window shows, e.g. `http://192.168.x.x:8080`.
3. Share › **Add to Home Screen** makes it open full-screen like an app.

## Changing it

The source is in `src/`, split into folders so several people (or Claude threads) can work at once without clashing. `game.js` is the bundled build that the page loads (three.js included). It is not kept in git: run `npm run build` after editing, and GitHub Actions builds and publishes it when `main` changes.

How the code is organised and how to add rooms, objects and clothes: see [CLAUDE.md](CLAUDE.md).

## Ideas for next iterations
- More rooms and furniture you can move
- Needs (sleepy, hungry, bored) and actions like the bed or toy box
- A pet
