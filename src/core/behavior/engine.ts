/** Behavior Engine: menyatukan FSM, antrean prioritas, fisika, kursor, sosial, percakapan, coding, dan ngambek. Tanpa DOM. */
import { ANIM, type AnimDef } from '../animation/animations';
import { EXPR } from '../expression/expressions';
import { ConversationEngine, type Line } from '../conversation/conversation';
import { isStatus, PRESENCE_SAY, ROLE_ACTS, SHOWS, type CodingStatus, type Presence } from '../coding/status';
import { cursorPlayAllowed, gaze, PointerTracker } from '../cursor/cursor';
import { activeCompanions, type CompanionCfg, type Config, type Runtime, type SulkLevel } from '../persistence/config';
import { areaAt, stepBody, walkSpan, type Body, type Rect } from '../physics/physics';
import { Relations } from '../social/relations';
import { resolveBeat, SCENE, SCENES, type Beat, type SceneDef } from '../social/scenes';
import { BEHAVIORS, SULK, type Behavior, type Step } from './ambient';
import { canEnter, Cooldowns, mulberry, pick, PRIO, PriorityQueue, weighted, type Queued, type Rng, type State } from './fsm';
import { personality } from './personality';
import { phoneLine, type PhoneEvent, type PhoneState } from '../phone';

interface Task extends Queued { state: State; tag: string; steps: Step[]; onEnd?: (ok: boolean) => void }
export interface EngineEvents {
  sfx: (id: string, who?: CompanionCfg, x?: number, user?: boolean) => void;
  say: (who: CompanionCfg, text: string) => void;
  scene: (id: string | null, label: string) => void;
  runtime: () => void;
}
export interface Item { id: number; sprite: string; x: number; y: number; rot: number; from: Actor; to: Actor; t: number; dur: number }

const BASE_IDLE = [30, 60, 180, 300, 600];
const LEVEL: Record<SulkLevel, { mult: number; gap: number }> = { off: { mult: Infinity, gap: 1e9 }, low: { mult: 2, gap: 70 }, normal: { mult: 1, gap: 38 }, high: { mult: 0.75, gap: 24 }, dramatic: { mult: 0.5, gap: 14 } };

export class Actor {
  body: Body = { x: 0, y: 0, vx: 0, vy: 0, air: false };
  dir: 1 | -1 = 1; anim: AnimDef = ANIM.get('idle')!; animT = 0; expr = EXPR.get('neutral')!; exprT = 0;
  state: State = 'IDLE'; task: Task | null = null; stepI = -1; stepT = 0; stepMs = 0;
  queue = new PriorityQueue<Task>(); cds = new Cooldowns(); history: string[] = [];
  energy = 80; mood = 70; gaze: [number, number] = [0, 0];
  bubble: { text: string; until: number; talkUntil: number } | null = null;
  next = 0; sulkNext = 0; stage = 0; run: SceneRun | null = null; ready = true; taps: number[] = []; shake = 0; hidden = false; near = 0;
  constructor(public cfg: CompanionCfg) {}
  get p() { return personality(this.cfg.personality); }
  setAnim(id: string) { const a = ANIM.get(id); if (!a) throw new Error(`Animasi tidak dikenal: ${id}`); this.anim = a; this.animT = 0; this.history.push(id); if (this.history.length > 6) this.history.shift(); }
  setExpr(id: string) { const e = EXPR.get(id); if (!e) throw new Error(`Ekspresi tidak dikenal: ${id}`); if (e !== this.expr) { this.expr = e; this.exprT = 0; } }
  /** Aturan: animasi yang sama tidak boleh > 2x beruntun (kecuali aktivitas berulang). */
  fresh(id: string) { const h = this.history.filter((x) => x !== 'idle'); return !(h.length >= 2 && h[h.length - 1] === id && h[h.length - 2] === id); }
}
class SceneRun {
  i = -1; beats: (string | Beat)[];
  constructor(readonly def: SceneDef, readonly cast: Actor[], beats: (string | Beat)[]) { this.beats = beats; }
}

export class Engine {
  time = 0; paused = false; areas: Rect[] = [{ x: 0, y: 0, w: 800, h: 500 }];
  actors: Actor[] = []; items: Item[] = []; rel: Relations; convo: ConversationEngine; pointer = new PointerTracker();
  status: CodingStatus = 'idle'; statusUntil = 0; fullscreen = false; presence: Presence = null; private presenceNext = 0;
  scene: SceneRun | null = null; held: Actor | null = null;
  lastTouch = 0; lastScene: string[] = [];
  /** Penyedia dialog AI opsional; null/err → dialog offline. */
  ai: ((a: CompanionCfg, b: CompanionCfg, affinity: number) => Promise<Line[] | null>) | null = null;
  private nextScene = 12; private nextChat = 20; private aiBusy = false; private hold = { dx: 0, dy: 0, px: 0, py: 0, vx: 0, vy: 0, t: 0 };
  private hs: { who: Actor; until: number; hiding: boolean; near: number } | null = null; private hsNext = 4; private statusSay = 0; private itemSeq = 0;
  constructor(public cfg: Config, rt: Runtime, private ev: Partial<EngineEvents> = {}, readonly r: Rng = mulberry(Date.now() >>> 0)) {
    this.rel = new Relations(rt); this.convo = new ConversationEngine(r); this.setConfig(cfg);
  }
  get size() { return this.cfg.settings.size; }
  half() { return 15 * this.size; }
  get coding() { return this.status !== 'idle'; }
  get quiet() { return this.cfg.settings.focusMode || (this.fullscreen && this.cfg.settings.autoFocusFullscreen); }
  actor(id: string) { return this.actors.find((a) => a.cfg.id === id); }

