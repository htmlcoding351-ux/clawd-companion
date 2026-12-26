import { ANIM, ANIM_CATS, ANIMATIONS, type AnimCategory } from '../core/animation/animations';
import { EXPR, EXPR_GROUPS, EXPRESSIONS, type ExprGroup } from '../core/expression/expressions';
import type { Ctx, ViewFn } from './context';
import { button, h, row, select, slider, toggle } from './dom';
import { Preview } from './preview';

// pilihan pratinjau bertahan saat berpindah menu
const pv = { anim: 'dance', expr: '', cat: 'semua', q: '', speed: 1, dur: 4, move: true, sfx: false, eg: 'semua', eq: '' };
const has = (q: string, ...s: string[]) => s.some((t) => t.toLowerCase().includes(q.trim().toLowerCase()));
const chips = <T extends string>(label: string, opts: [T, string][], cur: string, set: (v: T) => void) => { const el = h('div', { class: 'chips', role: 'group', 'aria-label': label }, opts.map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(k === cur), onclick: (e: Event) => { el.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', 'false')); (e.currentTarget as HTMLElement).setAttribute('aria-pressed', 'true'); set(k); } }, t))); return el; };

export const expressions: ViewFn = (x) => {
  const sel = x.who(), info = h('p', { class: 'count', role: 'status' }), grid = h('div', { class: 'grid' });
  const fill = () => {
    const l = EXPRESSIONS.filter((e) => (pv.eg === 'semua' || (pv.eg === 'favorit' ? x.cfg.settings.favorites.includes(`e:${e.id}`) : e.group === pv.eg)) && has(pv.eq, e.label, e.id));
    info.textContent = l.length ? `${l.length} ekspresi. Arahkan kursor atau fokus untuk melihat geraknya, tekan untuk memainkannya.` : 'Tidak ada yang cocok. Coba kata lain atau pilih Semua.';
    grid.replaceChildren(...l.map((e) => { const p = new Preview(sel.look, 'idle', e.id, 'face', false); p.te = 0.4; p.draw();
      const on = () => p.animate(), off = () => p.freeze();
      return h('button', { type: 'button', class: 'cell', title: e.id, onpointerenter: on, onpointerleave: off, onfocus: on, onblur: off, onclick: () => { x.send({ t: 'perform', id: sel.id, anim: 'idle', expr: e.id, ms: 3500 }); if (e.sfx) x.audio.play(e.sfx, sel, 0, true); pv.expr = e.id; } }, p.el, h('span', null, e.label)); }));
  };
  const q = h('input', { type: 'search', placeholder: 'Cari, misalnya "ngantuk"', value: pv.eq, 'aria-label': 'Cari ekspresi', oninput: () => { pv.eq = q.value; fill(); } });
  fill();
  return [h('div', { class: 'bar' }, q, select(x.cfg.companions.map((c) => [c.id, c.name] as const), sel.id, (v) => x.pick(v), 'Karakter')), chips<ExprGroup | 'semua'>('Kelompok', [['semua', 'Semua'], ...(Object.entries(EXPR_GROUPS) as [ExprGroup, string][])], pv.eg, (v) => { pv.eg = v; fill(); }), info, grid];
};

/** Animation Preview Panel. */
export const animations: ViewFn = (x: Ctx) => {
  const sel = x.who(), P = new Preview(sel.look, pv.anim, pv.expr || ANIM.get(pv.anim)!.expr, 'full'); let played = 0, px = 0, prev = 0, stopped = false;
  P.speed = pv.speed; P.reduced = x.cfg.settings.reducedMotion;
  const bar = h('i', null), title = h('b', null), meta = h('span', null), list = h('div', { class: 'alist' }), info = h('p', { class: 'count', role: 'status' });
  const playB = button('Jeda', () => { if (stopped) return restart(); P.playing = !P.playing; label(); }, 'main'), label = () => { playB.textContent = stopped ? 'Putar' : P.playing ? 'Jeda' : 'Lanjutkan'; };
  const favB = h('button', { type: 'button', class: 'btn', onclick: () => { x.edit((c) => { const k = `a:${pv.anim}`, f = c.settings.favorites; c.settings.favorites = f.includes(k) ? f.filter((z) => z !== k) : [...f, k]; }); mark(); fill(); } });
  const isFav = (id: string) => x.cfg.settings.favorites.includes(`a:${id}`);
  const mark = () => { const f = isFav(pv.anim); favB.textContent = f ? '★ Favorit' : '☆ Jadikan favorit'; favB.setAttribute('aria-pressed', String(f)); };
  const total = () => { const a = ANIM.get(pv.anim)!; return a.loop ? pv.dur : a.ms / 1000 / pv.speed; };
  const restart = () => { played = 0; prev = 0; P.t = 0; P.te = 0; px = 0; stopped = false; P.playing = true; label(); };
  const stop = () => { stopped = true; P.playing = false; P.t = 0; px = 0; played = 0; bar.style.width = '0'; P.el.style.translate = '0 0'; P.draw(); label(); };
  const choose = (id: string) => { pv.anim = id; const a = ANIM.get(id)!; P.anim = id; P.expr = pv.expr || a.expr; title.textContent = a.label; meta.textContent = `${ANIM_CATS[a.cat]}, ${a.loop ? 'berulang' : 'sekali'}, ${(a.ms / 1000).toFixed(1)} dtk, ekspresi bawaan ${EXPR.get(a.expr)!.label}${a.sfx.length ? `, ${a.sfx.length} suara` : ''}`; mark(); restart(); list.querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.id === id))); };
  P.onStep = (dt) => {
    if (!P.playing) return; const a = ANIM.get(pv.anim)!; played += dt; bar.style.width = `${Math.min(100, (played / total()) * 100)}%`;
    const u = P.t / (a.ms / 1000); if (pv.sfx) for (const [at, id] of a.sfx) { const from = prev === 0 ? -1e-6 : prev, n0 = Math.floor(from - at), n1 = Math.floor(u - at); if (n1 > n0 && (a.loop || n1 === 0)) x.audio.play(id, sel, 0, true); } prev = u;
    if (pv.move && a.speed) { px += P.dir * a.speed * dt * pv.speed * (a.id === 'moonwalk' ? -1 : 1); if (Math.abs(px) > 40) { px = Math.sign(px) * 40; P.dir = (-P.dir) as 1 | -1; } P.el.style.translate = `${(px / 124) * 100}% 0`; } else P.el.style.translate = '0 0';
    if (played >= total() + 0.35) { if (a.loop) stop(); else restart(); }
  };
  const fill = () => {
    const l = ANIMATIONS.filter((a) => (pv.cat === 'semua' || (pv.cat === 'favorit' ? isFav(a.id) : a.cat === pv.cat)) && has(pv.q, a.label, a.id));
    info.textContent = l.length ? `${l.length} animasi` : pv.cat === 'favorit' ? 'Belum ada favorit. Pilih animasi lalu tekan Jadikan favorit.' : 'Tidak ada yang cocok. Coba kata lain atau pilih Semua.';
    list.replaceChildren(...l.map((a) => h('button', { type: 'button', 'data-id': a.id, 'aria-current': String(a.id === pv.anim), onclick: () => choose(a.id) }, isFav(a.id) && '★ ', a.label)));
  };
  const q = h('input', { type: 'search', placeholder: 'Cari, misalnya "laptop"', value: pv.q, 'aria-label': 'Cari animasi', oninput: () => { pv.q = q.value; fill(); } });
  fill(); choose(pv.anim);
  return [h('div', { class: 'player' }, h('div', { class: 'lcd screen' }, P.el, h('div', { class: 'prog' }, bar)), h('div', { class: 'pinfo' }, title, meta),
    h('div', { class: 'btns' }, playB, button('Berhenti', stop), favB, button(`Mainkan pada ${sel.name}`, () => { x.send({ t: 'perform', id: sel.id, anim: pv.anim, expr: pv.expr || undefined, ms: ANIM.get(pv.anim)!.loop ? pv.dur * 1000 : undefined }); x.toast(sel.active ? `${sel.name} sedang memperagakannya.` : `${sel.name} sedang tidak tampil, jadi karakter pertama yang memperagakannya.`); })),
    h('div', { class: 'opts' }, row('Karakter', select(x.cfg.companions.map((c) => [c.id, c.name] as const), sel.id, (v) => x.pick(v))),
      row('Gabungkan dengan ekspresi', select([['', 'Bawaan animasi'], ...EXPRESSIONS.map((e) => [e.id, e.label] as const)] as [string, string][], pv.expr, (v) => { pv.expr = v; P.expr = v || ANIM.get(pv.anim)!.expr; P.te = 0; })),
      slider('Kecepatan', pv.speed, [0.25, 2, 0.25], (v) => `${v}x`, (v) => { pv.speed = v; P.speed = v; }), slider('Durasi animasi berulang', pv.dur, [1, 15, 1], (v) => `${v} dtk`, (v) => { pv.dur = v; }),
      toggle('Pratinjau perpindahan', pv.move, (v) => { pv.move = v; px = 0; }), toggle('Bunyikan SFX', pv.sfx, (v) => { pv.sfx = v; }))),
    h('div', { class: 'bar' }, q), chips<AnimCategory | 'semua' | 'favorit'>('Kategori', [['semua', 'Semua'], ['favorit', 'Favorit'], ...(Object.entries(ANIM_CATS) as [AnimCategory, string][])], pv.cat, (v) => { pv.cat = v; fill(); }), info, list];
};
