/** Pembantu DOM kecil + kontrol formulir. Semua teks masuk lewat textContent, tidak pernah innerHTML. */
type Child = Node | string | null | undefined | false | Child[];
type Props = { class?: string; [k: string]: unknown };
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props | null, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'class') el.className = v as string;
    else if (k in el && !k.startsWith('aria')) (el as unknown as Record<string, unknown>)[k] = v; else el.setAttribute(k, v === true ? '' : String(v));
  }
  add(el, kids); return el;
}
function add(el: HTMLElement, kids: Child[]) { for (const c of kids) { if (Array.isArray(c)) add(el, c); else if (c) el.append(c); } }

let uid = 0;
export function row(label: string, control: HTMLElement, hint?: string) {
  const id = control.id || (control.id = `f${++uid}`), hid = `${id}h`; if (hint) control.setAttribute('aria-describedby', hid);
  return h('div', { class: 'row' }, h('div', { class: 'lab' }, h('label', { htmlFor: id }, label), hint && h('p', { class: 'hint', id: hid }, hint)), control);
}
export const toggle = (label: string, on: boolean, set: (v: boolean) => void, hint?: string) => row(label, h('input', { type: 'checkbox', role: 'switch', class: 'sw', checked: on, onchange: (e: Event) => set((e.target as HTMLInputElement).checked) }), hint);
export function slider(label: string, v: number, [min, max, step]: [number, number, number], fmt: (v: number) => string, set: (v: number) => void, hint?: string) {
  const out = h('output', null, fmt(v)), inp = h('input', { type: 'range', min: String(min), max: String(max), step: String(step), oninput: () => { out.textContent = fmt(+inp.value); inp.setAttribute('aria-valuetext', fmt(+inp.value)); }, onchange: () => set(+inp.value) });
  inp.value = String(v); inp.setAttribute('aria-valuetext', fmt(v)); const r = row(label, inp, hint); r.append(out); r.classList.add('sl'); return r;
}
export function select<T extends string>(opts: readonly (readonly [T, string])[], v: T, set: (v: T) => void, label?: string) {
  const s = h('select', { 'aria-label': label, onchange: () => set(s.value as T) }, opts.map(([k, t]) => h('option', { value: k }, t))); s.value = v; return s;
}
export function segmented<T extends string>(label: string, opts: readonly (readonly [T, string])[], v: T, set: (v: T) => void) {
  const name = `s${++uid}`;
  return h('fieldset', { class: 'seg' }, h('legend', null, label), h('div', null, opts.map(([k, t]) => h('label', null, h('input', { type: 'radio', name, value: k, checked: k === v, onchange: () => set(k) }), h('span', null, t)))));
}
export const button = (t: string, on: (e: Event) => void, cls = '') => h('button', { type: 'button', class: `btn ${cls}`, onclick: on }, t);
export const section = (title: string, ...kids: Child[]) => h('section', null, h('h3', null, title), ...kids);