  setConfig(c: Config) {
    this.cfg = c; if (!c.settings.detectClaude) this.presence = null;
    const act = activeCompanions(c), a0 = this.areas[0];
    for (const old of this.actors) if (!act.some((x) => x.id === old.cfg.id)) { this.abortScene(old); if (this.held === old) this.held = null; if (this.hs?.who === old) this.hs = null; }
    this.items = this.items.filter((i) => act.some((x) => x.id === i.from.cfg.id) && act.some((x) => x.id === i.to.cfg.id));
    this.actors = act.map((x, i) => {
      const e = this.actor(x.id);
      if (e) { e.cfg = x; return e; }
      const n = new Actor(x), first = this.time === 0;
      n.body.x = a0.x + (a0.w * (i + 1)) / (act.length + 1); n.body.y = first ? a0.y + a0.h : a0.y + 40; n.body.air = !first; n.next = this.time + 2 + this.r() * 4;
      this.push(n, PRIO.user, 'TALKING', 'hello', [{ a: 'wave', e: 'greeting', say: this.convo.line('hello', x.name) }]);
      return n;
    });
    if (c.settings.cursorMode !== 'hide') this.hs = null;
  }
  setAreas(a: Rect[]) {
    if (!a.length) return;
    const old = this.areas;
    this.areas = a;
    // satu area yang berubah lebar (panel dibuka, layar diputar): jaga posisi relatif agar tidak menumpuk di tepi
    if (old.length === 1 && a.length === 1 && old[0].w !== a[0].w) for (const x of this.actors) x.body.x = a[0].x + ((x.body.x - old[0].x) / old[0].w) * a[0].w;
    if (this.time === 0) this.actors.forEach((x, i) => { x.body.x = a[0].x + (a[0].w * (i + 1)) / (this.actors.length + 1); x.body.y = a[0].y + a[0].h; });
    for (const x of this.actors) { const r = areaAt(a, x.body.x, x.body.y - 1); x.body.x = Math.min(r.x + r.w - 5, Math.max(r.x + 5, x.body.x)); if (x.body.y > r.y + r.h || !x.body.air) x.body.y = r.y + r.h; }
  }

  // ───────── tugas
  private push(a: Actor, prio: number, state: State, tag: string, steps: Step[], onEnd?: Task['onEnd'], ttl = 4) {
    const t: Task = { prio, state, tag, steps, onEnd, expires: this.time + ttl };
    if ((!a.task || prio > a.task.prio || (prio === a.task.prio && prio >= PRIO.user)) && canEnter(a.state, state)) this.begin(a, t);
    else if (prio > PRIO.ambient) a.queue.push(t); else onEnd?.(false);
  }
  private begin(a: Actor, t: Task) {
    const old = a.task;
    if (a.run && t.tag !== 'scene') this.abortScene(a);
    a.task = t; a.state = t.state; a.stepI = -1; a.hidden = false; old?.onEnd?.(false);
    this.advance(a);
  }
  private advance(a: Actor) {
    const t = a.task!; a.stepI++; a.stepT = 0;
    const s = t.steps[a.stepI];
    if (!s) { a.task = null; a.state = 'IDLE'; this.rest(a); t.onEnd?.(true); if (!a.task) { const q = a.queue.pop(this.time); if (q) this.begin(a, q); } return; }
    if (typeof s.to === 'number' && Number.isNaN(s.to)) { const [lo, hi] = this.span(a), d = (120 + this.r() * 320) * (this.r() < 0.5 ? -1 : 1); s.to = Math.min(hi, Math.max(lo, a.body.x + d)); if (Math.abs(s.to - a.body.x) < 40) s.to = Math.min(hi, Math.max(lo, a.body.x - d)); }
    a.setAnim(s.a); a.setExpr(s.e ?? a.anim.expr);
    a.stepMs = s.ms ?? (a.anim.loop ? 2600 + this.r() * 2600 : a.anim.ms);
    if (s.face) a.dir = s.face() >= a.body.x ? 1 : -1;
    if (s.say) this.say(a, s.say);
    if (s.sfx) this.sfx(s.sfx, a); else if (a.expr.sfx && !a.anim.sfx.length) this.sfx(a.expr.sfx, a);
    s.on?.();
  }
  private cancel(a: Actor, tag: string) { if (a.task?.tag === tag) { const t = a.task; a.task = null; a.state = 'IDLE'; t.onEnd?.(false); this.rest(a); } }
  /** Kembali ke pose santai dengan ekspresi sesuai suasana hati. */
  private rest(a: Actor) {
    a.setAnim('idle');
    a.setExpr(a.stage >= 1 && a.stage <= 3 ? SULK[a.stage].base : a.energy < 20 ? 'sleepy' : a.run ? 'listening' : this.quiet ? 'content' : a.mood < 35 ? 'bored' : this.r() < 0.35 ? pick(this.r, a.p.exprs) : a.mood > 80 ? 'happy' : 'neutral');
    a.next = this.time + ((2 + this.r() * 5) / a.p.act) * (this.quiet || this.cfg.settings.batterySaver ? 2.5 : 1);
  }
  private span(a: Actor) { return walkSpan(this.areas, areaAt(this.areas, a.body.x, a.body.y - 1), this.half()); }
  sfx(id: string, a?: Actor, user = false) { this.ev.sfx?.(id, a?.cfg, a?.body.x, user); }
  say(a: Actor, text: string) {
    if (!text) return;
    const d = 1.1 + text.length * 0.055; a.bubble = { text, until: this.time + d + 0.9, talkUntil: this.time + d * 0.75 };
    this.ev.say?.(a.cfg, text); this.sfx('chat', a);
  }

