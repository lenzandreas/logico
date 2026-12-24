// The pictures: small paintings, one subject per room, drawn from a few
// numbers. Each is a standalone SVG string of 112 by 72 units.
const sky = (a, b, c = b) => `<linearGradient id="s" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
const glow = (c) => `<radialGradient id="g"><stop stop-color="${c}" stop-opacity=".85"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
const full = '<rect width="112" height="72" fill="url(#s)"/>';
const sun = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="url(#g)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const times = (n, f) => Array.from({ length: n }, (_, k) => f(k)).join('');

// Morning, noon, afternoon and evening over the same hills.
const hours = [
  { s: ['#ffd7a8', '#ffeccb'], sun: [84, 34, 9, '#ff9a5c'], h: ['#9cc7b8', '#4f9a91', '#22605f'] },
  { s: ['#7cc4d8', '#d9f0e6'], sun: [62, 15, 8, '#fff3b8'], h: ['#a9cf9a', '#5f9f6a', '#2f6b52'] },
  { s: ['#f6c56b', '#ffe6b0'], sun: [30, 24, 11, '#f0563f'], h: ['#d99a5b', '#b0643c', '#6b3a35'] },
  { s: ['#4d3a78', '#e8757a', '#ffc58a'], sun: [80, 42, 13, '#ffe0a0'], h: ['#7d4a7c', '#4b2f61', '#271c40'] },
];
function hills(i) {
  const { s, sun: q, h } = hours[i];
  const tree = (x, y, k) => `<path d="M${x} ${y}l${-3 * k} ${8 * k}h${6 * k}z" fill="${h[2]}"/><path d="M${x} ${y + 3 * k}l${-4 * k} ${9 * k}h${8 * k}z" fill="${h[2]}"/>`;
  return `${sky(...s)}${glow(q[3])}${full}${sun(...q)}<path d="M0 50Q18 34 38 45T78 38T112 44V72H0Z" fill="${h[0]}"/><path d="M0 60Q24 40 52 55T112 50V72H0Z" fill="${h[1]}"/>${tree(20 + i * 6, 44, 1)}${tree(28 + i * 6, 47, 0.75)}<path d="M66 54h9v8h-9z" fill="#fff3dc"/><path d="M64 54.5l6.5-5.5 6.5 5.5z" fill="#c4432b"/><path d="M0 70Q40 54 74 64T112 60V72H0Z" fill="${h[2]}"/>`;
}
function sea(i) {
  const [s, w, q] = [
    [['#a9dbe6', '#f3f6e4'], ['#7cc0cb', '#3d8f9f', '#1d5f74'], [88, 18, 7, '#fff0a8']],
    [['#ffcf9c', '#ffe9c9'], ['#e9a58a', '#a8657a', '#56406b'], [58, 36, 11, '#ff8a55']],
    [['#5b6f9c', '#b9c4d6'], ['#7f94b0', '#4a6488', '#24395c'], [24, 16, 6, '#f7f3df']],
  ][i];
  const boat = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0-38V-3H22Q18-24 0-38Z" fill="#fffaf0"/><path d="M0-38V-3H9Q10-22 0-38Z" fill="#e6dcc8"/><path d="M-3-31V-3H-17Q-14-20-3-31Z" fill="#e4573f"/><path d="M-1.4-40v41" stroke="#4a2f1c" stroke-width="1.4"/><path d="M-21 0H26Q22 9 14 9H-12Q-18 8-21 0Z" fill="#7a3b24"/><path d="M-21 0H26l-1 2.4H-20z" fill="#d79a55"/></g>`;
  const wave = (y, c) => `<path d="M0 ${y}Q9 ${y - 3} 18 ${y}T36 ${y}T54 ${y}T72 ${y}T90 ${y}T112 ${y}V72H0Z" fill="${c}"/>`;
  const lighthouse = '<path d="M88 42l2-26h7l2 26z" fill="#fffaf0"/><path d="M89 33l.6-7h8l.6 7z" fill="#d8472f"/><path d="M90 16h7v-5h-7z" fill="#ffe08a"/><path d="M89 11h9l-4.5-5z" fill="#8f2a1c"/><path d="M76 46q16-9 36-5v8H76z" fill="#2d3350"/>';
  return `${sky(...s)}${glow(q[3])}${full}${sun(...q)}<rect y="42" width="112" height="30" fill="${w[0]}"/>${times(5, (k) => `<rect x="${q[0] - 9 + k * 1.6}" y="${44 + k * 3.4}" width="${18 - k * 3.2}" height="1.2" rx=".6" fill="${q[3]}" opacity=".8"/>`)}${i === 1 ? boat(24, 45, 0.42) : ''}${i === 2 ? lighthouse : ''}${wave(50, w[1])}${boat([42, 70, 44][i], 55, 1)}${wave(60, w[2])}`;
}
function fruit(i) {
  const round = (x, y, r, [c, d]) => `<ellipse cx="${x + 5}" cy="${y + r - 0.5}" rx="${r * 1.15}" ry="2.6" opacity=".22"/><circle cx="${x}" cy="${y}" r="${r}" fill="${d}"/><circle cx="${x - r * 0.13}" cy="${y - r * 0.13}" r="${r * 0.82}" fill="${c}"/><ellipse cx="${x - r * 0.4}" cy="${y - r * 0.4}" rx="${r * 0.2}" ry="${r * 0.3}" fill="#fff" opacity=".7" transform="rotate(35 ${x - r * 0.4} ${y - r * 0.4})"/><path d="M${x} ${y - r + 2}q1-5 4-6" stroke="#4a2f1c" stroke-width="1.5" fill="none"/>`;
  const red = ['#d8472f', '#a82c1f'], green = ['#a3b34a', '#74832e'], gold = ['#f0b03c', '#c98222'], plum = ['#7c4a86', '#532c60'];
  const pear = '<ellipse cx="41" cy="58" rx="13" ry="2.6" opacity=".22"/><path d="M36 29C42 29 40 39 45 44C51 51 45 59 36 59S21 51 27 44C32 39 30 29 36 29Z" fill="#9c8a2b"/><path d="M35 30C39 30 37 40 41 45C46 52 41 57 34 57S22 51 28 44C32 39 31 30 35 30Z" fill="#c9b84a"/><path d="M36 30q0-4 3-6" stroke="#4a2f1c" stroke-width="1.5" fill="none"/>';
  const bottle = '<ellipse cx="86" cy="60" rx="11" ry="2.4" opacity=".22"/><path d="M74 60V30q0-4 3-6V12h7v12q3 2 3 6v30z" fill="#2f5d4a"/><path d="M82 60V24h2q3 2 3 6v30z" fill="#1d3f32"/><path d="M76.5 34v16" stroke="#9fd0b4" stroke-width="1.4"/><path d="M74 38h13v10H74z" fill="#f3e6c8"/>';
  const bowl = '<ellipse cx="62" cy="62" rx="32" ry="3" opacity=".22"/><path d="M28 41H86Q82 62 57 62T28 41Z" fill="#e9eef0"/><path d="M66 41H86Q82 62 57 62Q68 56 66 41Z" fill="#bcc9d0"/><path d="M31.5 47q25 5 51 0" stroke="#3f74a8" stroke-width="1.8" fill="none"/>';
  const set = [
    round(44, 48, 11, red) + round(66, 50, 9.5, green),
    pear + round(60, 49, 10, red) + round(80, 51, 8, plum),
    bottle + round(54, 50, 10, gold) + round(35, 51, 9, plum),
    round(42, 38, 9, red) + round(58, 35, 10, gold) + round(72, 39, 8.5, green) + bowl,
  ][i];
  return `<rect width="112" height="72" fill="${['#e9dcc2', '#cfd8c6', '#e6c9ae', '#d6cfe0'][i]}"/><path d="M0 0H46L18 72H0Z" fill="#fff" opacity=".22"/><rect y="52" width="112" height="20" fill="${['#6d4a34', '#4d5a48', '#59382c', '#4a3f63'][i]}"/><rect y="52" width="112" height="1.5" fill="#fff" opacity=".25"/>${set}`;
}
function night(i) {
  const x = 20 + i * 24, y = [18, 14, 20, 15][i];
  const stars = times(22, (k) => `<circle cx="${(k * 47 + i * 13) % 112}" cy="${(k * 29 + i * 7) % 40}" r="${k % 5 ? 0.5 : 0.95}" fill="#fff" opacity="${0.5 + (k % 3) * 0.25}"/>`);
  const houses = times(5, (k) => {
    const h = [22, 30, 18, 27, 21][(k + i) % 5], a = 3 + k * 22, c = ['#15224a', '#1e2f63', '#111a3a'][(k + i) % 3], lit = (k * 3 + i) % 4 !== 0;
    const chimney = k === 1 ? `<path d="M${a + 13} ${66 - h}v-7h3v10z" fill="${c}"/><path d="M${a + 14.5} ${57 - h}q4-3 1-7t3-8" stroke="#c9d3f2" stroke-width="1.6" opacity=".45" fill="none"/>` : '';
    return `<path d="M${a} 72V${72 - h}l9-9 9 9V72z" fill="${c}"/><path d="M${a - 1.5} ${73 - h}l10.5-10.5 10.5 10.5" stroke="#8fa4dc" fill="none" opacity=".7"/>${chimney}<rect x="${a + 5.5}" y="${77 - h}" width="7" height="7" rx=".6" fill="${lit ? '#ffd66e' : '#2c3d78'}"/><path d="M${a + 9} ${77 - h}v7m-3.5-3.5h7" stroke="${c}" stroke-width=".9"/>`;
  });
  return `${sky('#0e1a3c', '#26407c', '#4a63a6')}${glow('#ffe9b0')}${full}${stars}<circle cx="${x}" cy="${y}" r="20" fill="url(#g)" opacity=".55"/><path d="M${x + 3} ${y - 9}A9 9 0 1 0 ${x + 8} ${y + 4}A8 8 0 0 1 ${x + 3} ${y - 9}Z" fill="#ffeeb8"/><path d="M0 50Q30 38 60 48T112 44V72H0Z" fill="#1c2f60"/>${houses}`;
}
function birds(i) {
  const sit = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k} 1)"><path d="M-11 5Q-7-3-4-8Q0-13 5-11.5L10-9 5.5-7.5Q6 1-1 2.5Z" fill="#2c1a33"/><path d="M-4-4Q2-6 3 0Q-2 2-6 1Z" fill="#5a3a63"/><circle cx="4" cy="-9.3" r=".9" fill="#ffe08a"/></g>`;
  const fly = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 0Q-9-10-20-7Q-10-4-5 3Q-7 7-13 10Q-4 9 1 5Q9 8 15 5Q9 3 6 0Q12-9 9-17Q3-9 0 0Z" fill="#2c1a33"/>`;
  return i === 0
    ? `${sky('#7a3b6b', '#f07a6a', '#ffcf8f')}${glow('#ffe7a8')}${full}${sun(78, 52, 17, '#ffe2a0')}<path d="M0 66Q40 58 112 64V72H0Z" fill="#4a2347"/><path d="M12 72V20m-7 5h14" stroke="#2c1a33" stroke-width="2.2"/><path d="M12 25Q60 48 114 30" stroke="#2c1a33" stroke-width="1.1" fill="none"/>${sit(40, 33.5)}${sit(60, 35, -1)}${sit(82, 34)}`
    : `${sky('#86c5d6', '#fbe6c4')}${full}<g fill="#fff" opacity=".85"><path d="M8 28q2-9 12-8q5-8 14-3q10-2 10 7q4 5-3 6H12q-6 0-4-2z"/><path d="M70 50q2-7 10-6q6-6 13-1q9 0 8 7z"/></g>${fly(38, 44, 1.05)}${fly(78, 26, 0.72)}${fly(92, 58, 0.45)}<path d="M0 72Q20 62 44 68T112 66V72Z" fill="#6f9a72"/>`;
}
function flowers(i) {
  const c = [['#e4573f', '#a82c1f'], ['#f0b03c', '#c4761a'], ['#ffffff', '#d8cfe2'], ['#7a6bd0', '#50429c']];
  const bloom = (x, y, k) => `${times(6, (q) => `<ellipse cx="${x}" cy="${y - 5}" rx="3.4" ry="5.2" fill="${c[k % 4][q % 2]}" transform="rotate(${q * 60 + k * 15} ${x} ${y})"/>`)}<circle cx="${x}" cy="${y}" r="2.6" fill="#5b3a1a"/><circle cx="${x - 0.7}" cy="${y - 0.7}" r="1.1" fill="#ffd66e"/>`;
  const at = Array.from({ length: i + 2 }, (_, k) => [56 + (k - (i + 1) / 2) * (19 - i), 15 + ((k * 9 + i * 4) % 13)]);
  const stems = at.map(([x, y], k) => `<path d="M56 44Q${56 + (x - 56) * 0.25} 30 ${x} ${y}" stroke="#4f7a4a" stroke-width="1.7" fill="none"/>${k % 2 ? '' : `<path d="M${56 + (x - 56) * 0.45} ${y + 16}q7-5 10 0q-6 4-10 0z" fill="#6f9a62"/>`}`).join('');
  return `<rect width="112" height="72" fill="${['#f3dcb6', '#cfe0dc', '#e9cfd2', '#d9d3ea'][i]}"/><path d="M62 0H112V72H88Z" fill="#fff" opacity=".28"/><rect y="59" width="112" height="13" fill="#8a5a3c"/><rect y="59" width="112" height="1.4" fill="#fff" opacity=".3"/><ellipse cx="64" cy="66" rx="19" ry="2.6" opacity=".25"/>${stems}${at.map(([x, y], k) => bloom(x, y, k + i)).join('')}<path d="M47 40H65Q62 46 67 52Q71 63 62 66H50Q41 63 45 52Q50 46 47 40Z" fill="#2f6d86"/><path d="M60 40h5Q62 46 67 52Q71 63 62 66H56Q66 58 61 50Q58 45 60 40Z" fill="#1f4d62"/><path d="M48 54q8 3.5 17 0" stroke="#e8f1ec" stroke-width="1.5" fill="none"/><path d="M50.5 46q-3 5-3 9" stroke="#fff" stroke-width="1.3" opacity=".5" fill="none"/>`;
}
const wrap = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 72" width="448" height="288">${body}</svg>`;
export const picture = (room, i) => wrap([hills, sea, fruit, night, birds, flowers][room](i));
/** The back of a picture, shown until it is solved. */
export const unseen = (number) => wrap(`<rect width="112" height="72" fill="#c7a877"/><path d="M0 0H112L104 6H8Z" fill="#a98a5a"/><path d="M0 72H112L104 66H8Z" fill="#d9bd8d"/><g stroke="#ab8c5c" stroke-width="4.5"><path d="M8 6L104 66M104 6L8 66"/></g><g stroke="#d9bd8d" stroke-width=".8"><path d="M8 3.4L104 63.4M104 3.4L8 63.4"/></g><rect x="38" y="25" width="36" height="22" fill="#f1e4c5"/><text x="56" y="42.3" font-family="Georgia, serif" font-weight="700" font-size="18" text-anchor="middle" fill="#4a3418">${number}</text>${[[40.5, 27.5], [71.5, 27.5], [40.5, 44.5], [71.5, 44.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="#8b8f8f"/>`).join('')}`);
/** A picture in its frame, 124 by 88 units. Used on the wall and in the gallery. */
export function framed(art, [dark, mid, light]) {
  const inner = art.replace('<svg ', '<svg x="14" y="13" ').replace('width="448" height="288"', 'width="96" height="62"');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 124 88" width="496" height="352"><rect width="124" height="88" rx="1.5" fill="${mid}"/><path d="M0 0H124L115 9H9Z" fill="${light}"/><path d="M0 0L9 9V79L0 88Z" fill="${light}" opacity=".45"/><path d="M124 0L115 9V79L124 88Z" fill="${dark}" opacity=".7"/><path d="M0 88L9 79H115L124 88Z" fill="${dark}"/><path d="M3.5 3.5H120.5V84.5H3.5Z" fill="none" stroke="${dark}" stroke-width=".8" opacity=".6"/><rect x="8" y="8" width="108" height="72" fill="${dark}"/><rect x="9.5" y="9.5" width="105" height="69" fill="#f4ecda"/><path d="M9.5 9.5H114.5V11.5H11.5V78.5H9.5Z" opacity=".16"/>${inner}<path d="M14 13H54L30 75H14Z" fill="#fff" opacity=".07"/><rect x="14" y="13" width="96" height="62" fill="none" stroke="#000" stroke-width=".6" opacity=".35"/></svg>`;
}
