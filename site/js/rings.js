import { LEVELS, BOARDS, startOf, isHome, turn, inverse } from './rings-core.js';
import { el, button, svg, store } from './ui.js';

export { LEVELS };
export const title = 'Entangled Rings';
export const rule = 'Turn the two rings until every bead sits on its own number. The rings share beads, so each turn disturbs the other ring. White beads are in the wrong place.';

const COLORS = ['#f0563f', '#58a6ff'], NAMES = ['red', 'blue'];
const arrow = (m) => 'RB'[m.ring] + (m.dir > 0 ? '↻' : '↺');
const still = matchMedia('(prefers-reduced-motion: reduce)');

export function mount({ level, stage, controls, say, win }) {
  const B = BOARDS[level.board], key = 'tricks-' + level.board;
  let beads = startOf(level), history = [], recording = null, queue = [], busy = false, alive = true, done = false;
  let tricks = store(key) ?? [];

  const width = Math.max(...B.circles.map((c) => c.x + c.r)) + 20;
  const root = svg('svg', { viewBox: `0 48 ${width} 264`, 'aria-label': 'Two rings of numbered beads' });
  B.circles.forEach((c, i) => {
    root.prepend(svg('circle', { cx: c.x, cy: c.y, r: c.r, fill: 'none', stroke: '#0f3038', 'stroke-width': 38 }));
    root.append(svg('circle', { cx: c.x, cy: c.y, r: c.r, fill: 'none', stroke: COLORS[i], 'stroke-width': 3, opacity: .75 }));
  });
  const ringOf = (place) => B.rings.findIndex((r) => r.includes(place));
  const shared = (place) => B.rings.every((r) => r.includes(place));
  B.places.forEach(([x, y], i) => {
    const c = B.circles[ringOf(i)], d = Math.hypot(x - c.x, y - c.y), k = (d - 29) / d;
    const inner = !shared(i) && B.circles.some((o) => Math.hypot(x - o.x, y - o.y) < o.r - 5);
    const [tx, ty] = inner ? [x, y - 27] : shared(i) ? [x, y + (y > c.y ? 29 : -29)] : [c.x + (x - c.x) * k, c.y + (y - c.y) * k];
    root.append(svg('circle', { cx: x, cy: y, r: 17, fill: '#0a2229' }));
    const t = svg('text', { x: tx, y: ty, fill: '#b9d0d0', style: 'font-size:12px' }); t.textContent = i + 1; root.append(t);
  });
  const nodes = B.places.map((_, id) => {
    const disc = svg('circle', { r: 15.5 }), t = svg('text', {}); t.textContent = id + 1;
    const n = svg('g', {}, disc, t); root.append(n);
    return { n, disc, t };
  });
  stage.append(root);

  function draw(move = null, f = 0) {
    beads.forEach((id, place) => {
      let [x, y] = B.places[place];
      const k = move ? B.rings[move.ring].indexOf(place) : -1;
      if (k >= 0) {
        const c = B.circles[move.ring], a = (((c.turn ?? 0) + (360 * (k + move.dir * f)) / c.n) * Math.PI) / 180;
        x = c.x + c.r * Math.cos(a); y = c.y + c.r * Math.sin(a);
      }
      const { n, disc, t } = nodes[id], home = id === place && !move;
      n.setAttribute('transform', `translate(${x} ${y})`);
      disc.setAttribute('fill', home ? (shared(id) ? '#c79bff' : COLORS[ringOf(id)]) : '#fff8e8');
      t.setAttribute('fill', '#10252b');
    });
  }
  function animate(move) {
    return new Promise((res) => {
      if (still.matches) return res();
      const t0 = performance.now(), ms = queue.length > 2 ? 110 : 170;
      (function tick(now) {
        const f = Math.min(1, Math.max(0, (now - t0) / ms));
        draw(move, f);
        if (f < 1 && alive) requestAnimationFrame(tick); else res();
      })(t0);
    });
  }
  async function play(moves, note = true) {
    if (note) {
      history.push(moves);
      if (recording) recording.push(...moves);
    }
    queue.push(...moves); panel();
    if (busy) return;
    busy = true;
    while (queue.length && alive) { const m = queue.shift(); await animate(m); beads = turn(B, beads, m); draw(); }
    busy = false;
    if (!alive) return;
    if (isHome(beads) && history.length) { done = true; win('Solved. Every bead is home.'); } else if (done) { done = false; say(''); }
    panel();
  }

  const turns = el('div', { className: 'row' }, ...[0, 1].flatMap((r) => [-1, 1].map((d) =>
    button(`${NAMES[r]} ${d > 0 ? '↻' : '↺'}`, () => play([{ ring: r, dir: d }]), { className: 'ring' + r, 'aria-label': `Turn the ${NAMES[r]} ring ${d > 0 ? 'clockwise' : 'anticlockwise'}` }))));
  const box = el('div');
  controls.append(turns, box);
  function panel() {
    const kids = [el('div', { className: 'row' },
      button('Undo', () => { const m = history.pop(); if (m) { if (recording) recording = recording.slice(0, -m.length); play(inverse(m), false); } }, { disabled: !history.length }),
      button('Start again', () => { queue = []; if (busy) return; beads = startOf(level); history = []; recording = null; done = false; say(''); draw(); panel(); }, { disabled: !history.length || busy }),
      recording
        ? button('Save trick', () => { if (recording.length) { tricks = [...tricks, recording]; store(key, tricks); } recording = null; panel(); }, { className: 'main' })
        : button('Record a trick', () => { recording = []; panel(); }))];
    if (recording) kids.push(el('p', { className: 'turns', textContent: 'Recording: ' + (recording.map(arrow).join(' ') || 'make some turns, then save them as one button.') }));
    tricks.forEach((t, i) => kids.push(el('div', { className: 'row trick' },
      el('span', { textContent: `Trick ${i + 1}: ${t.map(arrow).join(' ')}` }),
      button('Play', () => play(t)), button('Play backwards', () => play(inverse(t))),
      button('Delete', () => { tricks = tricks.filter((x) => x !== t); store(key, tricks); panel(); }))));
    box.replaceChildren(...kids);
  }
  draw(); panel();
  return () => { alive = false; };
}