  // ───────── loop utama
  tick(dt: number) {
    if (this.paused) return;
    dt = Math.min(dt, 0.1); this.time += dt; this.pointer.decay(this.time);
    for (const a of this.actors) this.updateActor(a, dt);
    for (const it of [...this.items]) {
      it.t += dt; const k = Math.max(0, it.t / it.dur), h = 24 * this.size;
      const x0 = it.from.body.x + it.from.dir * 12 * this.size, x1 = it.to.body.x + it.to.dir * 12 * this.size;
      it.x = x0 + (x1 - x0) * Math.min(1, k); it.y = it.from.body.y - 14 * this.size + (it.to.body.y - it.from.body.y) * k - Math.sin(Math.min(1, k) * Math.PI) * h; it.rot = k * 6.28;
      if (k >= 1) this.items.splice(this.items.indexOf(it), 1);
    }
    if (this.coding && this.time > this.statusUntil) this.setStatus('idle');
    this.updateScene(); this.updateCursor(dt);
    for (const a of this.actors) { this.updateSulk(a); if (this.coding) this.updateCoding(a); if (!a.task && !a.run && !a.body.air && this.held !== a && this.time > a.next) this.ambient(a); }
    this.director();
  }
  private updateActor(a: Actor, dt: number) {
    const S = this.cfg.settings, sp = S.animSpeed;
    if (this.held === a) this.dragStep(a, dt);
    else {
      const hit = stepBody(a.body, dt, this.areas, this.half());
      if (hit) this.landed(a, hit);
      else if (a.body.air && !a.task && a.anim.id !== 'fall') { a.setAnim('fall'); a.setExpr('falling'); }
    }
    const before = a.animT === 0 ? -1e-6 : a.animT / (a.anim.ms / 1000); a.animT += dt * sp; a.exprT += dt;
    const after = a.animT / (a.anim.ms / 1000);
    for (const [u, id] of a.anim.sfx) { const n0 = Math.floor(before - u), n1 = Math.floor(after - u); if (n1 > n0 && (a.anim.loop || n1 === 0)) this.sfx(id, a); }
    a.energy = Math.min(100, Math.max(0, a.energy + a.anim.energy * dt * 0.35)); a.mood += (65 - a.mood) * dt * 0.004;
    if (a.bubble && this.time > a.bubble.until) a.bubble = null;
    const P = this.pointer.p;
    if (P.seen && S.cursorMode !== 'off' && !a.run) { const g = gaze(P.x, P.y, a.body.x, a.body.y - 18 * this.size); a.gaze[0] += (g[0] - a.gaze[0]) * Math.min(1, dt * 10); a.gaze[1] += (g[1] - a.gaze[1]) * Math.min(1, dt * 10); } else { a.gaze[0] *= 0.9; a.gaze[1] *= 0.9; }
    const s = a.task?.steps[a.stepI];
    if (!s || this.held === a) return;
    a.stepT += dt * sp; let end = a.stepT * 1000 >= a.stepMs;
    if (a.anim.speed && !a.body.air) {
      const v = a.anim.speed * this.size * a.p.pace * sp, [lo, hi] = this.span(a);
      if (s.to !== undefined) {
        const tx = Math.min(hi, Math.max(lo, typeof s.to === 'function' ? s.to() : s.to)), d = tx - a.body.x, near = s.near ?? 3;
        if (Math.abs(d) > near) { a.dir = d > 0 ? 1 : -1; a.body.x += Math.sign(d) * Math.min(Math.abs(d), v * dt); }
        end = s.done ? s.done() || (s.ms !== undefined && end) : Math.abs(tx - a.body.x) <= near || a.stepT > 25 || (s.ms !== undefined && end);
      } else { const back = a.anim.id === 'moonwalk' ? -1 : 1; a.body.x += a.dir * back * v * dt; if (a.body.x <= lo && a.dir * back < 0) a.dir = (-a.dir) as 1 | -1; else if (a.body.x >= hi && a.dir * back > 0) a.dir = (-a.dir) as 1 | -1; }
    } else if (s.done?.()) end = true;
    if (end) this.advance(a);
    if (a.task && a.queue.size) { const q = a.queue.peek(this.time); if (q && q.prio > a.task.prio && canEnter(a.state, q.state)) { a.queue.pop(this.time); this.begin(a, q); } }
  }

