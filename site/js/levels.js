// The levels. A goal is a list of lines the player can read and test:
//   text   the sentence shown
//   hang   what must happen
//   sets   the nail sets the sentence speaks about, by nail id (1 = first nail)
// Pulling more nails can only make a picture fall, so the lines together settle
// every possible pull. tests/levels.test.mjs proves that for each level.
//
// kind 'wind': the player winds the rope. kind 'laid': the rope is fixed and the
// player places the nails. `most` on a nail limits how often the rope may pass
// over it. Never change an id: saved games use it.
import { hangs, passes } from './rope.js';

const R = 'red', B = 'blue', G = 'gold', W = 'white';
const X = { 2: [130, 230], 3: [90, 180, 270], 4: [66, 142, 218, 294], 5: [48, 114, 180, 246, 312] };
export const row = (colors, most = []) => colors.map((color, i) => ({ id: i + 1, color, x: X[colors.length]?.[i] ?? 180, y: 150, most: most[i] }));
const table = [[180, 104], [262, 164], [184, 224], [98, 164]];
const loose = (colors) => colors.map((color, i) => ({ id: i + 1, color }));

const hung = { text: 'With every nail in place, it hangs', hang: true, sets: [[]] };
const stays = (text, ...sets) => ({ text: `${text}: it stays`, hang: true, sets });
const falls = (text, ...sets) => ({ text: `${text}: it falls`, hang: false, sets });
const pairs = [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]];

