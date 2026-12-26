// School desks: a little wooden desk with a chair, for the classroom (rooms/school/).
// makeDesk() builds one for the classmates; placeSchoolDesk() puts Mila's empty desk in the room:
// tap it and she walks over, the chair slides out, she sits down and it slides back in.
// She stays at her desk until the next tap, then the chair slides out again and she gets up.
// After a few seconds at her desk she gets a math test (math-test.js); when that's done she gets up by herself.
import * as THREE from 'three';
import { mat, mesh, rbox, heartPath } from '../core/helpers.js';
import { tween, wait } from '../core/tween.js';
import { burst } from '../core/sparkles.js';
import { registerStation, leaveStay } from '../core/stations.js';
import { addObstacle } from '../nav/nav.js';
import { girl, sitDown, standUp } from '../girl/girl.js';
import { makeBadge, floatSmiley, tapArea } from './props.js';
import { sfx, noise } from '../core/sound.js';
import { game } from '../core/state.js';
import { mathTest } from './math-test.js';

// a desk unit is built facing +z: the chair at the origin, the desk in front of it (+z)
export const SEAT_Y = 0.34;    // top of the chair seat
export const DESK_Z = 0.5;     // the desk's centre, in front of the chair
export const DESK_TOP = 0.58;  // height of the desk top
const DESK_W = 0.72, DESK_D = 0.46;

const G = {
  leg: new THREE.CylinderGeometry(0.018, 0.018, 1, 8),
  pencil: new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6),
};
const metal = mat('#8a9bb0', { metalness: 0.4, roughness: 0.45 });
const wood = mat('#e3b47c', { roughness: 0.7 });

function legs(group, w, d, h, y0 = 0) {
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => {
    const leg = mesh(G.leg, metal);
    leg.scale.y = h;
    leg.position.set(sx * w / 2, y0 + h / 2, sz * d / 2);
    group.add(leg);
  });
}

/** The chair alone (its seat centre at the origin's x/z), in a colour. */
function makeChair(color) {
  const chair = new THREE.Group();
  const seat = rbox(0.38, 0.04, 0.36, 0.015, mat(color, { roughness: 0.6 }));
  seat.position.y = SEAT_Y - 0.02;
  const back = rbox(0.38, 0.26, 0.04, 0.015, mat(color, { roughness: 0.6 }));
  back.position.set(0, SEAT_Y + 0.24, -0.17);
  chair.add(seat, back);
  legs(chair, 0.3, 0.28, SEAT_Y - 0.04);
  [-1, 1].forEach((s) => { // the back's two posts
    const post = mesh(G.leg, metal);
    post.scale.y = 0.16;
    post.position.set(s * 0.15, SEAT_Y + 0.06, -0.17);
    chair.add(post);
  });
  return chair;
}

const CHAIR_COLS = ['#ff9ec4', '#9fd8ff', '#ffd23f', '#8fdcb0', '#c9b2ff'];
const BOOK_COLS = ['#ff7a7a', '#6fb7ff', '#7ccf70', '#ffb020', '#b48be8'];

/** One desk with its chair. i picks the chair and book colours. Returns { group, chair }. */
export function makeDesk(i = 0) {
  const group = new THREE.Group();
  const desk = new THREE.Group();
  desk.position.z = DESK_Z;
  const top = rbox(DESK_W, 0.04, DESK_D, 0.015, wood);
  top.position.y = DESK_TOP - 0.02;
  const shelf = rbox(DESK_W - 0.06, 0.02, DESK_D - 0.08, 0.008, metal);
  shelf.position.y = DESK_TOP - 0.16;
  desk.add(top, shelf);
  legs(desk, DESK_W - 0.08, DESK_D - 0.08, DESK_TOP - 0.04);
  // an open book and a pencil
  const book = new THREE.Group();
  const cover = rbox(0.3, 0.012, 0.2, 0.004, BOOK_COLS[i % BOOK_COLS.length]);
  const pages = rbox(0.28, 0.012, 0.18, 0.004, '#ffffff');
  pages.position.y = 0.01;
  book.add(cover, pages);
  book.position.set(-0.06, DESK_TOP + 0.008, -0.02);
  book.rotation.y = (i % 3 - 1) * 0.15;
  const pencil = mesh(G.pencil, '#ffd23f');
  pencil.rotation.set(0, 0.4, Math.PI / 2);
  pencil.position.set(0.22, DESK_TOP + 0.01, 0.05);
  desk.add(book, pencil);
  const chair = makeChair(CHAIR_COLS[i % CHAIR_COLS.length]);
  group.add(desk, chair);
  return { group, chair };
}

