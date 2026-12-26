// The math test at school: a big sheet of paper with three sums, which Mila really has to work out.
// She taps the numbers beside the paper (or types them on the laptop's keyboard). The pink arrow goes to the next
// empty box, and once every box is filled in it hands the test in. Then the teacher's pen puts a green tick or a
// red cross next to each sum, and after a few seconds the paper goes away.
// objects/school-desk.js gives her the test when she has been sitting for a moment. Getting one wrong has no other
// effect: school must stay fun, so it never lowers her mood.
import { wait } from '../core/tween.js';
import { game } from '../core/state.js';
import { sfx, tone, noise } from '../core/sound.js';

const SUMS = 3;
const MAX_X = 19, MAX_Y = 9; // x + y: x stays below 20, y below 10
const LOOK = 3;              // seconds to look at the ticks and crosses

const upTo = (n) => 1 + Math.floor(Math.random() * n);
function makeSums() {
  const sums = [];
  while (sums.length < SUMS) {
    const x = upTo(MAX_X), y = upTo(MAX_Y);
    if (!sums.some((s) => s.x === x && s.y === y)) sums.push({ x, y });
  }
  return sums;
}

// her name, the way she writes it herself: wobbly pencil lines, letters of all sizes that don't stay on the line
const NAME = `<svg class="name" viewBox="0 0 200 100" role="img" aria-label="Mila">
  <path d="M9 78 C13 59 11 39 20 13"/><path d="M18 17 C25 34 36 42 41 61 C46 44 60 32 63 9 C70 33 66 60 77 88"/>
  <path d="M97 52 C99 61 95 69 99 77"/><path d="M95 33 C98 30 101 35 96 36"/>
  <path d="M121 4 C124 27 116 52 122 84"/>
  <path d="M180 57 C168 43 146 55 148 74 C150 95 172 92 178 72 C181 65 180 59 181 53"/><path d="M182 49 C179 67 183 82 193 95"/>
</svg>`;
const TICK = '<svg viewBox="0 0 100 100" role="img" aria-label="Right"><path pathLength="1" d="M12 56 C22 64 30 74 37 87 C48 56 66 30 92 10"/></svg>';
const CROSS = '<svg viewBox="0 0 100 100" role="img" aria-label="Wrong"><path pathLength="1" d="M17 15 C38 36 62 62 85 87"/><path pathLength="1" d="M84 13 C62 34 38 60 14 86"/></svg>';
const ARROW = '<svg viewBox="0 0 100 100"><path d="M16 50H80M54 23L82 50L54 77"/></svg>';
const RUBBER = '<svg viewBox="0 0 100 100"><path d="M34 22H90V78H34L8 50Z"/><path d="M50 39L72 61M72 39L50 61"/></svg>';

const scratch = (ctx, out, t) => { // the pencil on the paper
  [0, 0.07].forEach((d) => noise(ctx, out, t + d, { gain: 0.09, decay: 0.05, filter: { type: 'bandpass', freq: 3200, q: 1.5 }, to: 2300 }));
};
const paper = (ctx, out, t) => noise(ctx, out, t, { gain: 0.12, attack: 0.08, decay: 0.25, filter: { type: 'highpass', freq: 1800 } });
const right = (ctx, out, t) => [784, 1175].forEach((freq, i) => tone(ctx, out, t + i * 0.1, { freq, gain: 0.16, decay: 0.4 }));
const wrong = (ctx, out, t) => tone(ctx, out, t, { freq: 294, to: 220, type: 'triangle', gain: 0.14, decay: 0.3 });

let now = null; // the test on screen: { sums, press }

/** Give her a test. Resolves when it has been marked and taken away again. */
export async function mathTest() {
  if (now) return;
  const before = game.state;
  game.state = 'busy'; // taps in the room do nothing meanwhile
  const sums = makeSums();
  const el = document.createElement('div');
  el.id = 'mathtest';
  el.innerHTML = `<div class="paper">${NAME}${sums.map(({ x, y }, i) =>
    `<div class="sum"><span class="x">${x}</span><span>+</span><span>${y}</span><span>=</span><button class="box" data-box="${i}" aria-label="${x} + ${y}"><span></span></button><span class="mark"></span></div>`).join('')}</div>
    <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-key="${n}"><span>${n}</span></button>`).join('')
    }<button class="rub" data-key="rub" aria-label="Rub out">${RUBBER}</button><button data-key="0"><span>0</span></button><button class="next" data-key="next" aria-label="Next">${ARROW}</button></div>`;
  document.body.appendChild(el);
  const boxes = [...el.querySelectorAll('.box')];
  const marks = [...el.querySelectorAll('.mark')];
  const next = el.querySelector('.next');
  const answers = sums.map(() => '');
  let at = 0, fresh = true; // the box she's writing in; fresh: her first number there replaces what it says

  const show = () => {
    boxes.forEach((b, i) => { b.firstChild.textContent = answers[i]; b.classList.toggle('on', i === at); });
    next.classList.toggle('ready', answers.every(Boolean));
  };
  const goTo = (i) => { at = i; fresh = true; show(); };

  let handIn;
  const handedIn = new Promise((resolve) => { handIn = resolve; });
  const press = (key) => {
    if (at < 0) return; // handed in
    if (key === 'next') {
      // the next empty box, going round from this one
      const empty = sums.map((_, k) => (at + 1 + k) % SUMS).find((i) => !answers[i]);
      if (empty === undefined) handIn();
      else goTo(empty);
      return;
    }
    if (key === 'rub') answers[at] = answers[at].slice(0, -1);
    else {
      const old = fresh ? '' : answers[at];
      if (old.length >= 2) return;
      answers[at] = old + key;
    }
    fresh = false;
    sfx(scratch);
    show();
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || at < 0) return;
    if (b.dataset.box) goTo(+b.dataset.box);
    else press(b.dataset.key);
  });
  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = /^\d$/.test(e.key) ? e.key : { Backspace: 'rub', Delete: 'rub', Enter: 'next', Tab: 'next', ArrowDown: 'next' }[e.key];
    if (!key) return;
    e.preventDefault();
    if (!e.repeat) press(key);
  };
  window.addEventListener('keydown', onKey);

  now = { sums, press };
  show();
  sfx(paper);
  await wait(0.05); // so it slides in
  el.classList.add('open');

  await handedIn;
  at = -1;
  window.removeEventListener('keydown', onKey);
  show();
  el.classList.add('marked');
  await wait(0.5);
  for (let i = 0; i < SUMS; i++) {
    const ok = +answers[i] === sums[i].x + sums[i].y;
    marks[i].innerHTML = ok ? TICK : CROSS;
    marks[i].classList.add(ok ? 'right' : 'wrong');
    sfx(ok ? right : wrong);
    await wait(0.6);
  }
  await wait(LOOK);
  sfx(paper);
  el.classList.remove('open');
  await wait(0.5);
  el.remove();
  now = null;
  game.state = before;
}

// hook for automated tests: press('0'..'9' | 'rub' | 'next')
window.__milasMathTest = {
  get open() { return !!now; },
  get sums() { return now ? now.sums : null; },
  press: (key) => now && now.press(String(key)),
};
