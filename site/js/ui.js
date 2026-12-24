// Tiny helpers shared by the three prototypes.
export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k in e) e[k] = v; else e.setAttribute(k, v);
  e.append(...kids);
  return e;
}
export const button = (text, onclick, props = {}) => el('button', { type: 'button', textContent: text, onclick, ...props });
export function svg(tag, props = {}, ...kids) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(props)) e.setAttribute(k, v);
  e.append(...kids);
  return e;
}
export function store(key, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem('logico/' + key));
    localStorage.setItem('logico/' + key, JSON.stringify(value));
  } catch { /* storage may be unavailable: play on without it */ }
  return null;
}