/** Block out a desk and its chair on the walking grid (group already placed and turned). */
export function blockDesk(group) {
  group.updateMatrixWorld(true);
  const pts = [[-DESK_W / 2, DESK_Z + DESK_D / 2], [DESK_W / 2, DESK_Z + DESK_D / 2], [-DESK_W / 2, -0.2], [DESK_W / 2, -0.2]]
    .map(([x, z]) => group.localToWorld(new THREE.Vector3(x, 0, z)));
  addObstacle([Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x)), Math.min(...pts.map((p) => p.z)), Math.max(...pts.map((p) => p.z))]);
}

// the bubble: a desk with a book and a heart
const badge = makeBadge((g) => {
  g.fillStyle = '#e3b47c'; g.fillRect(-64, -6, 128, 16);
  g.fillStyle = '#8a9bb0'; g.fillRect(-56, 10, 8, 50); g.fillRect(48, 10, 8, 50);
  g.fillStyle = '#6fb7ff'; g.fillRect(-40, -18, 52, 12);
  g.fillStyle = '#ffffff'; g.fillRect(-36, -22, 44, 6);
  g.fillStyle = '#ffd23f'; g.save(); g.translate(36, -14); g.rotate(-0.3); g.fillRect(-22, -4, 44, 8); g.restore();
  g.fillStyle = '#ff74a6'; heartPath(g, 0, -78, 44);
});

// the chair scraping out and back in
function scrape(ctx, out, t) {
  noise(ctx, out, t, { gain: 0.12, attack: 0.05, decay: 0.25, filter: { type: 'bandpass', freq: 700, q: 2 }, to: 1100 });
}

const TEST_AFTER = 3; // seconds at her desk before the math test
let sitting = false;
let sat = 0; // counts the times she sat down, so a test never comes after she got up again
async function testSoon() {
  const mine = ++sat;
  await wait(TEST_AFTER);
  if (!sitting || mine !== sat || game.state !== 'idle') return;
  await mathTest();
  await leaveStay();
  floatSmiley(); // well done, whatever the marks
}
/** Put her own (empty) desk in the room at (x, z), turned by rotY (0 = she faces +z sitting there). */
export function placeSchoolDesk(parent, x, z, rotY) {
  const { group, chair } = makeDesk(3);
  group.position.set(x, 0, z);
  group.rotation.y = rotY;
  parent.add(group);
  blockDesk(group);
  const at = (lx, lz, y = 0) => group.localToWorld(new THREE.Vector3(lx, y, lz));
  const OUT = 0.32; // how far the chair slides out
  const spot = at(0, -0.62 - OUT);
  const badgeY = 1.55;
  badge.position.copy(at(0, DESK_Z * 0.5, badgeY));
  parent.add(badge);
  group.add(tapArea(0.85, 1.0, 1.1, 0, 0, DESK_Z / 2));
  const slide = (from, to) => tween(0.35, (k) => { chair.position.z = from + (to - from) * k; });
  registerStation({
    id: 'school-desk',
    spot,
    face: rotY,
    stay: true,
    // while she sits: look back at her from the board, so she and her classmates face the camera
    view: () => ({ pos: at(3.0, 4.6, 3.6), target: at(-0.5, 0.6, 0.3) }),
    targets: [group],
    badge, badgeY, phase: 1.3,
    async arrive() {
      sfx(scrape);
      await slide(0, -OUT);
      await sitDown(at(0, -OUT, SEAT_Y));
      // scoot in to the desk together with the chair
      sfx(scrape);
      const from = girl.position.clone();
      const to = from.clone().add(at(0, 0).sub(at(0, -OUT)));
      await tween(0.35, (k) => { chair.position.z = -OUT * (1 - k); girl.position.lerpVectors(from, to, k); });
      sitting = true;
      testSoon();
      burst(at(0, DESK_Z, DESK_TOP + 0.2), 20);
      await wait(0.3);
      floatSmiley();
    },
    async leave() {
      sitting = false;
      sfx(scrape);
      const from = girl.position.clone();
      const to = from.clone().add(at(0, -OUT).sub(at(0, 0)));
      await tween(0.3, (k) => { chair.position.z = -OUT * k; girl.position.lerpVectors(from, to, k); });
      await standUp(spot);
      await slide(-OUT, 0);
    },
  });
}

// hook for automated tests
window.__milasSchoolDesk = { get sitting() { return sitting; } };