  // ───────── sentuhan & seret
  private touched(a: Actor): boolean {
    const was = a.stage; this.lastTouch = this.time;
    for (const x of this.actors) { x.stage = 0; if (x !== a && x.task?.tag === 'sulk') this.cancel(x, 'sulk'); }
    a.mood = Math.min(100, a.mood + 4);
    if (was < 2) return false;
    this.push(a, PRIO.user, 'TALKING', 'return', [{ a: 'startle_jump', e: 'surprised', say: this.convo.line('back', a.cfg.name) }, { a: 'embarrassed', say: this.convo.line('shy', a.cfg.name) }, { a: 'wave', e: 'greeting' }, { a: 'hop', ms: 1300, e: 'happy', say: this.convo.line('glad', a.cfg.name) }]);
    return true;
  }
  tap(id: string) {
    const a = this.actor(id); if (!a || this.paused) return;
    this.sfx('touch', a, true);
    if (this.hs?.who === a && this.hs.hiding) return this.foundHider();
    const mode = this.cfg.settings.cursorMode;
    if (mode === 'catch' && !this.quiet && a.cds.ready('caught', this.time)) {
      a.cds.set('caught', this.time, 9); this.rel.rt.caught++; this.lastTouch = this.time; this.ev.runtime?.();
      return this.push(a, PRIO.user, 'PLAY', 'caught', [{ a: 'startle_jump', e: 'caught', say: this.convo.line('caught', a.cfg.name) }, { a: 'laugh_together', e: 'laughing' }, { a: 'puff_rest', ms: 3500, e: 'exhausted' }]);
    }
    if (this.touched(a)) return;
    a.taps = [...a.taps.filter((t) => this.time - t < 3), this.time];
    const n = a.taps.length, [anim, expr, line] = n > 8 ? ['stomp', 'annoyed', 'toomuch'] : n > 3 ? ['tickle', 'tickled', 'tickle'] : n > 1 ? ['pat', 'loved', 'pet'] : [pick(this.r, ['boop', 'boop', 'wave', 'jump']), pick(this.r, ['touched_', 'happy', 'surprised', 'cheerful']), 'touch'];
    this.push(a, PRIO.user, 'IDLE', 'touch', [{ a: anim, e: expr, say: n === 1 || n === 4 || n === 9 ? this.convo.line(line, a.cfg.name) : undefined }]);
  }
  grab(id: string, x: number, y: number) {
    const a = this.actor(id); if (!a || this.paused) return;
    if (this.held) this.drop();
    this.touched(a); this.held = a; a.queue.clear(); a.shake = 0;
    if (this.hs?.who === a) this.hs = null;
    this.hold = { dx: a.body.x - x, dy: a.body.y - y, px: x, py: y, vx: 0, vy: 0, t: this.time };
    this.begin(a, { prio: PRIO.drag, state: 'DRAGGED', tag: 'drag', expires: Infinity, steps: [{ a: 'dangle', e: 'lifted', ms: 1e9, say: this.r() < 0.5 ? this.convo.line('lift', a.cfg.name) : undefined }] });
    this.sfx('pickup', a, true);
    const w = this.actors.find((o) => o !== a && !o.task && !this.quiet);
    if (w && this.r() < 0.6) this.push(w, PRIO.cursor, 'WATCH_CURSOR', 'watch', [{ a: 'point', e: 'surprised', face: () => a.body.x, say: this.convo.line('friendlift', w.cfg.name) }]);
  }
  dragTo(x: number, y: number) { this.hold.px = x; this.hold.py = y; }
  private dragStep(a: Actor, dt: number) {
    const h = this.hold, nx = h.px + h.dx, ny = h.py + h.dy, vx = (nx - a.body.x) / Math.max(dt, 0.004), vy = (ny - a.body.y) / Math.max(dt, 0.004);
    if (Math.sign(vx) !== Math.sign(h.vx) && Math.abs(vx) > 500) a.shake++;
    h.vx = h.vx * 0.7 + vx * 0.3; h.vy = h.vy * 0.7 + vy * 0.3; a.body.x = nx; a.body.y = ny; a.body.air = true;
    if (Math.abs(vx) > 60) a.dir = vx > 0 ? 1 : -1;
    const fast = Math.hypot(h.vx, h.vy) > 700 || this.time - h.t > 3.5, want = fast ? 'wriggle' : 'dangle';
    if (a.anim.id !== want && a.animT > 0.5) { a.setAnim(want); a.setExpr(a.shake > 5 ? 'dizzy' : fast ? 'dragged' : 'lifted'); }
  }
  drop() {
    const a = this.held; if (!a) return;
    this.held = null; const c = (v: number) => Math.max(-1600, Math.min(1600, v));
    a.body.vx = c(this.hold.vx) * 0.8; a.body.vy = c(this.hold.vy) * 0.8; a.body.air = true; a.task = null; a.state = 'DROPPED'; this.lastTouch = this.time;
    this.begin(a, { prio: PRIO.drop, state: 'DROPPED', tag: 'drop', expires: Infinity, steps: [{ a: 'fall', e: 'falling', ms: 20000 }] });
    this.sfx('release', a, true);
  }
  private landed(a: Actor, hit: number) {
    if (a.task?.tag !== 'drop') { if (!a.task) { a.setAnim('land'); a.setExpr('released'); a.next = this.time + 1.2; } return; }
    const hard = hit > 1500, dizzy = a.shake > 5;
    a.task = null;
    this.begin(a, { prio: PRIO.drop, state: 'DROPPED', tag: 'land', expires: Infinity, steps: [
      { a: 'land', e: hard ? 'shocked' : 'released', say: this.r() < 0.6 || hard ? this.convo.line(hard || dizzy ? 'landhard' : 'land', a.cfg.name) : undefined },
      ...(hard || dizzy ? [{ a: 'idle', e: 'dizzy', ms: 2200, sfx: 'confused' }, { a: 'shakehead', e: 'waking' }] : [{ a: 'hop', e: 'relieved', ms: 700 }])] });
  }

  // ───────── ngambek
  /** 0 normal, 1 bosan, 2 cemberut, 3 ngambek, 4 membuang muka, 5 mandiri/tidur. */
  sulkStage(a: Actor): number {
    const S = this.cfg.settings;
    if (S.sulk === 'off' || this.quiet || this.coding || this.presence) return 0;
    const m = LEVEL[S.sulk].mult * (0.6 + 0.8 * a.cfg.patience) * Math.sqrt(a.p.patience), t = this.time - this.lastTouch;
    let s = 0; for (const lim of BASE_IDLE) if (t >= lim * m) s++;
    return s;
  }
  private updateSulk(a: Actor) {
    const s = this.sulkStage(a), S = this.cfg.settings;
    if (s < a.stage && a.task?.tag === 'sulk') this.cancel(a, 'sulk');
    if (s !== a.stage) { a.stage = s; a.sulkNext = this.time + 1 + this.r() * 6; if (!a.task && !a.run) this.rest(a); }
    if (s >= 2 && this.pointer.p.seen && this.time - this.pointer.last < 1 && Math.hypot(this.pointer.p.x - a.body.x, this.pointer.p.y - (a.body.y - 14 * this.size)) < 24 * this.size) { a.near += 1 / 60; if (a.near > 0.4 && !a.run) { a.near = 0; this.touched(a); } } else a.near = 0;
    if (s === 0 || a.run || a.task || a.body.air || this.time < a.sulkNext) return;
    if (s === 5) { a.sulkNext = this.time + 40; if (a.cds.ready('longsleep', this.time)) { a.cds.set('longsleep', this.time, 150); this.push(a, PRIO.sulk, 'SLEEPING', 'sulk', [{ a: 'yawn' }, { a: 'sleep', ms: (40 + this.r() * 60) * 1000 * a.p.sleep }, { a: 'stretch', e: 'waking' }]); } return; }
    const acts = SULK[s].acts.filter((x) => a.fresh(x.a)), last = a.history[a.history.length - 2];
    const act = s === 4 ? SULK[4].acts[last === 'sulk_back' ? 1 : 0] : pick(this.r, acts.filter((x) => x.a !== last));
    a.sulkNext = this.time + (s === 4 ? 0.3 : (LEVEL[S.sulk].gap * (0.7 + this.r() * 0.6)) / (a.p.likes.sulk ? 1.5 : 1));
    this.push(a, PRIO.sulk, s === 1 ? 'BORED' : 'ANGRY', 'sulk', [{ ...act, say: act.line ? this.convo.line(act.line, a.cfg.name) : undefined }]);
  }

