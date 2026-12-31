# Mila's Room: how to work on it

A cosy low-poly 3D game for a 7-year-old on iPad. three.js, bundled with esbuild into `game.js`.

## Build and test

- `npm install`, then `npm run build` makes `game.js`. Open `index.html` to play.
- `game.js` is **not** in git. Never commit it. GitHub Actions builds every PR and publishes `main` to GitHub Pages.
- Only `main` is ever published. Never publish a PR branch. Alex tests PRs locally.
- `window.__milasRoom` has hooks for automated tests (open/close objects, choose clothes and hair, find paths, position, state). Headless Chromium works with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`. It runs slowly there, so wait on `__milasRoom.state` rather than fixed delays.

## Where things live

```
src/main.js              start-up only: imports the parts, builds the room, starts the loop
src/core/                shared engine. Change it only in its own small PR (see rules)
  engine.js              renderer, scene, camera, lights, `world` group, camera framing
  loop.js                main loop. Animate with onTick((dt, elapsed) => ...), never edit the loop (onLateTick: after all of those, her pose)
  tween.js               tween(seconds, k => ...), wait(), angleLerp()
  helpers.js             mat(), rbox(), mesh(), canvasTex(), heartPath(), starPath()
  sparkles.js            burst(position, count)
  state.js               game.state: 'idle' | 'busy' | 'panel'
  save.js                load(key, defaults) / save(key, value) in localStorage
  sound.js               sfx(recipe), loopSound(), tone(), noise(): Web Audio sound effects + the mute button
  stations.js            things she can use: registerStation(), the walk-over / panel / done flow
  coins.js               reward coins: counter top right, coins(), buy(key, price). Earned total comes from /coins-earned.js
  mood.js                her mood face + bar top left: cheerUp() / lowerMood(); floatSmiley() cheers her up, it drifts down slowly
src/nav/nav.js           walking grid + pathfinding. Furniture calls addObstacle() / addFootprint()
src/girl/girl.js         walkTo, turnTo, hop, twirl, sitting, blinking. Moves her like a doll: turn arms[i].pivot, legs[i].pivot, head;
                         arms[i].reach brings a hand to a place on her body (her mouth)
