# Mila's Playhouse

A cosy, low-poly 3D house for Mila (7) to play in on the iPad. She walks from room to room, dresses up, eats, takes a bath, watches TV, plays with her two dogs and even goes to school. Everything is a tap, with pictures instead of words.

**Play it:** https://alexthoc.github.io/mila-playhouse/ (always the latest `main`). The version number is bottom right.

## What's in the game

**The house.** The hall is the middle of the house, with a coloured door to every room. Tap a door and she walks through it.

| Room | Door in the hall | What she can do there |
|---|---|---|
| Bedroom | pink, "MILA" | Closet (clothes), dressing table (hair and ribbons), bed (sleep, with a gentle snore), curtains (close them for bedtime), toy box (bounce the pink ball, or pick a bought toy to carry in her right hand) |
| Living room | yellow | Sit on the couch and watch TV, tap the Christmas tree for carols and flashing lights |
| Kitchen | green | Fridge snacks (cereal, sandwich, steak, and nachos once bought at the mall), sit on the green chair, wash the dishes at the sink |
| Bathroom | purple | Take a bath, brush her teeth at the sink |
| School playground | brown front door | A car ride to school, seen from the side like the mall. Go down the slide, ride the seesaw with a friend, eat a sandwich from her lunchbox on the bench. The school door leads to the classroom; tap the steel gate to drive home |
| Classroom | the school's door | Sit at her desk with classmates and a teacher |
| Mall | brown front door | A car ride to town, arriving in the parking lot. Hot chocolate and treats, pizza and ice cream, playing with toys, trying on and buying clothes, and an elevator between the floors. Tap the car to drive home |

**Getting around.** Tap the floor and she walks there, finding her way around the furniture. Things she can use have a little picture bubble above them; tap the thing itself, not the bubble. Doors show a bubble only until she has been through them once. Drag to turn the room a little.

**Dressing up.** The closet has tops, pants, dresses and shoes in a picture grid. A dress replaces the top and pants. The dressing table has 5 hairstyles, 3 hair colours and 5 ribbon colours (or no ribbon). Her look is remembered on the device.

**Family and pets.** Mom and Dad come and go through the front door and spend time in the rooms. One of them always comes along when she goes to the mall, on both floors, and is home again when she is. The two schnauzers, Snowy (black) and Chippie (salt and pepper), wander the house every few minutes. Tap one to pet it.

**Mood.** Her face and a bar top left show how happy she is. Every activity ends with a floating green smiley and a tinkle, which cheers her up. Her mood drifts down slowly while she plays.

**Sound.** Little sound effects made in code (barks, crunching, brushing, doors, carols). The speaker button top right mutes them.

## Reward coins

Mila earns coins for real chores. They show top right, and she spends them on locked items (they have a padlock and price): tap once to see the buy button, tap again to buy. Clothes are sold in the mall's clothes shop. Once bought, they are gone from the shop and in her closet at home. The Long Braid is at the dressing table.

| Item | Coins |
|---|---|
| Nachos (the mall's pizza place, then in the fridge) | 1 |
| Pop Star Top, Heart Leggings, Rumi Shorts, Rumi Boots | 2 |
| Rumi Jacket, Pop Star Dress, Rumi Sword (the mall's toy shop, then in the toy box) | 3 |
| Ice Princess Dress, Long Braid | 4 |

**Giving coins:** raise the number in [`coins-earned.js`](coins-earned.js) on `main` (only ever add to it). The game shows earned minus what she has spent on her iPad. For testing on the PC, an untracked `coins-local.js` with `window.MILA_COINS_LOCAL = 999;` overrides the number locally and is never published.

## Play it on the PC or iPad

**On this PC:** `game.js` is built from the source, so build it once after getting new code (needs [Node.js](https://nodejs.org)):

```
npm install
npm run build
```

Then double-click `index.html`. It works offline. A local build shows "local - <branch>" instead of a version number.

**On the iPad (same Wi-Fi):**
1. Double-click `serve-for-ipad.bat`. It builds the game first, then serves it. It needs Node.js (and uses Python too if it's there). Allow it through the Windows firewall if asked.
2. On the iPad, open Safari and go to the address the window shows, e.g. `http://192.168.x.x:8080`.
3. Share › **Add to Home Screen** makes it open full-screen like an app.

## Releases

Every merge to `main` is built by GitHub Actions, published to GitHub Pages and released as `v<major>.<n>` (tagged, with a GitHub release). The major number is in [`VERSION`](VERSION): bump it by one when a big enhancement is done, and the next release is `v<major>.0`. Pull request branches are never published; they are tested locally.

## Changing it

The source is in `src/`, split into folders (core engine, rooms, objects, customisation, pets, family) so several people or Claude threads can work at once without clashing. `game.js` is the bundled build that the page loads (three.js included). It is not kept in git.

How the code is organised, who owns which files and how to add rooms, objects and clothes: see [CLAUDE.md](CLAUDE.md).

## Ideas for later

Ideas and bugs live in [GitHub issues](https://github.com/alexthoc/mila-playhouse/issues): nicer sounds, coins from Home Assistant, saving her progress in the cloud so every device matches, and playing together on two iPads.
