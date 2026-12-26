/** Panggung: menggambar aktor, benda, dan balon percakapan; menerjemahkan pointer menjadi aksi engine. */
import { CANVAS_H, CANVAS_W, CENTER, GROUND } from '../core/character/renderer';
import type { Actor, Engine } from '../core/behavior/engine';
import { SpriteCanvas, spriteEl } from './view';

interface View { sc: SpriteCanvas; bubble: HTMLDivElement; text: string; drawn: number }
export interface StageOpts { onMenu(a: Actor | null, x: number, y: number): void; onDouble(a: Actor): void; onGesture?(): void }

export class Stage {
  private views = new Map<Actor, View>(); private items = new Map<number, HTMLElement>(); private raf = 0; private timer = 0; private lastT = 0;
  private down: { a: Actor; x: number; y: number; id: number; grabbed: boolean; long: number } | null = null; private lastTap: { a: Actor; t: number } | null = null;
  fps = 0; ms = 0; private frames = 0; private cost = 0; private mark = 0; running = false; private osReduced = matchMedia('(prefers-reduced-motion: reduce)');
  constructor(readonly root: HTMLElement, readonly e: Engine, private o: StageOpts) {
    root.addEventListener('pointerdown', (v) => this.onDown(v)); root.addEventListener('pointermove', (v) => { this.pointer(v.clientX, v.clientY); });
    root.addEventListener('pointerup', (v) => this.onUp(v)); root.addEventListener('pointercancel', () => this.cancel());
    root.addEventListener('contextmenu', (v) => { v.preventDefault(); if (this.down?.grabbed) return; this.cancel(); o.onMenu(this.hit(v.clientX, v.clientY, 10), v.clientX, v.clientY); });
  }
  get dragging() { return !!this.down; }
  /** Aktor di bawah titik; diperluas sedikit agar mudah disentuh. */
  hit(x: number, y: number, pad = 4): Actor | null {
    const s = this.e.size; let best: Actor | null = null, bd = 1e9;
    for (const a of this.e.actors) { const dx = Math.abs(x - a.body.x), dy = a.body.y - y; if (dx < 17 * s + pad && dy > -6 * s - pad && dy < (this.e.held === a ? 44 : 34) * s + pad && dx < bd) { bd = dx; best = a; } }
    return best;
  }
  /** Pointer dari DOM atau dari pembaca posisi kursor platform. */
  pointer(x: number, y: number) {
    this.e.pointer.move(x, y, this.e.time); const d = this.down; if (!d) return;
    if (!d.grabbed && Math.hypot(x - d.x, y - d.y) > 6) { d.grabbed = true; clearTimeout(d.long); this.e.grab(d.a.cfg.id, d.x, d.y); }
    if (d.grabbed) this.e.dragTo(x, y);
  }
  private onDown(v: PointerEvent) {
    this.o.onGesture?.(); if (v.button !== 0 || this.down) return;
    const a = this.hit(v.clientX, v.clientY, v.pointerType === 'touch' ? 10 : 4); this.e.pointer.move(v.clientX, v.clientY, this.e.time); if (!a) return;
    try { this.root.setPointerCapture(v.pointerId); } catch { /* pointer sintetis */ }
    const x = v.clientX, y = v.clientY;
    this.down = { a, x, y, id: v.pointerId, grabbed: false, long: v.pointerType === 'touch' ? window.setTimeout(() => { this.down = null; this.o.onMenu(a, x, y); }, 550) : 0 };
  }
  private onUp(v: PointerEvent) {
    const d = this.down; if (!d || d.id !== v.pointerId) return; this.down = null; clearTimeout(d.long);
    if (d.grabbed) { this.e.drop(); return; }
    const now = performance.now(), dbl = this.lastTap && this.lastTap.a === d.a && now - this.lastTap.t < 350; this.lastTap = dbl ? null : { a: d.a, t: now };
    if (dbl) this.o.onDouble(d.a); else this.e.tap(d.a.cfg.id);
  }
  cancel() { const d = this.down; this.down = null; if (d) { clearTimeout(d.long); if (d.grabbed) this.e.drop(); } }

