/** Host: merangkai engine, panggung, audio, penyimpanan, bus, dan integrasi untuk satu jendela. */
import { ANIM } from '../core/animation/animations';
import { EXPR } from '../core/expression/expressions';
import { Engine } from '../core/behavior/engine';
import { SCENE } from '../core/social/scenes';
import { levelOf } from '../core/social/relations';
import { SHOWS } from '../core/coding/status';
import { sanitize, sanitizeRuntime, type Config } from '../core/persistence/config';
import { AudioPlayer } from '../stage/audio';
import { Stage, type StageOpts } from '../stage/stage';
import { platform, type Bus } from '../platform/platform';
import { createAi } from './ai';
import type { Cmd, HostState } from './protocol';

export class Host {
  readonly engine: Engine; readonly stage: Stage; readonly audio: AudioPlayer;
  private key = ''; private ai = { note: '' }; private log: HostState['log'] = []; private sceneLabel = ''; private saveT = 0; private rtT = 0; private listening = 0; paused = false; private hidden = false;
  onState?: (paused: boolean) => void;
  static async create(root: HTMLElement, bus: Bus, o: StageOpts, tweak?: (c: Config) => void) {
    const [c, r, a] = await Promise.all([platform.load('config'), platform.load('runtime'), platform.load('ai')]);
    const cfg = sanitize(c); tweak?.(cfg); return new Host(root, bus, o, cfg, sanitizeRuntime(r), a, tweak);
  }
  private constructor(root: HTMLElement, private bus: Bus, o: StageOpts, cfg: Config, rt: ReturnType<typeof sanitizeRuntime>, ai: unknown, private tweak?: (c: Config) => void) {
    this.engine = new Engine(cfg, rt, {
      sfx: (id, who, x, user) => this.audio?.play(id, who, x === undefined ? 0 : (x / Math.max(1, root.clientWidth)) * 1.6 - 0.8, user),
      say: (w, text) => { this.log.push({ who: w.name, text }); if (this.log.length > 14) this.log.shift(); },
      scene: (_, l) => { this.sceneLabel = l; }, runtime: () => this.saveRuntime(),
    });
    this.audio = new AudioPlayer(() => this.engine.cfg.settings.sound);
    this.stage = new Stage(root, this.engine, { ...o, onGesture: () => { this.audio.unlock(); o.onGesture?.(); } });
    this.setKey(ai); this.applyAi();
    bus.on('config', (c: unknown) => this.apply(sanitize(c), false)); bus.on('cmd', (c: Cmd) => this.cmd(c));
    setInterval(() => { if (performance.now() < this.listening) this.bus.send('state', this.state()); }, 1000);
    document.addEventListener('visibilitychange', () => this.setHidden(document.hidden));
    window.addEventListener('pagehide', () => this.flush());
  }
  private setKey(d: unknown) { const k = (d as { key?: unknown } | null)?.key; this.key = typeof k === 'string' ? k : ''; }
  private applyAi() { const A = this.engine.cfg.settings.ai; this.engine.ai = A.enabled && this.key ? createAi(() => this.key, () => this.engine.cfg.settings.ai.model, this.ai) : null; }
  get cfg() { return this.engine.cfg; }
  /** Ubah konfigurasi dari sisi host (menu klik kanan) dan beri tahu panel. */
  edit(f: (c: Config) => void) { const c = structuredClone(this.cfg); f(c); this.apply(sanitize(c), true); this.bus.send('config', this.cfg); }
  private apply(c: Config, save: boolean) {
    this.tweak?.(c); this.engine.setConfig(c); this.applyAi(); if (save) { clearTimeout(this.saveT); this.saveT = window.setTimeout(() => void platform.save('config', c), 300); }
    if (!this.stage.running) this.stage.draw(undefined, true); this.onConfig?.(c);
  }
  onConfig?: (c: Config) => void;
  private saveRuntime() { clearTimeout(this.rtT); this.rtT = window.setTimeout(() => void platform.save('runtime', this.engine.rel.rt), 2000); }
  flush() { void platform.save('runtime', this.engine.rel.rt); }
  private sync() { const run = !this.paused && !this.hidden; this.engine.paused = !run; if (run) this.stage.start(); else { this.stage.cancel(); this.stage.stop(); } }
  setPaused(on: boolean) { this.paused = on; this.sync(); this.onState?.(on); this.push(); }
  get isHidden() { return this.hidden; }
  setHidden(on: boolean) { this.hidden = on; this.sync(); }
  start() { this.sync(); }
  private push() { this.bus.send('state', this.state()); }
  cmd(c: Cmd) {
    const e = this.engine;
    switch (c.t) {
      case 'hello': this.listening = performance.now() + 5000; break;
      case 'pause': this.setPaused(c.on); return;
      case 'perform': e.perform(c.id, c.anim, c.expr, c.ms); break;
      case 'stop': e.abortScene(); for (const a of e.actors) e.perform(a.cfg.id, 'idle', 'neutral', 300); break;
      case 'scene': if (!e.startScene(c.id)) this.ai.note = 'Belum bisa: perlu cukup karakter aktif yang sedang bebas di layar yang sama.'; else this.ai.note = ''; break;
      case 'chat': e.abortScene(); if (!e.startChat(c.topic)) this.ai.note = 'Belum bisa mengobrol: perlu dua karakter aktif yang sedang bebas.'; break;
      case 'status': e.setStatus(c.s); break;
      case 'forget': e.rel.rt.relations = {}; e.rel.rt.caught = 0; this.saveRuntime(); break;
      case 'aiChanged': void platform.load('ai').then((d) => { this.setKey(d); this.applyAi(); }); break;
    }
    this.push();
  }
  state(): HostState {
    const e = this.engine, C = e.cfg.companions, name = new Map(C.map((c) => [c.id, c.name]));
    const relations = Object.keys(e.rel.rt.relations).map((k) => k.split('|') as [string, string]).filter(([a, b]) => name.has(a) && name.has(b)).map(([a, b]) => {
      const r = e.rel.get(a, b), f = e.rel.favorite(a, b); return { a: name.get(a)!, b: name.get(b)!, v: r.a, level: levelOf(r.a), n: r.n, fav: f === 'chat' ? 'Mengobrol' : f && SCENE.get(f)?.label };
    }).sort((x, y) => y.v - x.v);
    return {
      paused: this.paused, status: e.status, presence: e.presence, quiet: e.quiet, fps: this.stage.fps, ms: this.stage.ms, caught: e.rel.rt.caught, relations, log: [...this.log], note: this.ai.note, sleepingLoop: this.stage.targetFps < e.cfg.settings.fps,
      scene: this.paused ? 'Dijeda' : this.sceneLabel || (e.status !== 'idle' ? `Coding Mode: ${SHOWS[e.status].label}` : ''),
      actors: e.actors.map((a) => ({ id: a.cfg.id, name: a.cfg.name, activity: ANIM.get(a.anim.id)!.label, expr: EXPR.get(a.expr.id)!.label, mood: Math.round(a.mood), energy: Math.round(a.energy), stage: a.stage })),
    };
  }
}
