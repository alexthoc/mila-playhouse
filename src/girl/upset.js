// When her mood gets low she shows it: an angry stomp when the bar turns orange, and a tantrum on the floor when it
// reaches the bottom of its slow drift. Each happens once on the way down, not over and over: only after something has
// cheered her up can it happen again. It waits until she's just standing around, and a tap ends it: she gets up and goes.
import { onTick } from '../core/loop.js';
import { camera, roomView } from '../core/engine.js';
import { load, save } from '../core/save.js';
import { mood, DRIFT_FLOOR } from '../core/mood.js';
import { game } from '../core/state.js';
import { stayingStation } from '../core/stations.js';
import { girl, act, isActing, isWalking, isSitting, turnTo } from './girl.js';

const KEY = 'milas-room-upset-v1';
const ORANGE = 0.3;                    // the bar's colour is orange from here down
const LOWEST = DRIFT_FLOOR + 0.001;
const STEPS = [
  null,
  'stomp',
  'tantrum', // she gets up again at the end
];
const shown = load(KEY, { step: 0 });  // how far down she has already shown it
const remember = (step) => { shown.step = step; save(KEY, shown); };

const CALM = 1.2; // seconds of standing around before she starts
let still = 0;
const free = () => game.state === 'idle' && girl.visible && !stayingStation() && !isWalking() && !isSitting() && !isActing();

onTick((dt) => {
  const level = mood(), step = level <= LOWEST ? 2 : level <= ORANGE ? 1 : 0;
  // cheered up again (a little further than the line itself, so she doesn't go back and forth over it)
  if (shown.step === 2 && level > LOWEST + 0.05) remember(1);
  if (shown.step === 1 && level > ORANGE + 0.03) remember(0);
  still = free() ? still + dt : 0;
  if (step <= shown.step || still < CALM) return;
  remember(step);
  // so we can see it: towards us, or half sideways where we look at her straight from the side (the mall, the playground)
  turnTo(Math.atan2(camera.position.x - girl.position.x, camera.position.z - girl.position.z) + (roomView() ? 0.95 : 0));
  act(STEPS[step]);
});

// for automated tests
window.__milasUpset = { act, get acting() { return isActing(); }, get step() { return shown.step; } };