src/girl/mila.glb        her chibi 3D model (made with Meshy, cut into pieces: hair, shirt, shorts, trousers, sneakers...), packed into game.js
src/girl/glb.js          reads our .glb character files (Mila's, Mom's)
src/girl/model.js        reads mila.glb: pieces, bones; tint() / fabric() recolour a piece, wear() puts things made in code on her skeleton
src/girl/child.js        other children, sitting (the class): girls are Mila's body with other hair, eyes and clothes, boys have boy.glb
src/girl/upset.js        her stomp when her mood gets orange and her tantrum at the bottom (Meshy motions, played with act() in girl.js)
src/girl/pose.js         turns the doll's joints into a real pose each frame: Meshy's walk, bent knees and elbows
src/customize/           everything about how she looks
  catalog/               data: clothes.js, hair.js (add new items at the END of a list; `price: n` locks an item behind n coins, 0 is allowed;
                         priced clothes are sold in the mall's clothes shop and only show in the closet once bought)
  shop.js                locked items in the panels: padlock, price, tap twice to buy
  look.js                the saved look (one object, one save key)
  clothes.js, hair.js    the 3D pieces, applyOutfit(), applyHair()
  shoes.js               the shoes made in code (all but the sneakers) and her bare feet
  icons.js               the SVG pictures on panel buttons
  panels/                one panel per kind: closet.js, hair.js
  index.js               one import line per customisation kind
src/objects/             things she can use, one file each: closet.js, vanity.js, props.js (bubble + smiley)
  carry.js               the toy in her right hand (picked at toy-box.js): new carry toys go in its TOYS list
  dolls.js               Autumn and Melody, the dolls from the toy shop: Mila's body, small, with other hair and clothes
src/family/              Mom and Dad: index.js (who they are), family.js (their day), chibi.js + mom.glb, dad.glb (their 3D models, same style as Mila;
                         a new grown-up like that is one more .glb), dress-up.js (other grown-ups made from those two models with
                         other hair and clothes colours: likeMom(), likeDad(); the teacher and the shopkeepers), every-minute.js (when Dad dances and Mom waves)
src/pets/                the dogs: dog.js (model + poses), pets.js (what they do all day), index.js (the two dogs)
src/rooms/<room>/        one folder per room: index.js places everything, shell.js (walls/floor), furniture.js
src/rooms/playground/    the school playground, between the car and the classroom: seen flat from the side with its own view.js, painted with the
                         mall's paper.js; the things to play on are in src/objects/ (slide, seesaw, bench, school-gate)
src/rooms/ballet/        ballet class: steps.js (the poses and dances), dancers.js (the other girls, Mila's body in other tutus), furniture.js (with the mirror).
                         Tapping the teacher (src/objects/ballet-lesson.js) makes Mila do the next dance
src/mall/                the shopping mall, seen flat from the side: view.js (camera, taps), paper.js (flat look), layout.js, elevator.js, parking.js...
  parent.js              Mom or Dad, who always comes along: walks behind her, rides the elevator, drives home
  stand.js               the "coming soon" stand: the free place downstairs for the next shop
  shop.js                how a shop plugs in: placeShop(mall, slot, shop) and shopPanel()
  shops/<shop>/          one folder per shop: coffee, food, toys, clothes. shops/index.js says which slot each has
src/ui/panel.js          the shared side panel. Each feature registers its own mode with registerPanel()
src/ui/input.js          taps: the object opens it (its bubble does nothing), floor walks there
index.html               page + all CSS
coins-earned.js          coins Mila has earned for chores. Alex edits this by hand; published with the game
VERSION                  the major version number. Every push to main is released as v<major>.<n> (n counts up, kept as git tags);
                         bump this by one when an enhancement is done and the next push is v<major>.0. Shown bottom right
                         (a local build shows "local - <PR number or branch>", written by scripts/local-version.js)
coins-local.js           (untracked, ignored) testing only: `window.MILA_COINS_LOCAL = 999;` replaces the earned number locally
```

## Working in parallel: who owns what

Work is split into slices. A thread owns its slice and only edits files in it. Reading anything is fine.

| Slice | Owns | Examples |
|---|---|---|
| **Customisation** (one background thread) | `src/customize/**` | new clothes, hairstyles, makeup, accessories |
| **A room** (one thread per room) | `src/rooms/<room>/**` | kitchen, garden, bathroom |
| **An object** (one thread per object) | `src/objects/<object>.js` (+ its panel if it has one) | bed, toy box, bookshelf, a pet bowl |
| **Pets** (one thread) | `src/pets/**` | the two schnauzers, new tricks, a pet bed |
| **Mall** (one thread) | `src/mall/**` except `src/mall/shops/<shop>/` | street, elevator, look of the building |
| **A shop** (one thread per shop) | `src/mall/shops/<shop>/**` | new treats, toys, a new shop |
| **Core** (one change at a time) | `src/core/**`, `src/nav/**`, `src/girl/**`, `src/ui/**`, `src/main.js`, `index.html` | room switching, needs, sound |

Rules:

1. **Stay in your slice.** If you need something from a file you don't own, add it in a separate small "core" PR first, get it merged, then build on it. Say so in your PR.
2. **Add, don't rewrite.** New things are new files. Shared lists get one new line (an import, a `placeX(...)` call). Don't reformat or reorder lines you didn't need to touch.
3. **The few shared lines:**
   - An object goes into a room with one `placeX(room, x, z)` line in `src/rooms/<room>/index.js` (the "things she can use" block). The object thread adds that line, the room thread leaves the block alone.
   - A room lets the dogs in with one `placePets(room, '<room>')` line in its `index.js`. The pets thread adds it once the room is on `main`.
   - A customisation kind is one import line in `src/customize/index.js`.
   - New CSS goes at the end of the `<style>` block in `index.html`, under a comment naming the feature.
4. **Furniture that becomes usable** moves out of the room's `furniture.js` into `src/objects/<name>.js` in the object thread's PR (including its `addObstacle` line).
5. **Saved data:** clothes and hair are saved by position in their list, so only append to catalogue lists. A new kind of save (makeup, a pet's name...) adds a field with a default to `look.js` or uses its own key via `core/save.js`. Never rename `milas-room-outfit-v1`.
6. **Branches and PRs:** start from the latest `main`. Name the branch and PR after the change (`add-toy-box`, "Add toy box with toys to play with"), never generic names. Keep PRs small and merge them soon. If `main` moved, merge `main` into your branch before asking for review.
7. **Never commit `game.js`.**

## Design rules (from Alex)

- For a 7-year-old: big tap targets, no reading-heavy menus, no instruction or hint text. Pictures over words.
- Things she can use get a floating icon bubble above them (`objects/props.js`), registered with `registerStation()`. They open the shared side panel in their own mode. The bubble is the only sign, no glow on the floor or on the object, and it is only to look at: tapping it does nothing, she taps the object itself. So `targets` must be easy to tap; give thin or small things an invisible `tapArea()` (`objects/props.js`).
- Must run smoothly in iPad Safari: low-poly shapes, cached materials (`mat()`), no heavy post-processing.

## Adding things: quick recipes

**A new piece of clothing:** add an entry at the end of the right list in `customize/catalog/clothes.js`. Tops, shorts and trousers are pieces of her model with a fabric laid on them. If it uses a new `style` or `pattern`, draw it in `customize/clothes.js` or `customize/shoes.js` (3D; a new shape goes on her skeleton with `wear()`) and `customize/icons.js` (button picture).

**A new object she can use:** copy `objects/vanity.js` as a model. Build the mesh, give it a `FOOTPRINT`, a bubble icon, and export `placeX(parent, x, z)` that adds it, its footprint and bubble, and calls `registerStation({ id, spot, face, panel, ... })`. If it has a panel, register it with `registerPanel(id, { title, render })`. Then add the `placeX` line to the room.

**A new thing in a shop:** add an entry to the list at the top of `src/mall/shops/<shop>/index.js` (panel picture + 3D model; a `price` locks it behind coins).

**A new shop:** copy `src/mall/shops/coffee/`, paint its wall, floor and sign, and give it a slot in `shops/index.js`. The next one takes the place of the "coming soon" stand (`stand.js`): add that place to `SLOTS` in `layout.js`.

**A new room:** make `src/rooms/<room>/` like the bedroom, with `buildX()` that calls `setRoomBounds()`, builds the shell and furniture, and places objects. Switching between rooms doesn't exist yet: the first room thread adds it as a core PR first.
