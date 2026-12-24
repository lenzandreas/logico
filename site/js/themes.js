// One wall colour and one kind of frame per room.
//   wall, panel: paint above and below the rail
//   wood: frame colours from dark to light
export const THEMES = [
  { wall: '#17454e', panel: '#0e3039', wood: ['#6b4220', '#b9793a', '#e3ae68'] },
  { wall: '#23386b', panel: '#162548', wood: ['#7d8794', '#cfd6dc', '#ffffff'] },
  { wall: '#4b2b52', panel: '#321b38', wood: ['#7a5a17', '#d0a136', '#ffe08c'] },
  { wall: '#1f4b3d', panel: '#133229', wood: ['#2a1a12', '#5b3a26', '#94694a'] },
  { wall: '#5c2a34', panel: '#3e1a22', wood: ['#7a5a17', '#d0a136', '#ffe08c'] },
  { wall: '#4d3826', panel: '#332417', wood: ['#1d1a19', '#3b3634', '#79706b'] },
];
/** Enamel colours of a nail: shade, body, highlight. */
export const NAIL = {
  red: ['#b52a17', '#f25c45', '#ffc0b2'], blue: ['#1f63b8', '#5aa8ff', '#d3e8ff'],
  gold: ['#b07a0c', '#f7c044', '#fff0c2'], white: ['#b9ab8c', '#fff8e8', '#ffffff'],
};
