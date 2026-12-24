// The pictures: flat little paintings, one subject per room, drawn from a few
// numbers. Each is an SVG string of 112 by 72 units.
const pal = [
  ['#f8d9a0', '#f0563f', '#2f7f88', '#17424a', '#fff3d6'],
  ['#ffd0b5', '#e8505b', '#8a3b6b', '#3b1f4b', '#fff0e2'],
  ['#cfe8ea', '#f5bd3d', '#3f8f9b', '#1d4f63', '#ffffff'],
  ['#1f2f56', '#ffe08a', '#48639c', '#0f1935', '#f3f0ff'],
  ['#e6dcc6', '#c4432b', '#6f7f4f', '#37402a', '#fffaf0'],
];
const scenes = [
  // sun over hills
  (i, [a, b, c, d]) => `<rect width="112" height="72" fill="${a}"/><circle cx="${[80, 34, 60, 92][i % 4]}" cy="${[24, 30, 20, 34][i % 4]}" r="${[11, 15, 9, 18][i % 4]}" fill="${b}"/><path d="M-6 72Q${28 + i * 9} ${22 + i * 4} ${70 + i * 6} 72Z" fill="${c}"/><path d="M${20 + i * 8} 72Q${72 + i * 5} ${34 - i} 122 72Z" fill="${d}"/>`,
  // sailing boat
  (i, [a, b, c, d, e]) => { const x = 34 + i * 18; return `<rect width="112" height="72" fill="${a}"/><circle cx="${94 - i * 34}" cy="18" r="8" fill="${b}"/><path d="M${x} 10V46L${x + 24} 46Z" fill="${e}"/><path d="M${x - 3} 18V46H${x - 18}Z" fill="${b}"/><path d="M${x - 22} 49H${x + 28}L${x + 18} 58H${x - 13}Z" fill="${d}"/><path d="M0 56Q14 50 28 56T56 56T84 56T112 56V72H0Z" fill="${c}"/>`; },
  // fruit on a table
  (i, [a, b, c, d, e]) => `<rect width="112" height="72" fill="${a}"/><rect y="50" width="112" height="22" fill="${d}"/>${[0, 1, 2].slice(0, 2 + (i % 2)).map((k) => { const x = 32 + k * 25 + i * 3; return `<ellipse cx="${x + 3}" cy="58" rx="15" ry="3" fill="#0003"/><circle cx="${x}" cy="45" r="13" fill="${[b, c, e][(k + i) % 3]}"/><path d="M${x} 33Q${x + 2} 26 ${x + 8} 25" stroke="${d}" stroke-width="2.4" fill="none"/>`; }).join('')}`,
  // moon and houses
  (i, [a, b, c, d]) => `<rect width="112" height="72" fill="${a}"/><circle cx="${22 + i * 22}" cy="18" r="10" fill="${b}"/><circle cx="${27 + i * 22}" cy="15" r="9" fill="${a}"/>${[0, 1, 2, 3].map((k) => { const h = [26, 34, 22, 30][(k + i) % 4], x = 6 + k * 26; return `<path d="M${x} 72V${72 - h}L${x + 11} ${60 - h}L${x + 22} ${72 - h}V72Z" fill="${k % 2 ? c : d}"/><rect x="${x + 8}" y="${78 - h}" width="6" height="7" fill="${b}"/>`; }).join('')}`,
  // birds on a wire
  (i, [a, b, c, d, e]) => `<rect width="112" height="72" fill="${a}"/><circle cx="${86 - i * 52}" cy="54" r="24" fill="${b}"/><path d="M-2 38Q56 50 114 34" stroke="${d}" stroke-width="1.6" fill="none"/>${[0, 1, 2].slice(0, 3 - i).map((k) => { const x = 26 + k * 24 + i * 22, y = 42 - (k === 2 ? 1 : 0); return `<path d="M${x - 9} ${y + 6}Q${x - 6} ${y - 13} ${x + 6} ${y - 12}L${x + 12} ${y - 9}L${x + 6} ${y - 7}Q${x + 5} ${y + 1} ${x - 9} ${y + 6}Z" fill="${d}"/><circle cx="${x + 5}" cy="${y - 9.5}" r="1.1" fill="${e}"/>`; }).join('')}`,
  // a vase, and what grows in it
  (i, [a, b, c, d, e]) => `<rect width="112" height="72" fill="${a}"/><rect y="58" width="112" height="14" fill="${c}"/>${Array.from({ length: i + 1 }, (_, k) => { const x = 56 + (k - i / 2) * 19, y = 17 + ((k * 7) % 11); return `<path d="M56 46Q${56 + (x - 56) * 0.3} 30 ${x} ${y}" stroke="${d}" stroke-width="2" fill="none"/>${[0, 72, 144, 216, 288].map((r) => `<ellipse cx="${x}" cy="${y - 5}" rx="3.6" ry="5" fill="${k % 2 ? e : b}" transform="rotate(${r} ${x} ${y})"/>`).join('')}<circle cx="${x}" cy="${y}" r="2.6" fill="${d}"/>`; }).join('')}<path d="M47 40H65Q63 47 68 53Q70 63 62 65H50Q42 63 44 53Q49 47 47 40Z" fill="${d}"/>`,
];
const wrap = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 72" width="448" height="288">${body}</svg>`;
export const picture = (room, i) => wrap(scenes[room](i, pal[[0, 2, 4, 3, 1, 0][room] % 5]));
/** The back of a picture, shown until it is solved. */
export const unseen = () => wrap('<rect width="112" height="72" fill="#c9ab7c"/><path d="M0 0L112 72M112 0L0 72" stroke="#b08f5e" stroke-width="5"/><rect x="38" y="26" width="36" height="20" fill="#ecdcb8"/>');
