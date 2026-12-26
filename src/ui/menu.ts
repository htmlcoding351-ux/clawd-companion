/** Menu klik kanan / tekan lama pada karakter. */
import type { Host } from '../app/host';
import type { Actor } from '../core/behavior/engine';
import { CURSOR } from './views-control';
import { h } from './dom';
export interface MenuOpts { panel?: () => void; hide?: () => void; quit?: () => void; android?: boolean }
export class PetMenu {
  readonly el = h('div', { class: 'menu', role: 'menu', hidden: true });
  /** jari yang membuka menu tidak boleh ikut menekan item di bawahnya */ private armed = false;
  constructor(root: HTMLElement, private host: Host, private o: MenuOpts) {
    root.append(this.el); for (const t of ['pointerdown', 'pointerup', 'contextmenu']) this.el.addEventListener(t, (e) => { e.stopPropagation(); if (t === 'pointerdown') this.armed = true; if (t === 'contextmenu') e.preventDefault(); });
    this.el.addEventListener('click', (e) => { if (!this.armed && e.detail > 0) { e.preventDefault(); e.stopPropagation(); } }, true);
    document.addEventListener('pointerdown', () => this.close()); document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.close(); });
  }
  get open() { return !this.el.hidden; }
  get rect() { return this.open ? this.el.getBoundingClientRect() : null; }
  close() { this.el.hidden = true; }
  show(a: Actor | null, x: number, y: number) {
    this.armed = false; const H = this.host, S = H.cfg.settings, item = (t: string, f: () => void, on?: boolean) => h('button', { type: 'button', role: on === undefined ? 'menuitem' : 'menuitemcheckbox', 'aria-checked': on === undefined ? undefined : String(on), onclick: () => { this.close(); f(); } }, t);
    const sub = h('details', null, h('summary', null, 'Permainan kursor'), CURSOR.map(([k, l]) => item(l, () => H.edit((c) => { c.settings.cursorMode = k; }), S.cursorMode === k)));
    this.el.replaceChildren(...[
      a && h('b', null, a.cfg.name), a && item('Suruh joget', () => H.engine.perform(a.cfg.id, 'dance', undefined, 5000)), a && item('Suruh tidur', () => H.engine.perform(a.cfg.id, 'sleep', 'sleeping', 20000)),
      item('Bermain bersama', () => H.cmd({ t: 'scene' })), sub, item(H.paused ? 'Lanjutkan' : 'Jeda', () => H.setPaused(!H.paused), undefined), item('Focus Mode', () => H.edit((c) => { c.settings.focusMode = !c.settings.focusMode; }), S.focusMode), item('Bisukan', () => H.edit((c) => { c.settings.sound.mute = !c.settings.sound.mute; }), S.sound.mute),
      this.o.panel && item('Pengaturan', this.o.panel), this.o.hide && item('Sembunyikan', this.o.hide), this.o.quit && item('Keluar', this.o.quit),
    ].filter((n): n is HTMLElement => !!n));
    sub.addEventListener('toggle', () => this.place(x, y)); this.el.hidden = false; this.place(x, y); this.el.querySelector('button')?.focus({ preventScroll: true });
  }
  private place(x: number, y: number) { const r = this.el.getBoundingClientRect(), P = this.el.parentElement!; this.el.style.left = `${Math.max(4, Math.min(P.clientWidth - r.width - 4, x))}px`; this.el.style.top = `${Math.max(4, Math.min(P.clientHeight - r.height - 4, y))}px`; }
}
