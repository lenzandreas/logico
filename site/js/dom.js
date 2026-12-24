export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k in e) e[k] = v; else e.setAttribute(k, v);
  e.append(...kids);
  return e;
}
export const button = (text, onclick, props = {}) => el('button', { type: 'button', textContent: text, onclick, ...props });
/** Reads or writes one saved value. Without storage the game still works. */
export function store(key, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem('thread/' + key));
    localStorage.setItem('thread/' + key, JSON.stringify(value));
  } catch { /* private mode, full or damaged storage */ }
  return null;
}