  // ───────── coding mode
  setStatus(s: CodingStatus | string) {
    if (!isStatus(s)) return;
    this.statusUntil = this.time + SHOWS[s].ttl;
    if (s === this.status) return;
    this.status = s;
    if (s !== 'idle') { this.abortScene(); this.hs = null; }
    for (const a of this.actors) { this.cancel(a, 'coding'); a.stage = 0; }
    this.lastTouch = this.time;
    if (s !== 'idle' && this.actors[0] && this.time > this.statusSay) { this.statusSay = this.time + 10; const l = this.lead(); if (l && l.state !== 'DRAGGED') this.say(l, pick(this.r, SHOWS[s].say)); }
  }
  /** Claude dibuka/ditutup: sapa sekali (paling sering tiap 5 menit), lalu tidak mengejar kursor dan tidak ngambek selama Claude dipakai. */
  /** Kabar ponsel disampaikan juga saat Focus Mode: ini pengingat yang diminta pengguna. */
  phone(k: PhoneEvent, s: PhoneState) {
    const l = this.lead(); if (!l || this.paused || this.held === l) return; const [a, e, say] = phoneLine(k, s);
    this.push(l, PRIO.user, 'TALKING', 'phone', [{ a, e, say, ms: 4500 }]);
  }
  setPresence(p: Presence) {
    if (!this.cfg.settings.detectClaude) p = null;
    if (p === this.presence) return;
    const was = this.presence; this.presence = p; this.lastTouch = this.time;
    const l = this.lead(); if (!p || was || this.quiet || this.coding || !l || this.held === l || this.time < this.presenceNext) return;
    this.presenceNext = this.time + 300; this.push(l, PRIO.user, 'TALKING', 'presence', [{ a: 'wave', e: 'greeting', say: pick(this.r, PRESENCE_SAY) }]);
  }
  private lead() { return this.actors.find((a) => a.cfg.role === 'Programmer') ?? this.actors[0]; }
  private updateCoding(a: Actor) {
    if ((a.task && a.task.prio >= PRIO.coding) || a.body.air || this.held === a) return;
    const lead = this.lead()!, show = SHOWS[this.status], solo = a === lead || show.ttl < 60 || !this.cfg.settings.collab;
    const list = solo ? show.anims : ROLE_ACTS[a.cfg.role], cand = list.filter(([x]) => !a.history.slice(-3).includes(x)), [an, ex] = pick(this.r, cand.length ? cand : list);
    const steps: Step[] = [{ a: an, e: ex, ms: ANIM.get(an)!.loop ? 3500 + this.r() * 3000 : undefined, face: a === lead ? undefined : () => lead.body.x }];
    if (a !== lead && this.cfg.settings.collab && Math.abs(a.body.x - lead.body.x) > 190 * this.size) { const i = this.actors.indexOf(a); steps.unshift({ a: 'laptop_carry', to: () => lead.body.x + (i % 2 ? 1 : -1) * Math.ceil(i / 2 + 0.01) * 44 * this.size }); }
    this.push(a, PRIO.coding, show.state, 'coding', steps);
  }

