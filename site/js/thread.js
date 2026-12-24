import { LEVELS, tighten, word, hangs, passes } from './thread-core.js';
import { el, button } from './ui.js';

export { LEVELS };
export const title = 'Hang by a Thread';
export const rule = 'Drag the rope’s loose end around the nails and fasten it to the empty ring, so that every line in the list comes true. The rope slides past itself.';

const W = 360, TOP = 62, H = 430, LEFT = [146, 336], RIGHT = [214, 336];
const COLOR = { red: '#f0563f', blue: '#58a6ff', gold: '#f5bd3d' };
const near = (p, q, d) => Math.hypot(p[0] - q[0], p[1] - q[1]) < d;
const copy = (pts) => pts.map((p) => [...p]);

export function mount({ level, stage, controls, say, win }) {
  const cv = el('canvas', { 'aria-label': 'Nails, rope and picture' }), g = cv.getContext('2d');
  cv.style.aspectRatio = `${W} / ${H - TOP}`;
  stage.append(cv);

  const loose = () => ({ pts: [LEFT, [165, 306], [186, 300]], tied: false });
  let { pts, tied } = loose();
  let history = [], pulled = new Set(), tiedRope = null;
  let dragging = false, falling = false, slack = 0, drop = 0, speed = 0, run = 0, frame = 0;

  const list = el('ul', { className: 'tests' }, ...level.tests.map((t) => el('li', { textContent: t.text })));
  const bTest = button('Test it', test, { className: 'main' });
  const bUndo = button('Undo', undo), bClear = button('Unwind all', () => { remember(); set(loose()); });
  controls.append(el('div', { className: 'row' }, bTest, bUndo, bClear), list);

  function remember() { history.push({ pts: copy(tiedRope ?? pts), tied }); }
  function set(s) {
    run++; pts = copy(s.pts); tied = s.tied; tiedRope = tied ? copy(pts) : null;
    pull([]); clearMarks(); say(''); buttons();
  }
  function undo() { if (history.length) set(history.pop()); }
  function clearMarks() { for (const li of list.children) li.className = ''; }
  function buttons() { bTest.disabled = !tied; bUndo.disabled = !history.length; }

  // Pulling nails always starts from the rope as it was fastened.
  function pull(ids) {
    pulled = new Set(ids);
    drop = speed = slack = 0; falling = false;
    if (!tied) return;
    pts = copy(tiedRope);
    falling = !hangs(word(tiedRope, level.nails), ids);
  }
  async function test() {
    const me = ++run, w = word(tiedRope, level.nails);
    clearMarks(); say('');
    for (const [i, t] of level.tests.entries()) {
      pull(t.pull); say(t.text + ' …');
      await new Promise((r) => setTimeout(r, falling ? 1500 : i ? 1000 : 500));
      if (me !== run) return;
      list.children[i].className = hangs(w, t.pull) === t.hangs ? 'good' : 'bad';
    }
    pull([]);
    if (passes(w, level.tests)) win('Solved. Exactly as asked.'); else say('Not yet. Tap a nail to pull it and watch the rope.');
  }

  const at = (e) => { const b = cv.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * W, TOP + ((e.clientY - b.top) / b.height) * (H - TOP)]; };
  cv.onpointerdown = (e) => {
    const p = at(e);
    const nail = level.nails.find((n) => near(p, [n.x, n.y], 26));
    if (tied && nail) {
      run++;
      const next = new Set(pulled);
      if (!next.delete(nail.id)) next.add(nail.id);
      pull([...next]);
      say(pulled.size ? (falling ? 'It falls.' : 'It holds.') + ' Tap the nail to put it back.' : '');
      return;
    }
    if (!near(p, tied ? RIGHT : pts.at(-1), 46)) return;
    e.preventDefault();
    remember();
    if (tied) { run++; pull([]); tied = false; tiedRope = null; }
    clearMarks(); say(''); buttons();
    dragging = true; cv.setPointerCapture(e.pointerId);
    move(p);
  };
  // The rope is laid exactly where the finger went, then pulls itself tight.
  function move([x, y]) {
    const q = [Math.min(W - 6, Math.max(6, x)), Math.min(H - 6, Math.max(TOP + 6, y))];
    if (!near(q, pts.at(-1), 0.5)) pts.push(q);
  }
  cv.onpointermove = (e) => {
    if (!dragging) return;
    const all = e.getCoalescedEvents?.() ?? [];
    for (const c of all.length ? all : [e]) move(at(c));
  };
  cv.onpointerup = cv.onpointercancel = () => {
    if (!dragging) return;
    dragging = false;
    if (near(pts.at(-1), RIGHT, 34)) {
      pts.push([...RIGHT]); tied = true; tiedRope = copy(pts);
      if (!hangs(word(pts, level.nails))) { falling = true; say('That does not hang at all.'); }
      else say('Fastened. Test it, or tap a nail to pull it.');
    }
    buttons();
  };

  function step() {
    const active = level.nails.filter((n) => !pulled.has(n.id));
    for (let i = 0; i < (falling ? 70 : 14); i++) tighten(pts, active);
    if (tied && !pulled.size && !falling) tiedRope = copy(pts);
    if (falling) {
      let len = 0;
      for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (len < 90 || ++slack > 45) { speed += 0.9; drop = Math.min(H, drop + speed); }
    }
    draw();
    frame = requestAnimationFrame(step);
  }
  function draw() {
    const w = Math.round(cv.clientWidth * devicePixelRatio);
    if (w && cv.width !== w) { cv.width = w; cv.height = Math.round((w * (H - TOP)) / W); }
    g.setTransform(cv.width / W, 0, 0, cv.width / W, 0, (-TOP * cv.width) / W);
    g.clearRect(0, 0, W, H + TOP);
    g.lineJoin = g.lineCap = 'round';
    for (const n of level.nails) {
      const out = pulled.has(n.id);
      g.beginPath(); g.arc(n.x, n.y, 3.5, 0, 7); g.fillStyle = '#0a2229'; g.fill();
      if (!out) { g.beginPath(); g.arc(n.x + 2, n.y + 4, 9, 0, 7); g.fillStyle = '#0a222980'; g.fill(); }
    }
    g.save(); g.translate(0, drop);
    picture();
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
    g.strokeStyle = '#4d3215'; g.lineWidth = 4.6; g.stroke();
    g.strokeStyle = '#ecd3a0'; g.lineWidth = 2.6; g.stroke();
    if (!tied) {
      const [x, y] = pts.at(-1);
      g.beginPath(); g.arc(x, y, 10, 0, 7); g.fillStyle = '#ecd3a0'; g.fill(); g.strokeStyle = '#4d3215'; g.lineWidth = 2; g.stroke();
    }
    g.restore();
    for (const n of level.nails) {
      const out = pulled.has(n.id), y = out ? n.y - 46 : n.y;
      g.beginPath(); g.arc(n.x, y, 9, 0, 7); g.fillStyle = COLOR[n.color]; g.globalAlpha = out ? 0.55 : 1; g.fill();
      g.fillStyle = '#10252b'; g.font = '700 11px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(n.color[0].toUpperCase(), n.x, y + 0.5); g.globalAlpha = 1;
    }
  }
  function picture() {
    g.fillStyle = '#0a222966'; g.fillRect(118, 350, 132, 78);
    g.fillStyle = '#a86f35'; g.fillRect(112, 342, 136, 80);
    g.fillStyle = '#d79a55'; g.fillRect(116, 346, 128, 72);
    g.fillStyle = '#f8d9a0'; g.fillRect(124, 354, 112, 56);
    g.save(); g.beginPath(); g.rect(124, 354, 112, 56); g.clip();
    g.fillStyle = '#f0563f'; g.beginPath(); g.arc(204, 376, 11, 0, 7); g.fill();
    g.fillStyle = '#2f7f88'; g.beginPath(); g.moveTo(110, 410); g.quadraticCurveTo(152, 356, 192, 410); g.fill();
    g.fillStyle = '#17424a'; g.beginPath(); g.moveTo(150, 412); g.quadraticCurveTo(204, 372, 250, 412); g.fill();
    g.restore();
    for (const [x, y] of [LEFT, RIGHT]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.strokeStyle = '#f5bd3d'; g.lineWidth = 3; g.stroke(); }
  }
  buttons(); step();
  return () => { cancelAnimationFrame(frame); run++; };
}
