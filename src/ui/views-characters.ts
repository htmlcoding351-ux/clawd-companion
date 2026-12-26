import { ACCESSORIES, BODY_SHAPES } from '../core/character/renderer';
import { EYE_STYLES } from '../core/expression/face';
import { PERSONALITIES, type PersonalityId } from '../core/behavior/personality';
import { cleanName, DEFAULT_COMPANIONS, ROLES, TIMBRES, type CompanionCfg } from '../core/persistence/config';
import type { ViewFn } from './context';
import { button, h, row, section, segmented, select, slider, toggle } from './dom';
import { Preview } from './preview';

export const BODY_LABEL: Record<string, string> = { box: 'Kotak', round: 'Bulat', tall: 'Tinggi', wide: 'Lebar', monitor: 'Monitor', drop: 'Tetes' };
const EYE_LABEL: Record<string, string> = { round: 'Bulat', square: 'Persegi', tall: 'Tinggi', dot: 'Titik', wide: 'Lebar', visor: 'Visor' };
const ACC_LABEL: Record<string, string> = { none: 'Tanpa aksesori', glasses: 'Kacamata', cap: 'Topi', beanie: 'Kupluk', headphones: 'Headphone', headset: 'Headset', bow: 'Pita', scarf: 'Syal', crown: 'Mahkota', wizard: 'Topi penyihir', tie: 'Dasi', flower: 'Bunga', beret: 'Baret', antenna: 'Antena', goggles: 'Goggles', bandana: 'Bandana' };
const TIMBRE_LABEL: Record<string, string> = { tr: 'Lembut', sq: 'Retro', si: 'Bening', sa: 'Cempreng' };
const SWATCH = ['#f08a3c', '#e8564a', '#ff8fb8', '#9a6bea', '#4a8df0', '#3fb8c4', '#4fbf67', '#ffd24a', '#dcebff', '#8a9294', '#1d2723'];
const PERS = Object.entries(PERSONALITIES).map(([k, p]) => [k, p.label] as const) as [PersonalityId, string][];