  // ───────── kursor
  private updateCursor(dt: number) {
    const S = this.cfg.settings, P = this.pointer.p, R = this.r;
    const allowed = P.seen && !this.presence && cursorPlayAllowed({ focus: this.quiet, coding: this.coding, fullscreen: this.fullscreen && S.autoFocusFullscreen, mode: S.cursorMode });
    if (!allowed) { for (const a of this.actors) if (a.task?.tag === 'cursor') this.cancel(a, 'cursor'); this.hs = null; if (S.cursorMode === 'roam' && P.seen && !this.quiet && !this.coding) this.casualCursor(); return; }
    if (S.cursorMode === 'hide') return this.hideAndSeek(dt);
    for (const a of this.actors) {
      if (this.held === a || a.run || a.body.air || (a.task && a.task.prio >= PRIO.cursor) || a.stage >= 3) continue;
      const dx = P.x - a.body.x, dy = P.y - (a.body.y - 14 * this.size), dist = Math.hypot(dx, dy), i = this.actors.indexOf(a), now = this.time;
      const go = (state: State, steps: Step[]) => this.push(a, PRIO.cursor, state, 'cursor', steps);
      if (S.cursorMode === 'follow') {
        const gap = (34 + i * 36) * this.size;
        if (Math.abs(dx) > gap + 40 && a.cds.ready('follow', now)) go('FOLLOW_CURSOR', [{ a: Math.abs(dx) > 420 ? 'run' : 'walk', e: 'following', to: () => P.x - Math.sign(P.x - a.body.x) * gap, near: 12, ms: 6000 }]);
        else if (dist < gap + 60 && a.cds.ready('point', now)) { a.cds.set('point', now, 14 + R() * 14); go('WATCH_CURSOR', [{ a: 'point_cursor', face: () => P.x }]); }
      } else if (S.cursorMode === 'chase') {
        if (!a.cds.ready('chase', now) || a.energy < 12) continue;
        const end = now + 7 + R() * 5; a.cds.set('chase', now, 26 + (R() * 20) / a.p.cursor);
        const hit = () => Math.abs(P.x - a.body.x) < 16 * this.size && a.body.y - P.y < 90 * this.size;
        let won = false; if (i === 0) this.sfx('chase', a);
        go('CHASE_CURSOR', [{ a: 'startle_jump', e: 'wantplay', say: i === 0 ? this.convo.line('chase', a.cfg.name) : undefined }, { a: 'chase', to: () => P.x - i * 10 * this.size, near: 8, done: () => (won = hit()) || this.time > end },
          { a: 'pounce', face: () => P.x, on: () => { if (won) this.say(a, this.convo.line('got', a.cfg.name)); } }, { a: 'swat', face: () => P.x }, { a: 'puff_rest', ms: 4200, say: this.convo.line('tired', a.cfg.name) }]);
      } else if (dist < (S.cursorMode === 'catch' ? 62 : 48) * this.size * a.p.pace && a.cds.ready('flee', now) && a.cds.ready('caught', now)) {
        const [lo, hi] = this.span(a); let away = dx > 0 ? -1 : 1;
        if ((away < 0 && a.body.x - lo < 60) || (away > 0 && hi - a.body.x < 60)) away = -away;
        a.cds.set('flee', now, S.cursorMode === 'catch' ? 0.9 : 1.6);
        go('AVOID_CURSOR', [...(R() < 0.3 ? [{ a: 'startle_jump' }] : []), { a: 'flee', e: S.cursorMode === 'catch' ? 'teasing' : 'panic', to: a.body.x + away * (90 + R() * 90) * this.size }]);
      }
    }
  }
  /** Reaksi ringan saat Free Roam: melompat bila kursor mendekat cepat, menunjuk, atau pura-pura tak melihat. */
  private casualCursor() {
    const P = this.pointer.p;
    for (const a of this.actors) {
      if (a.task || a.run || a.body.air || a.stage || !a.cds.ready('casual', this.time)) continue;
      const d = Math.hypot(P.x - a.body.x, P.y - (a.body.y - 14 * this.size));
      if (d > 60 * this.size) continue;
      a.cds.set('casual', this.time, (18 + this.r() * 30) / a.p.cursor);
      const k = P.speed > 900 ? 'startle_jump' : pick(this.r, ['point_cursor', 'ignore_cursor', 'swat', 'wave']);
      this.push(a, PRIO.cursor, 'WATCH_CURSOR', 'casual', [{ a: k, face: () => P.x }]);
    }
  }
  private hideAndSeek(dt: number) {
    const P = this.pointer.p;
    if (!this.hs) {
      if (this.time < this.hsNext) return;
      const free = this.actors.filter((a) => !a.run && !a.body.air && (!a.task || a.task.prio < PRIO.cursor) && a !== this.held && a.stage < 3);
      if (!free.length) return;
      const who = pick(this.r, free), [lo, hi] = this.span(who); let x = lo + this.r() * (hi - lo); if (Math.abs(x - P.x) < 160) x = P.x > (lo + hi) / 2 ? lo + 20 : hi - 20;
      const hs = { who, until: this.time + 50, hiding: false, near: 0 }; this.hs = hs;
      this.push(who, PRIO.cursor, 'PLAY', 'hide', [{ a: 'whisper', e: 'mischief', say: this.convo.line('hide', who.cfg.name) }, { a: 'flee', e: 'mischief', to: x }, { a: 'hide', ms: 46000, on: () => { hs.hiding = true; who.hidden = true; } }, { a: 'found_you', e: 'laughing', say: this.convo.line('giveup', who.cfg.name) }], () => { if (this.hs === hs) { this.hs = null; this.hsNext = this.time + 10; } });
      const seeker = this.actors.find((a) => a !== who && this.free(a)); if (seeker) this.push(seeker, PRIO.cursor, 'PLAY', 'hide', [{ a: 'seek_count' }, { a: 'lookaround', e: 'curious' }]);
      return;
    }
    const a = this.hs.who;
    if (this.hs.hiding && Math.hypot(P.x - a.body.x, P.y - (a.body.y - 8 * this.size)) < 20 * this.size) { this.hs.near += dt; if (this.hs.near > 0.35) this.foundHider(); } else this.hs.near = 0;
  }
  private foundHider() {
    const a = this.hs!.who; this.hs = null; this.hsNext = this.time + 12; a.near = 0; this.lastTouch = this.time; a.stage = 0;
    this.push(a, PRIO.user, 'PLAY', 'found', [{ a: 'found_you', say: this.convo.line('found', a.cfg.name) }, { a: 'laugh_together' }]);
  }

  // ───────── spontan
  private ambient(a: Actor) {
    const q = this.quiet, S = this.cfg.settings;
    if (a.stage >= 1 && a.stage <= 4) { a.next = this.time + 3; return; }
    if (a.energy < 16) return this.push(a, PRIO.ambient, 'SLEEPING', 'ambient', [{ a: 'yawn' }, { a: 'sleep', ms: (18 + this.r() * 22) * 1000 * a.p.sleep }, { a: 'stretch', e: 'waking' }]);
    const w = (b: Behavior) => (q && !b.calm) || !a.cds.ready(b.id, this.time) || !a.fresh(b.steps(this.r)[0].a) ? 0 : b.w * (a.p.likes[b.tag] ?? 1) * (b.tag === 'rest' ? a.p.sleep * (a.energy < 45 ? 2 : 1) : 1) * (S.reducedMotion && b.tag === 'move' ? 0.2 : 1);
    const b = weighted(this.r, BEHAVIORS, w);
    if (!b) { a.next = this.time + 4; return; }
    a.cds.set(b.id, this.time, b.cd); this.push(a, PRIO.ambient, b.state, 'ambient', b.steps(this.r));
  }

