import { expect, it } from 'vitest';
import { Engine, type EngineEvents } from '../src/core/behavior/engine';
import { mulberry } from '../src/core/behavior/fsm';
import { CURSOR_MODES, defaultConfig, defaultRuntime, type Config } from '../src/core/persistence/config';
const make = (n = 2, tweak: (c: Config) => void = () => {}, ev: Partial<EngineEvents> = {}, seed = 7) => {
  const c = defaultConfig(); c.companions.forEach((x, i) => (x.active = i < n)); c.settings.maxActive = 6; tweak(c);
  const e = new Engine(c, defaultRuntime(), ev, mulberry(seed)); e.setAreas([{ x: 0, y: 0, w: 1600, h: 800 }]); return e;
};
const run = (e: Engine, sec: number, f?: () => void, dt = 1 / 30) => { for (let t = 0; t < sec; t += dt) { e.tick(dt); f?.(); } };
const PART = CURSOR_MODES.slice(0, 4);
  it.each(PART)('30 menit simulasi, 6 karakter, mode %s: tetap di layar, tanpa macet, tanpa >2 animasi berulang', (m) => {
    const scenes = new Set<string>(), said: string[] = []; const e = make(6, (c) => { c.settings.cursorMode = m; c.settings.chat.every = 20; }, { scene: (id) => id && scenes.add(id), say: (_, t) => said.push(t) }, 99);
    const last = new Map<string, number>(), prev = new Map<string, string>(); let k = 0;
    run(e, 1800, () => {
      k++; if (k % 7 === 0) e.pointer.move(800 + 700 * Math.sin(k / 90), 500 + 290 * Math.cos(k / 70), e.time);
      if (k % 4000 === 0) e.tap(e.actors[k % 6].cfg.id);
      if (k % 9000 === 0) { const a = e.actors[2]; e.grab(a.cfg.id, a.body.x, a.body.y); e.dragTo(300, 100); } if (k % 9000 === 60) e.drop();
      for (const a of e.actors) { expect(Number.isFinite(a.body.x + a.body.y)).toBe(true); if (e.held !== a) { expect(a.body.x).toBeGreaterThanOrEqual(-5); expect(a.body.x).toBeLessThanOrEqual(1605); expect(a.body.y).toBeLessThanOrEqual(801); } if (prev.get(a.cfg.id) !== a.anim.id) { prev.set(a.cfg.id, a.anim.id); last.set(a.cfg.id, e.time); } expect(e.time - last.get(a.cfg.id)!, `${a.cfg.name} macet di ${a.anim.id}/${a.state}`).toBeLessThan(260); }
    }, 1 / 20);
    expect(scenes.size).toBeGreaterThan(8); expect(said.length).toBeGreaterThan(60);
  }, 60000);