export const ROOMS = [
  {
    name: 'First nails', rule: 'Drag the loose end of the rope around the nails and fasten it to the empty ring. The rope slides past itself.',
    levels: [
      { id: 'only-red', title: 'Only red', kind: 'wind', nails: row([R, B]), goal: [hung, stays('Pull blue', [2]), falls('Pull red', [1])] },
      { id: 'only-both', title: 'Only both', kind: 'wind', nails: row([R, B]), goal: [hung, stays('Pull either nail', [1], [2]), falls('Pull both', [1, 2])] },
      { id: 'either-one', title: 'Either one', kind: 'wind', nails: row([R, B]), goal: [hung, falls('Pull either nail', [1], [2])] },
      { id: 'red-or-both-blues', title: 'Red, or both blues', kind: 'wind', nails: row([B, R, B]), goal: [hung, stays('Pull one blue', [1], [3]), falls('Pull red', [2]), falls('Pull both blues', [1, 3])] },
    ],
  },
  {
    name: 'Someone else’s rope', rule: 'This rope is already fastened and cannot be moved. Drag the nails into its loops.',
    levels: [
      { id: 'laid-1', title: 'Two nails wanted', kind: 'laid', nails: loose([R, B]), goal: [hung, falls('Pull either nail', [1], [2])],
        rope: [[203, 256], [293, 229], [135, 97], [47, 234], [168, 272], [233, 136], [319, 266], [139, 248], [235, 109], [265, 270]] },
      { id: 'laid-2', title: 'Crossed wires', kind: 'laid', nails: loose([R, B]), goal: [hung, falls('Pull either nail', [1], [2])],
        rope: [[236, 214], [315, 130], [187, 88], [157, 264], [36, 268], [156, 144], [292, 203], [282, 127], [202, 212], [52, 92]] },
      { id: 'laid-3', title: 'Three nails wanted', kind: 'laid', nails: loose([B, R, B]), goal: [hung, stays('Pull one blue', [1], [3]), falls('Pull red', [2]), falls('Pull both blues', [1, 3])],
        rope: [[137, 225], [208, 87], [302, 222], [144, 186], [87, 248], [157, 253], [185, 133], [86, 174], [118, 258], [306, 186], [259, 130]] },
    ],
  },
  {
    name: 'Tricks within tricks', rule: 'Drag the loose end of the rope around the nails and fasten it to the empty ring.',
    levels: [
      { id: 'red-and-a-blue', title: 'Red and a blue', kind: 'wind', nails: row([B, R, B]), goal: [hung, stays('Pull only red', [2]), stays('Pull both blues', [1, 3]), falls('Pull red and one blue', [1, 2], [2, 3])] },
      { id: 'either-pair', title: 'Either pair', kind: 'wind', nails: row([R, B, R, B]), goal: [hung, stays('Pull one of each colour', [1, 2], [2, 3], [3, 4], [1, 4]), falls('Pull both reds', [1, 3]), falls('Pull both blues', [2, 4])] },
      { id: 'one-of-three', title: 'Any one of three', kind: 'wind', nails: row([R, B, G]), goal: [hung, falls('Pull any one nail', [1], [2], [3])] },
      { id: 'round-the-table', title: 'Round the table', kind: 'wind', nails: [R, B, G, W].map((color, i) => ({ id: i + 1, color, x: table[i][0], y: table[i][1] })), goal: [hung, stays('Pull two opposite nails', [1, 3], [2, 4]), falls('Pull two neighbours', [1, 2], [2, 3], [3, 4], [1, 4])] },
    ],
  },
  {
    name: 'No clean split', rule: 'Drag the loose end of the rope around the nails and fasten it to the empty ring.',
    levels: [
      { id: 'two-of-three', title: 'Any two of three', kind: 'wind', nails: row([R, B, G]), goal: [hung, stays('Pull any one nail', [1], [2], [3]), falls('Pull any two', [1, 2], [1, 3], [2, 3])] },
      { id: 'three-of-four', title: 'Any three of four', kind: 'wind', nails: row([R, B, G, W]), goal: [hung, stays('Pull any two nails', ...pairs), falls('Pull any three', [1, 2, 3], [1, 2, 4], [1, 3, 4], [2, 3, 4])] },
      { id: 'side-by-side', title: 'Side by side', kind: 'wind', nails: row([R, B, G, W]), goal: [hung, stays('Pull two that are not side by side', [1, 3], [1, 4], [2, 4]), falls('Pull two side by side', [1, 2], [2, 3], [3, 4])] },
      { id: 'red-or-two', title: 'Red, or two others', kind: 'wind', nails: row([B, R, G, W]), goal: [hung, stays('Pull one that is not red', [1], [3], [4]), falls('Pull red', [2]), falls('Pull any two others', [1, 3], [1, 4], [3, 4])] },
    ],
  },
  {
    name: 'Someone else’s knots', rule: 'This rope is already fastened and cannot be moved. Drag the nails into its loops.',
    levels: [
      { id: 'laid-4', title: 'Twelve loops', kind: 'laid', nails: loose([R, B, G]), goal: [hung, stays('Pull any one nail', [1], [2], [3]), falls('Pull any two', [1, 2], [1, 3], [2, 3])],
        rope: [[78, 175], [188, 232], [247, 130], [131, 117], [46, 188], [171, 205], [175, 96], [323, 104], [304, 199], [199, 133], [94, 167], [61, 100], [239, 93], [184, 181]] },
      { id: 'laid-5', title: 'The wide net', kind: 'laid', nails: loose([R, B, G]), goal: [hung, stays('Pull any one nail', [1], [2], [3]), falls('Pull any two', [1, 2], [1, 3], [2, 3])],
        rope: [[82, 166], [232, 99], [303, 251], [209, 218], [36, 125], [76, 265], [277, 224], [283, 99], [182, 172], [44, 185], [69, 100], [257, 168]] },
    ],
  },
  {
    name: 'Worn nails', rule: 'The number on a worn nail is the most times the rope may pass over it. Otherwise the nail breaks.',
    levels: [
      { id: 'worn-1', title: 'Two of three, worn', kind: 'wind', nails: row([R, B, G], [2, 2, 2]), goal: [hung, stays('Pull any one nail', [1], [2], [3]), falls('Pull any two', [1, 2], [1, 3], [2, 3])] },
      { id: 'worn-2', title: 'The weak middle', kind: 'wind', nails: row([R, G, B], [, 2]), goal: [hung, falls('Pull any one nail', [1], [2], [3])] },
      { id: 'worn-3', title: 'Side by side, worn', kind: 'wind', nails: row([R, B, G, W], [2, 2, 2, 2]), goal: [hung, stays('Pull two that are not side by side', [1, 3], [1, 4], [2, 4]), falls('Pull two side by side', [1, 2], [2, 3], [3, 4])] },
      { id: 'worn-4', title: 'Any one of four', kind: 'wind', nails: row([R, B, G, W], [4, 4, 4, 4]), goal: [hung, falls('Pull any one nail', [1], [2], [3], [4])] },
    ],
  },
];
export const LEVELS = ROOMS.flatMap((room, r) => room.levels.map((l) => ({ ...l, room: r, rule: room.rule })));

export const broken = (w, nails) => nails.filter((n) => n.most && passes(w, n.id) > n.most);
/** For each line of the goal, a pull that proves it wrong, or null. */
export const judge = (w, goal) => goal.map((line) => line.sets.find((s) => hangs(w, s) !== line.hang) ?? null);
export const solves = (w, level) => w.length > 0 && !broken(w, level.nails).length && judge(w, level.goal).every((x) => x === null);
