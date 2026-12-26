/** Pratinjau karakter hidup. Satu ticker 30 FPS untuk semua kanvas; berhenti sendiri bila tidak ada yang terlihat. */
import { ANIM } from '../core/animation/animations';
import { CENTER, GROUND, type Appearance } from '../core/character/renderer';
import { EXPR } from '../core/expression/expressions';
import { SpriteCanvas } from '../stage/view';

const live = new Set<Preview>(); let timer = 0, last = 0;
function loop() {
  const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
  for (const p of [...live]) { if (!p.el.isConnected) { live.delete(p); continue; } if (p.el.offsetParent) p.step(dt); }
  timer = live.size && !document.hidden ? window.setTimeout(loop, 33) : 0;
}
document.addEventListener('visibilitychange', () => kick());
const kick = () => { if (!timer && live.size && !document.hidden) { last = performance.now(); timer = window.setTimeout(loop, 33); } };
export const CROP = { face: [CENTER - 24, GROUND - 40, 48, 44], full: [CENTER - 62, GROUND - 78, 124, 88] } as Record<string, [number, number, number, number]>;

export class Preview {
  readonly sc: SpriteCanvas; t = 0; te = 0; speed = 1; playing = true; reduced = false; dir: 1 | -1 = 1; onStep?: (dt: number) => void;
  constructor(public look: Appearance, public anim = 'idle', public expr = 'neutral', crop: keyof typeof CROP = 'face', auto = true) {
    this.sc = new SpriteCanvas(CROP[crop]); this.draw(); if (auto) this.animate();
  }
  get el() { return this.sc.el; }
  animate() { live.add(this); queueMicrotask(kick); }
  freeze() { live.delete(this); this.t = 0; this.te = 0.4; this.draw(); }
  step(dt: number) { if (this.playing) { this.t += dt * this.speed; this.te += dt; } this.onStep?.(dt); this.draw(); }
  draw() { this.sc.draw({ look: this.look, anim: ANIM.get(this.anim)!, expr: EXPR.get(this.expr)!, t: this.t, te: this.te, dir: this.dir, reduced: this.reduced }); }
}
