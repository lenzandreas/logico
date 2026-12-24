import { LEVELS, canStand, collisions, isOpen } from './lockbox-core.js';
import { el, button, svg } from './ui.js';

export { LEVELS };
export const title = 'The Lockbox';
export const rule = 'Drag the rods to slide them. Two blocks can never share a square. Pull the red rod all the way to the right.';

export function mount({ level: L, stage, controls, say, win }) {
  const { n, slide: s } = L, size = n + 2 * s, len = n + s;
  let pos = Array(2 * n).fill(0), history = [], open = false;

  const root = svg('svg', { viewBox: `0 0 ${size} ${size}`, 'aria-label': 'Crossing rods with blocks' });
  root.append(svg('rect', { x: s - .08, y: s - .08, width: n + .16, height: n + .16, rx: .12, fill: '#0a2229' }));
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++)
    root.append(svg('rect', { x: s + c + .04, y: s + r + .04, width: .92, height: .92, rx: .08, fill: '#0f3038' }));
  const rods = L.rods.map((pattern, i) => {
    const row = i < n, line = s + (i % n), key = i === L.key;
    const body = key ? '#f0563f' : row ? '#d79a55' : '#e8cf9f', edge = key ? '#a52f1c' : row ? '#8f5a27' : '#a88a52';
    const g = svg('g', { class: 'rod' });
    const box = (a, b, w, h, p) => svg('rect', row ? { x: a, y: line + b, width: w, height: h, ...p } : { x: line + b, y: a, width: h, height: w, ...p });
    g.append(box(.06, .42, len - .12, .16, { rx: .06, fill: edge }));
    [...pattern].forEach((ch, k) => {
      if (ch === '#') g.append(box(k + .1, .1, .8, .8, { rx: .1, fill: edge }), box(k + .1, .1, .8, .72, { rx: .1, fill: body }));
    });
    root.append(g);
    return g;
  });
  const flash = svg('g', {}); root.append(flash);
  stage.append(root);

  const bUndo = button('Undo', () => { if (history.length) { pos = history.pop(); open = false; say(''); draw(); } });
  const bReset = button('Start again', () => { pos = Array(2 * n).fill(0); history = []; open = false; say(''); draw(); });
  controls.append(el('div', { className: 'row' }, bUndo, bReset));

  function draw() {
    rods.forEach((g, i) => {
      const d = open && i === L.key ? size + 1 : pos[i];
      g.classList.toggle('out', open && i === L.key);
      g.style.transform = i < n ? `translate(${d}px, 0)` : `translate(0, ${d}px)`;
    });
    bUndo.disabled = bReset.disabled = !history.length;
  }
  let timer = 0;
  function bump(next) {
    clearTimeout(timer);
    flash.replaceChildren(...collisions(L, next).map(([r, c]) =>
      svg('rect', { x: s + c + .02, y: s + r + .02, width: .96, height: .96, rx: .1, fill: 'none', stroke: '#fff8e8', 'stroke-width': .09 })));
    timer = setTimeout(() => flash.replaceChildren(), 450);
  }
  function step(i, d) {
    const next = [...pos]; next[i] += d;
    if (next[i] < 0 || next[i] > s) return false;
    if (!canStand(L, next)) { bump(next); return false; }
    pos = next;
    if (isOpen(L, pos)) { open = true; win('Solved. The red rod is free.'); }
    draw();
    return true;
  }

  // The direction of the drag decides between the two rods at a crossing.
  let grab = null;
  const at = (e) => { const b = root.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * size, ((e.clientY - b.top) / b.height) * size]; };
  root.onpointerdown = (e) => {
    if (open) return;
    e.preventDefault(); root.setPointerCapture(e.pointerId);
    const [x, y] = at(e);
    grab = { x, y, rod: -1, before: pos, row: Math.floor(y) - s, col: Math.floor(x) - s };
  };
  root.onpointermove = (e) => {
    if (!grab || open) return;
    const [x, y] = at(e);
    if (grab.rod < 0) {
      const dx = Math.abs(x - grab.x), dy = Math.abs(y - grab.y);
      if (Math.max(dx, dy) < .22) return;
      const isRow = dx > dy, k = isRow ? grab.row : grab.col;
      if (k < 0 || k >= n) { grab = null; return; }
      grab.rod = isRow ? k : n + k;
    }
    const axis = grab.rod < n ? 'x' : 'y';
    for (;;) {
      const d = (axis === 'x' ? x : y) - grab[axis];
      if (Math.abs(d) < .6) break;
      if (!step(grab.rod, Math.sign(d))) { grab[axis] = (axis === 'x' ? x : y) - Math.sign(d) * .59; break; }
      grab[axis] += Math.sign(d);
      if (open) break;
    }
  };
  root.onpointerup = root.onpointercancel = () => {
    if (grab && grab.before !== pos) { history.push(grab.before); draw(); }
    grab = null;
  };
  draw();
  return () => clearTimeout(timer);
}
