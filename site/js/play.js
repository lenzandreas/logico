// One wall: nails, a rope and a picture. Handles drawing, input and testing.
import { tighten, word, hangs, passes } from './rope.js';
import { curve, gap, LEFT, RIGHT } from './laid.js';
import { broken, judge } from './levels.js';
import { NAIL } from './themes.js';
import { el, button } from './dom.js';

// Nails, picture and laid ropes live in this area. The wall shown around it is
// larger when the window allows, and the rope may go anywhere on it.
const W = 360, TOP = 62, H = 430;
const FRAME = [118, 340, 124, 88];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const near = (p, q, d) => Math.hypot(p[0] - q[0], p[1] - q[1]) < d;
const ease = (t) => t * t * (3 - 2 * t);
const copy = (pts) => pts.map((p) => [...p]);
const TRAY = [[36, 372], [78, 372], [282, 372], [324, 372], [36, 408]];

/**
 * level: see levels.js; goal may be empty (the workbench).
 * saved / save: the state to continue from, and a function that keeps it.
 * art: SVG text of the framed picture. win: called once a test
 * succeeds; the link it returns takes the place of the Test button.
 */
export function mount({ level, stage, controls, say, saved, save, art, win, goals }) {
  const laid = level.kind === 'laid', goal = level.goal;
  const cv = el('canvas', { role: 'img', 'aria-label': 'A wall with nails, a rope and a picture. Drag to play.' }), g = cv.getContext('2d');
  stage.append(cv);
  let view = { x: 0, y: TOP, w: W, h: H - TOP }; // the visible part of the wall
  function look() {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    const k = Math.min(w / W, h / (H - TOP), 1.75);
    view = { x: (W - w / k) / 2, y: H - h / k, w: w / k, h: h / k };
  }
  look();
  let image = null, turned = null, flip = 0; // while the picture turns round, `turned` is its other side
  function setArt(svg, turn = false) {
    const im = new Image();
    im.onload = () => {
      if (turn && image && !still.matches) { turned = im; flip = 0.001; } else image = im;
      sprites = null; wake();
    };
    im.src = 'data:image/svg+xml,' + encodeURIComponent(svg);
  }

  // ---- state: `now` is what the player made; `pts` is the rope on screen -----
  const rope0 = laid ? curve(level.rope) : null;
  const blank = () => (laid ? { spots: level.nails.map(() => null) } : { pts: [LEFT, [165, 306], [186, 300]], tied: false });
  const fits = (s) => (laid ? s?.spots?.length === level.nails.length : Array.isArray(s?.pts) && s.pts.length > 1 && typeof s.tied === 'boolean');
  let now = fits(saved) ? saved : blank();
  let pts = laid ? rope0 : copy(now.pts), past = [], future = [];
  let pulled = new Set(), showing = false, falling = false, slack = 0, drop = 0, speed = 0, run = 0, frame = 0, bead = -1;
  let quiet = 0, last = 0, long = 0, dust = -1, hint = laid || now.tied ? 0 : 5000;
  const lifts = {};
  let drag = null;

  const clone = (s) => (laid ? { spots: s.spots.map((p) => p && [...p]) } : { pts: copy(s.pts), tied: s.tied });
  const nails = () => (laid ? level.nails.flatMap((n, i) => (now.spots[i] ? [{ ...n, x: now.spots[i][0], y: now.spots[i][1] }] : [])) : level.nails);
  const ready = () => (laid ? now.spots.every(Boolean) : now.tied);
  const rope = () => (laid ? rope0 : now.pts);
  const keep = () => save(laid ? now : { pts: now.pts.map((p) => p.map((v) => Math.round(v * 10) / 10)), tied: now.tied });

  // ---- controls ---------------------------------------------------------------
  const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const tool = (text, d, act) => { const b = button('', act); b.innerHTML = icon(d); b.append(el('span', { textContent: text })); return b; };
  const bTest = button('Test it', test, { className: 'main' });
  let onward = null, skip = null;
  const bUndo = tool('Undo', 'M9 5L4 10L9 15M4 10H14A5 5 0 0 1 14 20H11', () => travel(past, future)), bRedo = tool('Redo', 'M15 5L20 10L15 15M20 10H10A5 5 0 0 0 10 20H13', () => travel(future, past));
  const bFollow = tool('Follow', 'M4 19C4 9 11 16 12 10S18 4 20 5M4 19h.01M20 5h.01', () => { bead = 0; wake(); });
  const bClear = tool('Clear', 'M6 6L18 18M18 6L6 18', () => { remember(); now = blank(); settle(); });
  const lines = el('ul', { className: 'goal' }, ...goal.map((l) => {
    const [what, then] = l.text.split(': ');
    return el('li', { hidden: !l.sets[0].length }, `${what}: `, el('strong', { textContent: then ?? '' }));
  }));
  goals.append(lines);
  controls.append(bUndo, bRedo, bClear, bFollow, ...(goal.length ? [bTest] : []));

  function remember() { past.push(clone(now)); if (past.length > 300) past.shift(); future = []; }
  function travel(from, to) { if (!from.length || drag) return; to.push(clone(now)); now = from.pop(); settle(); }
  function settle(message = '') {
    reach();
    halt(); pull([]); for (const li of lines.children) li.className = '';
    say(message); refresh(); keep();
  }
  /** Brings a loose end that lies outside the window back into it. It is moved
   *  like a finger would move it, so the winding stays the same. */
  function reach() {
    if (laid || now.tied || drag) return;
    const end = now.pts.at(-1), q = inside(end, 12);
    if (!near(end, q, 0.5)) now.pts.push(q);
  }
  function refresh() { onward?.remove(); onward = null; bTest.hidden = false; bTest.disabled = !ready(); bUndo.disabled = !past.length; bRedo.disabled = !future.length; }

  // Pulling nails always starts again from the rope as the player left it.
  // A laid rope is drawn loose until it is tested; `show` pulls it tight.
  function pull(ids, show = ids.length > 0) {
    pulled = new Set(ids); drop = speed = slack = 0; showing = show;
    if (laid || now.tied) pts = copy(rope());
    falling = ready() && (show || !laid) && !hangs(word(rope(), nails()), ids);
    dust = -1; wake();
  }

  /** Names nails in a sentence: 'red', 'the left blue and gold', 'both blues'. */
  function named(ids) {
    const on = ids.map((id) => nails().find((n) => n.id === id));
    if (on.length === 2 && on[0].color === on[1].color) return `both ${on[0].color}s`;
    return on.map((n) => {
      const twin = nails().find((m) => m !== n && m.id !== n.id && m.color === n.color);
      return twin ? `the ${n.x < twin.x ? 'left' : 'right'} ${n.color}` : n.color;
    }).join(' and ').replace(/ and (?=.* and )/g, ', ');
  }
  /** Ends a running test, whatever the reason. */
  function halt() { run++; skip = null; bTest.textContent = 'Test it'; }

  // Plays every single pull the goal speaks about, so that nothing is taken on
  // trust. The same button skips to the verdict, which is known from the start.
  async function test() {
    if (skip) return skip();
    halt();
    const me = run, w = word(rope(), nails()), wrong = judge(w, goal), over = broken(w, level.nails);
    for (const li of lines.children) li.className = '';
    if (over.length) { pull([]); say(`The ${over[0].color} nail breaks. The rope passes over it ${passes(w, over[0].id)} times.`); return; }
    const fault = wrong.findIndex(Boolean);
    const verdict = (replay) => {
      halt();
      goal.forEach((_, i) => { lines.children[i].className = fault < 0 || i < fault ? 'good' : i === fault ? 'bad' : ''; });
      if (fault < 0) { pull([], laid); onward = win(); bTest.hidden = true; controls.append(onward); return; }
      const ids = wrong[fault], { hang } = goal[fault];
      if (replay) pull(ids, true);
      say(`${ids.length ? `Without ${named(ids)}, it` : 'It'} ${hang ? 'falls' : 'still hangs'}. ${hang ? 'It should stay.' : 'It should fall.'}`);
    };
    skip = () => verdict(true); bTest.textContent = 'Skip';
    for (const [i, { sets, hang }] of goal.entries()) {
      for (const [k, ids] of sets.entries()) {
        pull(ids, true);
        const bad = ids === wrong[i];
        if (ids.length) say(`${sets.length > 1 ? `${k + 1} of ${sets.length}: without` : 'Without'} ${named(ids)}${bad ? ' …' : hang ? ', it stays.' : ', it falls.'}`);
        else say('With every nail in place …');
        await shown();
        if (me !== run) return;
        if (bad) return verdict(false);
      }
      lines.children[i].className = 'good';
    }
    verdict(false);
  }
  /** Waits until the pull on screen has been seen: a fall to its end, a hang briefly. */
  const shown = () => new Promise((done) => {
    const start = performance.now(), look = setInterval(() => {
      const t = performance.now() - start;
      if (t > (!pulled.size ? 800 : falling ? 1700 : 1400) && (!falling || drop > 330 || t > 3600)) { clearInterval(look); done(); }
    }, 50);
  });

  // ---- input --------------------------------------------------------------------
  const at = (e) => { const b = cv.getBoundingClientRect(); return [view.x + ((e.clientX - b.left) / b.width) * view.w, view.y + ((e.clientY - b.top) / b.height) * view.h]; };
  const inside = ([x, y], m, v = view) => [Math.min(v.x + v.w - m, Math.max(v.x + m, x)), Math.min(v.y + v.h - m, Math.max(v.y + m, y))];
  // A pulled nail floats above its hole; it answers in both places.
  const LIFT = 40;
  const hits = (p, id, [x, y]) => near(p, [x, y], 24) || (pulled.has(id) && near(p, [x, y - LIFT], 24));
  function toggle(id) {
    if (!ready()) return;
    halt();
    const next = new Set(pulled); if (!next.delete(id)) next.add(id);
    pull([...next]);
    say(next.size ? `${falling ? 'It falls.' : 'It hangs.'} Tap a nail again to put it back.` : '');
  }
  cv.onpointerdown = (e) => {
    const p = at(e);
    wake();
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
    halt(); pull([]); pts = now.pts; say('');
    for (const li of lines.children) li.className = '';
    drag = { turns: word(now.pts, level.nails).length }; cv.setPointerCapture(e.pointerId);
    lay(p); refresh();
  };
  // The rope lies exactly where the finger went, then pulls itself tight.
  // Each pass over a nail becomes one step for Undo.
  function lay(p) {
    const q = inside(p, 12);
    if (near(q, now.pts.at(-1), 0.5)) return;
    const before = now.pts.length < 900 ? clone(now) : null;
    now.pts.push(q);
    const turns = word(now.pts, level.nails).length;
    if (turns > drag.turns && drag.turns > 0 && before) past.push(before);
    drag.turns = turns;
  }
  cv.onpointermove = (e) => {
    if (!drag) return;
    wake();
    if (laid) {
      const p = at(e);
      if (!drag.at && near(p, drag.from, 6)) return;
      if (!drag.at) { halt(); pull([]); say(''); for (const li of lines.children) li.className = ''; }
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
    const d = drag; drag = null; hint = 0; wake();
    if (laid) {
      if (!d.at) return now.spots[d.i] ? toggle(d.i + 1) : undefined;
      const spot = d.at[1] > 326 ? null : place(inside(d.at, 8, { x: 0, y: TOP, w: W, h: H - TOP }));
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
  // The wall is redrawn only while something moves. `wake` starts the loop, and
  // it stops by itself once the rope is at rest, so an idle wall costs nothing.
  function wake() { quiet = 0; if (!frame) frame = requestAnimationFrame(step); }
  const measure = () => { let n = 0; for (let i = 1; i < pts.length; i++) n += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return n; };
  /** Tightens up to `passes` times, but never for longer than a frame allows. */
  function pullTight(passes, ms, active, how) {
    const end = performance.now() + ms;
    for (let i = 0; i < passes; i++) { tighten(pts, active, how); if (i % 4 === 3 && performance.now() > end) break; }
  }
  function step(now60) {
    frame = requestAnimationFrame(step);
    const dt = now60 - last;
    if (dt < 12) return; // fast displays: sixty pictures a second are enough
    last = now60;
    const ms = Math.min(dt, 50);
    let busy = Boolean(drag), out = true;
    // A nail takes a moment to leave the wall. The rope reacts only once it is out.
    for (const n of level.nails) {
      const to = pulled.has(n.id) ? 1 : 0, was = lifts[n.id] ?? to;
      lifts[n.id] = still.matches ? to : to ? Math.min(1, was + ms / 550) : Math.max(0, was - ms / 250);
      if (lifts[n.id] !== to) busy = true;
      if (to && lifts[n.id] < 0.8) out = false;
    }
    const active = nails().filter((n) => !pulled.has(n.id) || !out);
    if (falling && out) {
      pullTight(8 + slack, 7, active, { near: 6, spread: 6, min: 4, max: 11 });
      if (measure() < 100 || ++slack > 80) { speed += 0.7; drop += speed; if (dust < 0 && drop > 70) dust = 0; }
      busy ||= drop < H;
    } else if (!laid) {
      if (!pulled.size) pts = now.pts;
      pullTight(14, 6, active, { spread: level.nails.length > 3 ? 21 : 18 });
    } else if (showing) pullTight(16, 6, active);
    const size = measure();
    if (Math.abs(size - long) > 0.03) busy = true;
    long = size;
    if (flip) { flip += ms / 560; if (flip >= 1) { flip = 0; image = turned; turned = null; sprites = null; } busy = true; }
    if (bead >= 0) { bead += ms / 5500; if (bead >= 1) bead = -1; busy = true; }
    if (dust >= 0 && dust < 1) { dust += ms / 520; busy = true; }
    if (hint > 0) { hint -= ms; busy = true; }
    draw();
    quiet = busy ? 0 : quiet + 1;
    if (quiet > 12) { cancelAnimationFrame(frame); frame = 0; }
  }

  // Everything with gradients or blur is painted once, then copied.
  let sprites = null;
  function sprite(w, h, k, paint) {
    const c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
    const x = c.getContext('2d'); x.scale(k, k); paint(x);
    return { c, w, h };
  }
  function paintSprites(k) {
    const hung = (im) => sprite(FRAME[2] + 24, FRAME[3] + 24, k, (x) => {
      x.shadowColor = '#0009'; x.shadowBlur = 8 * k; x.shadowOffsetX = 3 * k; x.shadowOffsetY = 5 * k;
      x.fillStyle = '#000'; x.fillRect(13, 13, FRAME[2] - 2, FRAME[3] - 2); x.shadowColor = 'transparent';
      if (im) x.drawImage(im, 12, 12, FRAME[2], FRAME[3]);
    });
    const head = {};
    for (const color of new Set(level.nails.map((n) => n.color))) {
      const [dark, body, light] = NAIL[color];
      head[color] = [false, true].map((out) => sprite(30, 48, k, (x) => {
        if (out) { // the shaft shows once a nail is out of the wall
          const s = x.createLinearGradient(12, 0, 18, 0); s.addColorStop(0, '#e8edf0'); s.addColorStop(1, '#6d7a80');
          x.fillStyle = s; x.beginPath(); x.moveTo(12.6, 14); x.lineTo(17.4, 14); x.lineTo(16.6, 38); x.lineTo(15, 44); x.lineTo(13.4, 38); x.fill();
        }
        x.fillStyle = '#2b1c10'; x.beginPath(); x.arc(15, 14, 10.4, 0, 7); x.fill();
        x.fillStyle = '#e9c27a'; x.beginPath(); x.arc(15, 14, 9.8, 0, 7); x.fill();
        const g2 = x.createRadialGradient(12, 10.5, 1, 15, 14, 9.5); g2.addColorStop(0, light); g2.addColorStop(0.35, body); g2.addColorStop(0.78, body); g2.addColorStop(1, dark);
        x.fillStyle = g2; x.beginPath(); x.arc(15, 14, 8.5, 0, 7); x.fill();
        x.fillStyle = '#0b0f12'; x.font = '600 12.5px Figtree, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(color[0].toUpperCase(), 15, 14.6);
      }));
    }
    sprites = { k, front: hung(image), back: turned && hung(turned), head };
  }
  const stamp = (s, x, y) => g.drawImage(s.c, x, y, s.w, s.h);

  function draw() {
    const dpr = Math.min(2, devicePixelRatio), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
    if (!w || !h) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; sprites = null; look(); }
    const k = cv.width / view.w;
    if (!sprites) paintSprites(k);
    g.setTransform(k, 0, 0, k, -view.x * k, -view.y * k); g.clearRect(view.x, view.y, view.w, view.h);
    g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const dots = level.nails.map((n, i) => ({ ...n, p: laid ? (drag?.i === i && drag.at) || now.spots[i] || TRAY[i] : [n.x, n.y], up: ease(lifts[n.id] ?? 0) }));
    for (const { p, up } of dots) {
      if (up > 0.05) { g.fillStyle = '#0009'; g.beginPath(); g.arc(...p, 3.2, 0, 7); g.fill(); g.strokeStyle = '#ffffff30'; g.lineWidth = 1; g.beginPath(); g.arc(...p, 4, 0.3, 2.6); g.stroke(); }
      g.fillStyle = `rgb(0 0 0 / ${0.38 - 0.2 * up})`; g.beginPath(); g.ellipse(p[0] + 3 + 9 * up, p[1] + 5 - 16 * up, 9.5, 9, 0, 0, 7); g.fill();
    }
    g.save();
    if (drop) { g.translate(180, 336 + drop); g.rotate(still.matches ? 0 : Math.min(0.5, drop * 0.0022)); g.translate(-180, -336); }
    const turn = flip ? Math.abs(Math.cos(Math.PI * flip)) : 1, side = flip > 0.5 ? sprites.back ?? sprites.front : sprites.front;
    g.save(); g.translate(180, 0); g.scale(Math.max(0.02, turn), 1); g.translate(-180, 0); stamp(side, FRAME[0] - 12, FRAME[1] - 12); g.restore();
    for (const p of [LEFT, RIGHT]) {
      g.strokeStyle = '#4a300c'; g.lineWidth = 4.4; g.beginPath(); g.arc(...p, 6, 0, 7); g.stroke();
      g.strokeStyle = '#f3c55c'; g.lineWidth = 2.6; g.beginPath(); g.arc(...p, 6, 0, 7); g.stroke();
    }
    drawRope();
    g.restore();
    if (dust >= 0 && dust < 1 && !still.matches) for (let i = 0; i < 9; i++) {
      const s = (i - 4) / 4;
      g.fillStyle = `rgb(244 236 218 / ${0.4 * (1 - dust)})`;
      g.beginPath(); g.arc(180 + s * (40 + 70 * dust), H - 3 - (1 - s * s) * 16 * dust, 4 + 8 * dust, 0, 7); g.fill();
    }
    const wound = level.nails.some((x) => x.most) ? word(rope(), nails()) : null;
    for (const { id, color, p, most, up } of dots) {
      stamp(sprites.head[color][up > 0.15 ? 1 : 0], p[0] - 15, p[1] - 14 - LIFT * up);
      if (most) {
        const c = passes(wound, id), bad = c > most;
        g.fillStyle = bad ? '#f25c45' : '#f4ecda'; g.beginPath(); g.roundRect(p[0] - 25, 80, 50, 23, 4); g.fill();
        g.font = '600 14px Figtree, system-ui, sans-serif'; g.fillStyle = bad ? '#fff' : '#2b1c10'; g.fillText(`${c} of ${most}`, p[0], 92);
      }
    }
  }
  // A twisted cord that darkens from its first ring to its last, drawn in short
  // pieces so that later rope visibly lies over earlier rope.
  function drawRope() {
    const n = pts.length - 1, parts = Math.min(28, n);
    const all = new Path2D(); pts.forEach((p, i) => (i ? all.lineTo(...p) : all.moveTo(...p)));
    g.save(); g.translate(2.5, 4); g.lineCap = 'round'; g.strokeStyle = '#0000003d'; g.lineWidth = 5; g.stroke(all); g.restore();
    let run2 = 0;
    for (let i = 0; i < parts; i++) {
      const a = Math.floor((i * n) / parts), b = Math.floor(((i + 1) * n) / parts), t = i / parts, from = Math.max(0, a - 1);
      const path = new Path2D(); path.moveTo(...pts[from]);
      let len = 0;
      for (let j = from + 1; j <= b; j++) { path.lineTo(...pts[j]); if (j > a) len += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); }
      const lead = a ? Math.hypot(pts[a][0] - pts[from][0], pts[a][1] - pts[from][1]) : 0;
      g.lineCap = 'butt'; g.strokeStyle = '#2e1c0c'; g.lineWidth = 5.4; g.stroke(path);
      g.lineCap = 'round'; g.strokeStyle = `rgb(${252 - 30 * t} ${238 - 100 * t} ${204 - 136 * t})`; g.lineWidth = 3.5; g.stroke(path);
      g.lineCap = 'butt'; g.setLineDash([1.3, 2.9]); g.lineDashOffset = run2 - lead; g.strokeStyle = '#5a341447'; g.stroke(path); g.setLineDash([]);
      run2 += len;
    }
    if (bead >= 0) {
      const p = pts[Math.min(n, Math.floor(bead * n))];
      g.fillStyle = '#fff'; g.strokeStyle = '#2e1c0c'; g.lineWidth = 2; g.beginPath(); g.arc(...p, 6.5, 0, 7); g.fill(); g.stroke();
    }
    if (!laid && !now.tied) {
      const [x, y] = pts.at(-1);
      if (!drag) { g.strokeStyle = '#ffffff8c'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 16 + (hint > 0 ? 3 * Math.sin(hint / 260) : 0), 0, 7); g.stroke(); }
      g.fillStyle = '#2e1c0c'; g.beginPath(); g.arc(x, y, 10.5, 0, 7); g.fill();
      g.fillStyle = '#e08a43'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill();
      g.fillStyle = '#ffffff80'; g.beginPath(); g.arc(x - 3, y - 3, 2.6, 0, 7); g.fill();
    }
  }
  const resized = new ResizeObserver(() => { look(); reach(); wake(); }); resized.observe(cv);
  document.fonts?.ready.then(() => { sprites = null; wake(); });
  setArt(art); refresh(); pull([]);
  return { setArt, stop() { cancelAnimationFrame(frame); frame = -1; resized.disconnect(); run++; } };
}