  // ───────── loop
  start() { if (this.running) return; this.running = true; this.lastT = this.mark = performance.now(); this.frames = this.cost = 0; this.next(); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); clearTimeout(this.timer); this.fps = 0; this.ms = 0; }
  /** 60/30/15 FPS; turun otomatis saat baterai dihemat atau semua karakter tidur. */
  get targetFps(): number {
    const S = this.e.cfg.settings; let f: number = S.batterySaver ? Math.min(S.fps, 30) : S.fps;
    if (!this.down && this.e.actors.length && this.e.actors.every((a) => a.state === 'SLEEPING')) f = Math.min(f, 15);
    return f;
  }
  private next() {
    if (!this.running) return; const f = this.targetFps;
    if (f >= 60) this.raf = requestAnimationFrame((t) => this.frame(t));
    else this.timer = window.setTimeout(() => { this.raf = requestAnimationFrame((t) => this.frame(t)); }, 1000 / f - 9);
  }
  private frame(t: number) {
    // layar 120/144 Hz: tetap paling banyak ±60 langkah per detik
    if (t - this.lastT < 1000 / this.targetFps - 6) { this.raf = requestAnimationFrame((n) => this.frame(n)); return; }
    const t0 = performance.now(), dt = (t - this.lastT) / 1000; this.lastT = t; this.e.tick(Math.max(0, dt)); this.draw(t0);
    this.frames++; this.cost += performance.now() - t0;
    if (t0 - this.mark > 1000) { this.fps = Math.round((this.frames * 1000) / (t0 - this.mark)); this.ms = this.cost / this.frames; this.frames = 0; this.cost = 0; this.mark = t0; }
    this.next();
  }
  /** Gambar ulang; sprite cukup 30x/detik (gaya pixel art), posisi tetap mengikuti FPS penuh. */
  draw(now = performance.now(), force = false) {
    const e = this.e, S = e.cfg.settings, k = e.size, red = S.reducedMotion || this.osReduced.matches;
    for (const [a, v] of this.views) if (!e.actors.includes(a)) { v.sc.el.remove(); v.bubble.remove(); this.views.delete(a); }
    this.root.style.opacity = String(S.opacity);
    for (const a of e.actors) {
      let v = this.views.get(a);
      if (!v) { v = { sc: new SpriteCanvas(), bubble: document.createElement('div'), text: '', drawn: -1e9 }; v.sc.el.classList.add('actor'); v.sc.el.dataset.id = a.cfg.id; v.bubble.className = 'bubble'; this.root.append(v.sc.el, v.bubble); this.views.set(a, v); }
      const c = v.sc.el, x = Math.round(a.body.x - CENTER * k), y = Math.round(a.body.y - GROUND * k);
      c.style.width = `${CANVAS_W * k}px`; c.style.height = `${CANVAS_H * k}px`; c.style.transform = `translate3d(${x}px,${y}px,0)`; c.style.zIndex = e.held === a ? '3' : '1';
      if (force || now - v.drawn > 30) { v.drawn = now; v.sc.draw({ look: a.cfg.look, anim: a.anim, expr: a.expr, t: a.animT, te: a.exprT, gaze: a.gaze, dir: a.dir, talk: !!a.bubble && e.time < a.bubble.talkUntil, reduced: red, shadow: !a.body.air }); }
      const text = a.bubble?.text ?? '';
      if (text !== v.text) { v.text = text; if (text) v.bubble.textContent = text; v.bubble.classList.toggle('on', !!text); }
      if (text) {
        const W = this.root.clientWidth, w = v.bubble.offsetWidth, h = v.bubble.offsetHeight, bx = Math.max(4, Math.min(W - w - 4, a.body.x - w / 2)), by = a.body.y - 40 * k - h;
        const under = by < 4; v.bubble.classList.toggle('under', under); v.bubble.style.transform = `translate3d(${Math.round(bx)}px,${Math.round(under ? Math.min(a.body.y + 10, this.root.clientHeight - h - 4) : by)}px,0)`; v.bubble.style.setProperty('--tail', `${Math.round(Math.max(12, Math.min(w - 12, a.body.x - bx)))}px`);
      }
    }
    for (const [id, el] of this.items) if (!e.items.some((i) => i.id === id)) { el.remove(); this.items.delete(id); }
    for (const it of e.items) {
      let el = this.items.get(it.id); if (!el) { el = spriteEl(it.sprite, k); el.classList.add('item'); this.root.append(el); this.items.set(it.id, el); }
      el.style.visibility = it.t < 0 ? 'hidden' : 'visible'; el.style.transform = `translate3d(${it.x}px,${it.y}px,0) translate(-50%,-50%) rotate(${red ? 0 : Math.round(it.rot / 0.785) * 45}deg)`;
    }
  }
}