  // ───────── adegan & obrolan
  private free(a: Actor) { return !a.run && !a.body.air && this.held !== a && (!a.task || a.task.prio < PRIO.cursor) && a.stage < 3 && a.state !== 'SLEEPING'; }
  private director() {
    const S = this.cfg.settings;
    if (this.scene || this.actors.length < 2 || this.quiet || this.coding || this.held) return;
    if (S.chat.enabled && this.time > this.nextChat) { this.nextChat = this.time + S.chat.every * (0.7 + this.r() * 0.6); if (this.startChat()) return; this.nextChat = this.time + 5; }
    if (this.time > this.nextScene) { const soc = this.actors.reduce((s, a) => s + a.p.social, 0) / this.actors.length; this.nextScene = this.time + ((28 + this.r() * 32) / soc) * (S.batterySaver ? 2 : 1); this.startScene(); }
  }
  private group(): Actor[] {
    const f = this.actors.filter((a) => this.free(a)); if (f.length < 2) return [];
    const a = pick(this.r, f), [lo, hi] = this.span(a); return [a, ...f.filter((x) => x !== a && x.body.x >= lo - 5 && x.body.x <= hi + 5 && Math.abs(x.body.y - a.body.y) < 200).sort(() => this.r() - 0.5)];
  }
  /** Mulai adegan (acak berbobot atau berdasarkan id). false bila pemain tidak cukup/tidak bebas. */
  startScene(id?: string): boolean {
    const S = this.cfg.settings, g = this.group();
    if (this.scene) { if (!id) return false; this.abortScene(); return this.startScene(id); }
    if (g.length < 2) return false;
    const aff = this.rel.affinity(g[0].cfg.id, g[1].cfg.id);
    const def = id ? SCENE.get(id) : weighted(this.r, SCENES, (s) => (s.kind === 'collab' ? !S.collab : !S.social) || g.length < s.min || this.lastScene.includes(s.id) || (s.gain >= 6 && aff < 35) ? 0
      : s.w * this.rel.preference(g[0].cfg.id, g[1].cfg.id, s.id) * (s.kind === 'collab' ? (g[0].p.likes.coding ?? 1) * 0.7 : (g[0].p.likes.play ?? 1)) * (s.id === 'sleep' ? 40 / (10 + g[0].energy) : 1));
    if (!def || g.length < def.min) return false;
    let cast = g.slice(0, Math.max(def.min, Math.min(def.max, g.length)));
    if (def.cast) { const left = [...g], out: Actor[] = []; for (const roles of def.cast.slice(0, Math.min(def.max, g.length))) { const k = left.findIndex((a) => roles.includes(a.cfg.role)); out.push(...left.splice(k < 0 ? 0 : k, 1)); } cast = out; }
    if (cast.length < def.min) return false;
    this.launch(def, cast, def.build(this.r, cast.length)); return true;
  }
  startChat(topic?: string): boolean {
    const g = this.group(); if (g.length < 2) return false;
    const [a, b] = g, aff = this.rel.affinity(a.cfg.id, b.cfg.id);
    const offline = () => { if (this.scene || !this.actors.includes(a) || !this.actors.includes(b) || !this.free(a) || !this.free(b)) return; const d = this.convo.next({ a: { name: a.cfg.name, p: a.p }, b: { name: b.cfg.name, p: b.p }, affinity: aff, hot: this.lastScene.some((s) => SCENE.get(s)?.kind === 'collab') ? ['coding', 'bug'] : [] }, topic); if (d) this.launchLines(a, b, d.lines); };
    if (this.ai && !topic && !this.aiBusy) {
      this.aiBusy = true;
      this.ai(a.cfg, b.cfg, aff).catch(() => null).then((l) => { this.aiBusy = false; if (l?.length && !this.scene && this.actors.includes(a) && this.actors.includes(b) && this.free(a) && this.free(b)) this.launchLines(a, b, l); else offline(); });
    } else offline();
    return true;
  }
  private launchLines(a: Actor, b: Actor, lines: Line[]) {
    const beats = lines.map((l): Beat => ({ acts: [`${'AB'[l.who]}:chat*${Math.round(1300 + l.text.length * 62)}@${l.expr}>`, `${'BA'[l.who]}:listen*${Math.round(1300 + l.text.length * 62)}`], }));
    this.launch({ id: 'chat', label: 'Mengobrol', kind: 'social', min: 2, max: 2, w: 0, gain: 2, build: () => [] }, [a, b], beats, lines.map((l) => l.text));
  }
  private lines: string[] | null = null;
  private launch(def: SceneDef, cast: Actor[], beats: (string | Beat)[], lines: string[] | null = null) {
    const run = new SceneRun(def, cast, beats); this.scene = run; this.lines = lines;
    if (def.id !== 'chat') { this.lastScene.push(def.id); if (this.lastScene.length > 4) this.lastScene.shift(); }
    for (const a of cast) { if (a.task) this.cancel(a, a.task.tag); a.run = run; a.ready = false; }
    // berkumpul: posisi berjajar di sekitar titik tengah, saling berhadapan
    const n = cast.length, [lo, hi] = this.span(cast[0]), gap = Math.min(46 * this.size, (hi - lo) / Math.max(1, n - 1)), w = gap * (n - 1);
    const mid = Math.min(hi - w / 2, Math.max(lo + w / 2, cast.reduce((s, a) => s + a.body.x, 0) / n));
    const order = [...cast].sort((p, q) => p.body.x - q.body.x);
    order.forEach((a, i) => this.play(a, [{ a: Math.abs(mid - w / 2 + i * gap - a.body.x) > 260 ? 'run' : 'walk', e: 'seefriend', to: mid - w / 2 + i * gap }]));
    this.ev.scene?.(def.id, def.label);
  }
  private play(a: Actor, steps: Step[]) { a.ready = false; this.begin(a, { prio: PRIO.scene, state: a.run?.def.id === 'chat' ? 'TALKING' : 'SOCIALIZING', tag: 'scene', steps, expires: Infinity, onEnd: (ok) => { if (ok) a.ready = true; } }); }
  private updateScene() {
    const run = this.scene; if (!run || !run.cast.every((a) => a.ready)) return;
    const i = ++run.i, c = run.cast;
    if (i >= run.beats.length) {
      for (const a of c) { a.run = null; a.mood = Math.min(100, a.mood + 6); a.energy = Math.max(0, a.energy + (run.def.energy ?? 0) * 0.3); this.rest(a); }
      for (let p = 0; p < c.length; p++) for (let q = p + 1; q < c.length; q++) this.rel.bump(c[p].cfg.id, c[q].cfg.id, run.def.id, run.def.gain);
      this.scene = null; this.ev.scene?.(null, ''); this.ev.runtime?.(); return;
    }
    const raw = run.beats[i], beat: Beat = typeof raw === 'string' ? { acts: [raw] } : raw;
    const face = (a: Actor) => () => { const o = a === c[0] ? c[1] : c[0]; return o.body.x === a.body.x ? a.body.x + 1 : o.body.x; };
    if (beat.move) { const [lo, hi] = this.span(c[0]); let d = beat.move * 40 * this.size; const xs = c.map((a) => a.body.x), mn = Math.min(...xs), mx = Math.max(...xs); if (mn + d < lo || mx + d > hi) d = -d; d = Math.max(lo - mn, Math.min(hi - mx, d)); c.forEach((a) => this.play(a, [{ a: beat.gait ?? 'walk', to: a.body.x + d }])); return; }
    if (beat.run === 'chase') {
      const [lo, hi] = this.span(c[0]), far = (from: number) => (from - lo > hi - from ? lo + (hi - lo) * 0.12 : lo + (hi - lo) * 0.88), t1 = far(c[0].body.x), t2 = far(t1);
      this.play(c[0], [{ a: 'flee', e: 'playing', to: t1 }, { a: 'startle_jump', e: 'teasing' }, { a: 'flee', e: 'laughing', to: t2 }]);
      this.play(c[1], [{ a: 'chase', e: 'wantplay', to: t1 + Math.sign(c[1].body.x - t1) * 60 * this.size }, { a: 'chase', e: 'playing', to: t2 + Math.sign(t1 - t2) * 34 * this.size }]); return;
    }
    if (beat.run === 'rps') {
      const h = ['rps_rock', 'rps_paper', 'rps_scissors'], x = Math.floor(this.r() * 3), y = Math.floor(this.r() * 3), win = (x - y + 3) % 3, names = c.map((a) => a.cfg.name);
      const next: Beat[] = win === 0 ? (run.beats.length < 9 ? [{ acts: ['A:shrug>Seri! Ulangi!', 'B:laugh_together'] }, { acts: [], run: 'rps' }] : [{ acts: ['A:highfive>Seri terus. Damai!', 'B:highfive'] }]) : [{ acts: [`${win === 1 ? 'A' : 'B'}:cheer@triumphant>${pick(this.r, ['Menang!', 'Yes!'])}`, `${win === 1 ? 'B' : 'A'}:stomp@grumpy>${pick(this.r, ['Curang, ' + names[win === 1 ? 0 : 1] + '!', 'Lagi! Lagi!'])}`] }, { acts: ['A:highfive', 'B:highfive'] }];
      run.beats.splice(i + 1, 0, ...next);
      this.play(c[0], [{ a: 'rps_shake', face: face(c[0]) }, { a: h[x], face: face(c[0]) }]); this.play(c[1], [{ a: 'rps_shake', face: face(c[1]) }, { a: h[y], face: face(c[1]) }]); return;
    }
    if (beat.item) { const [sp, f, t] = beat.item; if (c[f] && c[t]) this.items.push({ id: ++this.itemSeq, sprite: sp, x: c[f].body.x, y: -1e4, rot: 0, from: c[f], to: c[t], t: -0.38, dur: 0.45 }); }
    for (const act of resolveBeat(beat, this.r, c.length)) {
      const a = c[act.who]; a.ready = false;
      this.play(a, [{ a: act.anim, e: act.expr, ms: act.ms ?? (ANIM.get(act.anim)!.loop ? 2400 : undefined), say: this.lines && act.say !== undefined ? this.lines[i] : act.say, face: face(a) }]);
    }
  }
  abortScene(by?: Actor) {
    const run = this.scene; if (!run || (by && !run.cast.includes(by))) return;
    this.scene = null; this.items.length = 0;
    for (const a of run.cast) { a.run = null; if (a !== by && a.task?.tag === 'scene') { a.task = null; a.state = 'IDLE'; this.rest(a); if (by) this.push(a, PRIO.ambient, 'IDLE', 'ambient', [{ a: 'lookaround', e: 'surprised' }]); } }
    this.ev.scene?.(null, '');
  }
  /** Dipanggil dari panel: mainkan animasi pada karakter. */
  perform(id: string, anim: string, expr?: string, ms?: number) { const a = this.actor(id) ?? this.actors[0]; if (a && ANIM.has(anim) && this.held !== a) { this.lastTouch = this.time; this.push(a, PRIO.user, 'IDLE', 'perform', [{ a: anim, e: expr && EXPR.has(expr) ? expr : undefined, ms: ms ?? (ANIM.get(anim)!.loop ? 4000 : undefined) }]); } }
}