export const companions: ViewFn = (x) => {
  const S = x.cfg.settings, sel = x.who(), n = x.cfg.companions.filter((c) => c.active).length;
  const up = (f: (c: CompanionCfg) => void, re = false) => x.edit((c) => { const t = c.companions.find((q) => q.id === sel.id); if (t) f(t); }, re);
  const big = new Preview(sel.look, 'idle', 'happy');
  const look = (f: (c: CompanionCfg) => void) => { up(f); const c = x.who(); big.look = c.look; strip.querySelector(`[data-id="${CSS.escape(c.id)}"] canvas`)?.replaceWith(new Preview(c.look).el); };
  const add = (from?: CompanionCfg) => {
    const id = `t${Date.now().toString(36)}`; let ok = false;
    x.edit((c) => { if (c.companions.length >= 24) return; ok = true; const b = structuredClone(from ?? { ...DEFAULT_COMPANIONS[0], name: 'Teman baru', look: { ...DEFAULT_COMPANIONS[0].look, color: SWATCH[Math.floor(Math.random() * 10)], body: BODY_SHAPES[Math.floor(Math.random() * 6)] } }); c.companions.push({ ...b, id, name: from ? cleanName(`${from.name} 2`) : b.name, active: c.companions.filter((q) => q.active).length < c.settings.maxActive }); });
    if (ok) { x.pick(id); x.toast('Karakter ditambahkan.'); } else x.toast('Sudah 24 karakter. Hapus salah satu dulu.');
  };
  const strip = h('div', { class: 'strip', role: 'listbox', 'aria-label': 'Pilih karakter' }, x.cfg.companions.map((c) => h('button', { type: 'button', role: 'option', 'aria-selected': String(c.id === sel.id), 'data-id': c.id, class: c.active ? 'on' : '', onclick: () => x.pick(c.id) }, new Preview(c.look, 'idle', c.active ? 'happy' : 'sleepy', 'face', c.id === sel.id).el, h('span', null, c.name), h('small', null, c.active ? 'tampil' : 'istirahat'))),
    h('button', { type: 'button', class: 'plus', onclick: () => add() }, h('b', null, '+'), h('span', null, 'Add Companion')));
  const color = (key: 'color' | 'accent', label: string) => {
    const inp = h('input', { type: 'color', value: sel.look[key], oninput: () => look((c) => { c.look[key] = inp.value; }) });
    return h('div', { class: 'row col' }, h('div', { class: 'lab' }, h('label', null, label)), h('div', { class: 'sws' }, inp, SWATCH.map((s) => h('button', { type: 'button', class: 'dot', style: `background:${s}`, 'aria-label': `${label} ${s}`, onclick: () => { inp.value = s; look((c) => { c.look[key] = s; }); } }))));
  };
  const name = h('input', { type: 'text', value: sel.name, maxLength: 16, onchange: () => up((c) => { c.name = cleanName(name.value, c.name); }, true) });
  const pitch = (label: string) => x.audio.play(label, x.who(), 0, true);
  const def = DEFAULT_COMPANIONS.find((d) => d.id === sel.id);
  return [strip,
    slider('Jumlah karakter aktif maksimum', S.maxActive, [1, 6, 1], (v) => `${v} karakter`, (v) => x.edit((c) => { c.settings.maxActive = v; }, true), n > S.maxActive ? `${n} karakter ditandai tampil, tetapi hanya ${S.maxActive} pertama yang muncul.` : undefined),
    h('div', { class: 'editor' }, h('div', { class: 'lcd tall' }, big.el, h('p', null, `${sel.name}, ${PERSONALITIES[sel.personality].label}`)),
      h('div', null,
        toggle(`Tampilkan ${sel.name}`, sel.active, (v) => { if (!v && n === 1) { x.toast('Minimal satu karakter harus tampil.'); return x.rerender(); } up((c) => { c.active = v; }, true); }),
        row('Nama', name), color('color', 'Warna badan'), color('accent', 'Warna aksen'),
        row('Bentuk tubuh', select(BODY_SHAPES.map((b) => [b, BODY_LABEL[b]] as const), sel.look.body, (v) => look((c) => { c.look.body = v; }))),
        row('Bentuk mata', select(EYE_STYLES.map((b) => [b, EYE_LABEL[b]] as const), sel.look.eyes, (v) => look((c) => { c.look.eyes = v; }))),
        row('Aksesori', select(ACCESSORIES.map((b) => [b, ACC_LABEL[b]] as const), sel.look.accessory, (v) => look((c) => { c.look.accessory = v; }))),
        row('Kepribadian', select(PERS, sel.personality, (v) => up((c) => { c.personality = v; }, true)), PERSONALITIES[sel.personality].desc),
        row('Peran saat coding bersama', select(ROLES.map((r) => [r, r] as const), sel.role, (v) => up((c) => { c.role = v; }))),
        slider('Kesabaran', sel.patience, [0, 1, 0.1], (v) => (v < 0.34 ? 'gampang ngambek' : v < 0.67 ? 'biasa' : 'sabar sekali'), (v) => up((c) => { c.patience = v; })))),
    section('Suara', segmented('Warna suara', TIMBRES.map((t) => [t, TIMBRE_LABEL[t]] as const), sel.voice.timbre, (v) => { up((c) => { c.voice.timbre = v; }); pitch('laugh'); }),
      slider('Nada', sel.voice.pitch, [0.5, 2, 0.05], (v) => `${v.toFixed(2)}x`, (v) => { up((c) => { c.voice.pitch = v; }); pitch('laugh'); }),
      slider('Volume karakter ini', sel.voice.volume, [0, 1, 0.05], (v) => `${Math.round(v * 100)}%`, (v) => up((c) => { c.voice.volume = v; })), button('Coba suaranya', () => pitch('laugh'))),
    h('div', { class: 'btns' }, button('Gandakan', () => add(sel)), def && button('Kembalikan ke bawaan', () => up((c) => Object.assign(c, structuredClone(def), { active: c.active }), true)),
      button(`Hapus ${sel.name}`, (e) => { const b = e.currentTarget as HTMLButtonElement; if (x.cfg.companions.length === 1) return x.toast('Karakter terakhir tidak bisa dihapus.'); if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = `Tekan lagi untuk menghapus ${sel.name}`; setTimeout(() => { delete b.dataset.sure; b.textContent = `Hapus ${sel.name}`; }, 3000); return; } x.edit((c) => { c.companions = c.companions.filter((q) => q.id !== sel.id); if (!c.companions.some((q) => q.active)) c.companions[0].active = true; }); x.pick(x.cfg.companions[0].id); x.toast(`${sel.name} dihapus.`); }, 'danger'))].filter((q): q is HTMLElement => !!q);
};

const TRAIT: [string, (p: (typeof PERSONALITIES)[PersonalityId]) => number][] = [['Aktif', (p) => p.act / 1.7], ['Sabar', (p) => p.patience / 2], ['Tertarik kursor', (p) => p.cursor / 1.8], ['Suka bergaul', (p) => p.social / 2], ['Suka tidur', (p) => p.sleep / 2.2]];
export const personalityView: ViewFn = (x) => {
  const sel = x.who(), cur = PERSONALITIES[sel.personality];
  return [h('div', { class: 'row' }, h('div', { class: 'lab' }, h('b', null, 'Atur kepribadian untuk')), select(x.cfg.companions.map((c) => [c.id, c.name] as const), sel.id, (v) => x.pick(v), 'Karakter')),
    h('div', { class: 'traits lcd' }, new Preview(sel.look, 'idle', cur.exprs[0]).el, h('dl', null, TRAIT.map(([l, f]) => [h('dt', null, l), h('dd', null, h('i', { style: `width:${Math.round(Math.min(1, f(cur)) * 100)}%` }))]))),
    h('div', { class: 'plist', role: 'radiogroup', 'aria-label': 'Kepribadian' }, PERS.map(([k, l]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === sel.personality), onclick: () => x.edit((c) => { c.companions.find((q) => q.id === sel.id)!.personality = k; }, true) }, new Preview(sel.look, 'idle', PERSONALITIES[k].exprs[0], 'face', false).el, h('span', null, h('b', null, l), h('small', null, PERSONALITIES[k].desc)))))];
};
