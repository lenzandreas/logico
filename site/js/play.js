// One wall: nails, a rope and a picture. Handles drawing, input and testing.
import { tighten, word, hangs, passes } from './rope.js';
import { curve, gap, LEFT, RIGHT } from './laid.js';
import { broken, judge } from './levels.js';
import { el, button } from './dom.js';

const W = 360, TOP = 62, H = 430;
const COLOR = { red: '#f0563f', blue: '#58a6ff', gold: '#f5bd3d', white: '#fff8e8' };
const near = (p, q, d) => Math.hypot(p[0] - q[0], p[1] - q[1]) < d;
const copy = (pts) => pts.map((p) => [...p]);
const TRAY = [[36, 372], [78, 372], [282, 372], [324, 372], [36, 408]];

/**
 * level: see levels.js; goal may be empty (the workbench).
 * saved / save: the state to continue from, and a function that keeps it.
 * art: SVG text for the frame. win: called once a test succeeds.
 */
export function mount({ level, stage, controls, say, saved, save, art, win }) {
  const laid = level.kind === 'laid', goal = level.goal;
  const cv = el('canvas', { role: 'img', 'aria-label': 'A wall with nails, a rope and a picture. Drag to play.' }), g = cv.getContext('2d');
  cv.style.aspectRatio = `${W} / ${H - TOP}`;
  stage.append(cv);
  let image = null;
  const setArt = (svg) => { const im = new Image(); im.onload = () => { image = im; }; im.src = 'data:image/svg+xml,' + encodeURIComponent(svg); };
  setArt(art);

  // ---- state: `now` is what the player made; `pts` is the rope on screen -----
  const rope0 = laid ? curve(level.rope) : null;
  const blank = () => (laid ? { spots: level.nails.map(() => null) } : { pts: [LEFT, [165, 306], [186, 300]], tied: false });
  const fits = (s) => (laid ? s?.spots?.length === level.nails.length : Array.isArray(s?.pts) && s.pts.length > 1 && typeof s.tied === 'boolean');
  let now = fits(saved) ? saved : blank();
  let pts = laid ? rope0 : copy(now.pts), past = [], future = [];
  let pulled = new Set(), showing = false, falling = false, slack = 0, drop = 0, speed = 0, run = 0, frame = 0, bead = -1;
  let drag = null;

  const clone = (s) => (laid ? { spots: s.spots.map((p) => p && [...p]) } : { pts: copy(s.pts), tied: s.tied });
  const nails = () => (laid ? level.nails.flatMap((n, i) => (now.spots[i] ? [{ ...n, x: now.spots[i][0], y: now.spots[i][1] }] : [])) : level.nails);
  const ready = () => (laid ? now.spots.every(Boolean) : now.tied);
  const rope = () => (laid ? rope0 : now.pts);
  const keep = () => save(laid ? now : { pts: now.pts.map((p) => p.map((v) => Math.round(v * 10) / 10)), tied: now.tied });

  // ---- controls ---------------------------------------------------------------
  const bTest = button('Test it', test, { className: 'main' });
  const bUndo = button('Undo', () => travel(past, future)), bRedo = button('Redo', () => travel(future, past));
  const bFollow = button('Follow the rope', () => { bead = 0; });
  const bClear = button(laid ? 'Remove nails' : 'Unwind all', () => { remember(); now = blank(); settle(); });
  const lines = el('ul', { className: 'goal' }, ...goal.map((l) => el('li', { textContent: l.text })));
  controls.append(el('div', { className: 'row' }, ...(goal.length ? [bTest] : []), bUndo, bRedo, bClear, bFollow), lines);

  function remember() { past.push(clone(now)); if (past.length > 300) past.shift(); future = []; }
  function travel(from, to) { if (!from.length || drag) return; to.push(clone(now)); now = from.pop(); settle(); }
  function settle(message = '') {
    run++; pull([]); for (const li of lines.children) li.className = '';
    say(message); refresh(); keep();
  }
  function refresh() { bTest.disabled = !ready(); bUndo.disabled = !past.length; bRedo.disabled = !future.length; }

  // Pulling nails always starts again from the rope as the player left it.
  // A laid rope is drawn loose until it is tested; `show` pulls it tight.
  function pull(ids, show = ids.length > 0) {
    pulled = new Set(ids); drop = speed = slack = 0; showing = show;
    if (laid || now.tied) pts = copy(rope());
    falling = ready() && (show || !laid) && !hangs(word(rope(), nails()), ids);
  }

  async function test() {
    const me = ++run, w = word(rope(), nails()), wrong = judge(w, goal), over = broken(w, level.nails);
    for (const li of lines.children) li.className = '';
    if (over.length) { pull([]); say(`The ${over[0].color} nail breaks. The rope passes over it ${passes(w, over[0].id)} times.`); return; }
    for (const [i, line] of goal.entries()) {
      const ids = wrong[i] ?? line.sets[Math.floor(Math.random() * line.sets.length)];
      pull(ids, true); say(`${line.text} …`);
      await new Promise((r) => setTimeout(r, falling ? 1450 : 1000));
      if (me !== run) return;
      lines.children[i].className = wrong[i] ? 'bad' : 'good';
      if (wrong[i]) {
        const names = ids.map((id) => level.nails[id - 1].color).join(' and ');
        say(`${ids.length ? `Without ${names}, it` : 'It'} ${line.hang ? 'falls' : 'still hangs'}. ${line.hang ? 'It should stay.' : 'It should fall.'}`);
        return;
      }
    }
    pull([], laid); win();
  }

  // ---- input --------------------------------------------------------------------
  const at = (e) => { const b = cv.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * W, TOP + ((e.clientY - b.top) / b.height) * (H - TOP)]; };
  const inside = ([x, y], m) => [Math.min(W - m, Math.max(m, x)), Math.min(H - m, Math.max(TOP + m, y))];
  // A pulled nail floats above its hole; it answers in both places.
  const LIFT = 40;
  const hits = (p, id, [x, y]) => near(p, [x, y], 24) || (pulled.has(id) && near(p, [x, y - LIFT], 24));
  function toggle(id) {
    if (!ready()) return;
    run++;
    const next = new Set(pulled); if (!next.delete(id)) next.add(id);
    pull([...next]);
    say(next.size ? `${falling ? 'It falls.' : 'It hangs.'} Tap a nail again to put it back.` : '');
  }
  cv.onpointerdown = (e) => {
    const p = at(e);
    if (laid) {
      const i = level.nails.findIndex((n, k) => hits(p, n.id, now.spots[k] ?? TRAY[k]));
      if (i >= 0) { e.preventDefault(); drag = { i, from: p, at: null, lift: e.pointerType === 'touch' ? 34 : 0 }; cv.setPointerCapture(e.pointerId); }
      return;
    }
    const nail = level.nails.find((n) => hits(p, n.id, [n.x, n.y]));
    if (now.tied && nail) return toggle(nail.id);
    if (!near(p, now.tied ? RIGHT : now.pts.at(-1), 46)) return;
    e.preventDefault(); remember();
    if (now.tied) now = { pts: now.pts, tied: false };
    run++; pull([]); pts = now.pts; say('');
    for (const li of lines.children) li.className = '';
    drag = { turns: word(now.pts, level.nails).length }; cv.setPointerCapture(e.pointerId);
    lay(p); refresh();
  };
  // The rope lies exactly where the finger went, then pulls itself tight.
  // Each pass over a nail becomes one step for Undo.
  function lay(p) {
    const q = inside(p, 6);
    if (near(q, now.pts.at(-1), 0.5)) return;
    const before = now.pts.length < 900 ? clone(now) : null;
    now.pts.push(q);
    const turns = word(now.pts, level.nails).length;
    if (turns > drag.turns && drag.turns > 0 && before) past.push(before);
    drag.turns = turns;
  }
  cv.onpointermove = (e) => {
    if (!drag) return;
    if (laid) {
      const p = at(e);
      if (!drag.at && near(p, drag.from, 6)) return;
      if (!drag.at) { run++; pull([]); say(''); for (const li of lines.children) li.className = ''; }
      drag.at = inside([p[0], p[1] - drag.lift], 8);
      return;
    }
    const all = e.getCoalescedEvents?.() ?? [];
    for (const c of all.length ? all : [e]) lay(at(c));
  };
  // A nail needs room: move it off the rope, without crossing the rope.
  function place(p) {
    if (gap(p, rope0) >= 9) return p;
    const crosses = (q) => { for (let t = 0.1; t <= 1; t += 0.1) if (gap([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], rope0) < Math.min(1.2, gap(p, rope0) * 0.8)) return true; return false; };
    for (let r = 2; r <= 24; r += 2) for (let a = 0; a < 24; a++) {
      const q = [p[0] + r * Math.cos((a * Math.PI) / 12), p[1] + r * Math.sin((a * Math.PI) / 12)];
      if (gap(q, rope0) >= 9 && !crosses(q)) return q;
    }
    return null;
  }
  cv.onpointerup = cv.onpointercancel = () => {
    if (!drag) return;
    const d = drag; drag = null;
    if (laid) {
      if (!d.at) return now.spots[d.i] ? toggle(d.i + 1) : undefined;
      const spot = d.at[1] > 326 ? null : place(d.at);
      if (!spot && d.at[1] <= 326) return settle('There is no room for a nail there.');
      if (spot && now.spots.some((s, k) => k !== d.i && s && near(s, spot, 17))) return settle('Another nail is already there.');
      remember(); now.spots[d.i] = spot; settle(ready() ? (goal.length ? 'Test it, or tap a nail to pull it.' : '') : '');
      return;
    }
    if (near(now.pts.at(-1), RIGHT, 34)) {
      now.pts.push([...RIGHT]); now.tied = true;
      const w = word(now.pts, level.nails);
      settle(w.length ? (goal.length ? 'Fastened. Test it, or tap a nail to pull it.' : 'Fastened. Tap nails to pull them.') : 'That does not hang at all.');
    } else { settle(); }
  };

  // ---- drawing --------------------------------------------------------------------
  function step() {
    const active = nails().filter((n) => !pulled.has(n.id));
    if (falling) {
      for (let i = 0; i < 110; i++) tighten(pts, active, { near: 6, spread: 6, min: 4, max: 11 });
      let len = 0;
      for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (len < 100 || ++slack > 34) { speed += 1; drop = Math.min(H, drop + speed); }
    } else if (!laid) {
      if (!pulled.size) pts = now.pts;
      for (let i = 0; i < 14; i++) tighten(pts, active, { spread: level.nails.length > 3 ? 21 : 18 });
    } else if (showing) for (let i = 0; i < 16; i++) tighten(pts, active);
    draw();
    frame = requestAnimationFrame(step);
  }
  const line = (from, to) => { g.beginPath(); for (let i = from; i <= to; i++) i === from ? g.moveTo(...pts[i]) : g.lineTo(...pts[i]); g.stroke(); };
  function draw() {
    const w = Math.round(cv.clientWidth * devicePixelRatio);
    if (w && cv.width !== w) { cv.width = w; cv.height = Math.round((w * (H - TOP)) / W); }
    const k = cv.width / W;
    g.setTransform(k, 0, 0, k, 0, -TOP * k); g.clearRect(0, 0, W, H + TOP);
    g.lineJoin = g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const dots = level.nails.map((n, i) => ({ ...n, p: laid ? (drag?.i === i && drag.at) || now.spots[i] || TRAY[i] : [n.x, n.y] }));
    for (const { id, p } of dots) {
      if (pulled.has(id)) { g.fillStyle = '#0a2229'; g.beginPath(); g.arc(...p, 3.5, 0, 7); g.fill(); }
      else { g.fillStyle = '#0a222980'; g.beginPath(); g.arc(p[0] + 2, p[1] + 4, 9, 0, 7); g.fill(); }
    }
    g.save(); g.translate(0, drop);
    frameAndPicture();
    // The rope darkens from its first ring to its last, so it can be followed.
    const n = pts.length - 1, parts = Math.min(28, n);
    for (let i = 0; i < parts; i++) {
      const a = Math.floor((i * n) / parts), b = Math.floor(((i + 1) * n) / parts), t = i / parts;
      g.lineCap = 'butt'; g.strokeStyle = '#3a2610'; g.lineWidth = 4.8; line(a, b);
      g.strokeStyle = `rgb(${250 - 38 * t} ${236 - 110 * t} ${198 - 140 * t})`; g.lineCap = 'round'; g.lineWidth = 2.9; line(Math.max(0, a - 1), b);
    }
    if (bead >= 0) {
      bead += 1 / 330; if (bead >= 1) bead = -1;
      else { const p = pts[Math.min(n, Math.floor(bead * n))]; g.fillStyle = '#fff'; g.strokeStyle = '#3a2610'; g.lineWidth = 2; g.beginPath(); g.arc(...p, 6, 0, 7); g.fill(); g.stroke(); }
    }
    if (!laid && !now.tied) {
      const p = pts.at(-1);
      g.fillStyle = '#d47e3a'; g.strokeStyle = '#3a2610'; g.lineWidth = 2; g.beginPath(); g.arc(...p, 10, 0, 7); g.fill(); g.stroke();
      if (!drag) { g.strokeStyle = '#ffffff70'; g.beginPath(); g.arc(...p, 15 + 2 * Math.sin(performance.now() / 300), 0, 7); g.stroke(); }
    }
    g.restore();
    const wound = level.nails.some((x) => x.most) ? word(rope(), nails()) : null;
    for (const { id, color, p, most } of dots) {
      const out = pulled.has(id), y = out ? p[1] - LIFT : p[1];
      g.globalAlpha = out ? 0.55 : 1;
      g.fillStyle = COLOR[color]; g.beginPath(); g.arc(p[0], y, 9, 0, 7); g.fill();
      g.fillStyle = '#10252b'; g.font = '600 11px Figtree, system-ui, sans-serif'; g.fillText(color[0].toUpperCase(), p[0], y + 0.5);
      if (most) {
        const c = passes(wound, id);
        g.font = '600 14px Figtree, system-ui, sans-serif'; g.fillStyle = c > most ? '#ff8a75' : '#f6eedc';
        g.fillText(`${c} of ${most}`, p[0], 92);
      }
      g.globalAlpha = 1;
    }
  }
  function frameAndPicture() {
    g.fillStyle = '#0a222966'; g.fillRect(118, 350, 132, 78);
    g.fillStyle = '#a86f35'; g.fillRect(112, 342, 136, 80);
    g.fillStyle = '#d79a55'; g.fillRect(115, 345, 130, 74);
    g.fillStyle = '#f6eedc'; g.fillRect(121, 351, 118, 62);
    if (image) g.drawImage(image, 126, 355, 108, 54);
    g.strokeStyle = '#f5bd3d'; g.lineWidth = 3;
    for (const p of [LEFT, RIGHT]) { g.beginPath(); g.arc(...p, 6, 0, 7); g.stroke(); }
  }
  refresh(); pull([]); step();
  return { setArt, stop() { cancelAnimationFrame(frame); run++; } };
}
