import { parsePhone, PHONE_EVENTS, phoneLine } from '../src/core/phone';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ANIM, ANIMATIONS } from '../src/core/animation/animations';
import { BEHAVIORS, SULK } from '../src/core/behavior/ambient';
import { Engine, type EngineEvents } from '../src/core/behavior/engine';
import { canEnter, Cooldowns, mulberry, PriorityQueue, type State } from '../src/core/behavior/fsm';
import { PERSONALITIES } from '../src/core/behavior/personality';
import { CODING_STATUSES, hookConfig, isStatus, ROLE_ACTS, SHOWS } from '../src/core/coding/status';
import { EXPR } from '../src/core/expression/expressions';
import { defaultConfig, defaultRuntime, type Config } from '../src/core/persistence/config';
import { areaAt, stepBody, walkSpan } from '../src/core/physics/physics';
import { SCENES, resolveBeat, type Beat } from '../src/core/social/scenes';

const make = (n = 2, tweak: (c: Config) => void = () => {}, ev: Partial<EngineEvents> = {}, seed = 7) => {
  const c = defaultConfig(); c.companions.forEach((x, i) => (x.active = i < n)); c.settings.maxActive = 6; tweak(c);
  const e = new Engine(c, defaultRuntime(), ev, mulberry(seed)); e.setAreas([{ x: 0, y: 0, w: 1600, h: 800 }]); return e;
};
const run = (e: Engine, sec: number, f?: () => void, dt = 1 / 30) => { for (let t = 0; t < sec; t += dt) { e.tick(dt); f?.(); } };
const quietSocial = (c: Config) => { c.settings.chat.enabled = false; c.settings.social = false; c.settings.collab = false; };

describe('fisika', () => {
  it('jatuh lalu mendarat di lantai monitor yang benar, tak bergantung frame rate', () => {
    const areas = [{ x: 0, y: 0, w: 1000, h: 700 }, { x: 1000, y: 200, w: 800, h: 900 }];
    for (const dt of [1 / 60, 1 / 15]) { const b = { x: 1400, y: 300, vx: 0, vy: 0, air: true }; let hit = 0; for (let i = 0; i < 200 && !hit; i++) hit = stepBody(b, dt, areas, 30); expect(b.y).toBe(1100); expect(hit).toBeGreaterThan(1500); }
    expect(walkSpan(areas, areas[0], 30)).toEqual([30, 1770]); expect(walkSpan([areas[0], { x: 0, y: 700, w: 1000, h: 500 }], areas[0], 30)).toEqual([30, 970]);
    expect(areaAt(areas, -500, 100)).toBe(areas[0]);
  });
  it('koordinat monitor negatif didukung', () => { const b = { x: -900, y: 0, vx: -2000, vy: 0, air: true }; for (let i = 0; i < 300; i++) stepBody(b, 1 / 60, [{ x: -1920, y: -100, w: 1920, h: 1080 }], 30); expect(b.y).toBe(980); expect(b.x).toBeGreaterThanOrEqual(-1890); });
});
describe('FSM & antrean', () => {
  it('prioritas, kedaluwarsa, transisi terlarang, cooldown', () => {
    const q = new PriorityQueue<{ prio: number; expires: number; n: string }>(); q.push({ prio: 10, expires: 9, n: 'a' }); q.push({ prio: 50, expires: 1, n: 'b' }); q.push({ prio: 30, expires: 9, n: 'c' });
    expect(q.pop(2)!.n).toBe('c'); expect(q.pop(2)!.n).toBe('a'); expect(q.pop(2)).toBeUndefined();
    expect(canEnter('DRAGGED', 'WALK')).toBe(false); expect(canEnter('DRAGGED', 'DROPPED')).toBe(true);
    const c = new Cooldowns(); c.set('x', 0, 5); expect(c.ready('x', 4)).toBe(false); expect(c.ready('x', 5)).toBe(true);
  });
});
describe('data konsisten', () => {
  it('semua animasi & ekspresi yang dirujuk ada', () => {
    const r = mulberry(1), chk = (a: string, e?: string) => { expect(ANIM.has(a), a).toBe(true); if (e) expect(EXPR.has(e), `${a}@${e}`).toBe(true); };
    for (let k = 0; k < 40; k++) for (const b of BEHAVIORS) for (const s of b.steps(r)) chk(s.a, s.e);
    for (const x of Object.values(SULK)) { expect(EXPR.has(x.base)).toBe(true); x.acts.forEach((s) => chk(s.a, s.e)); }
    for (const x of Object.values(SHOWS)) x.anims.forEach(([a, e]) => chk(a, e)); for (const x of Object.values(ROLE_ACTS)) x.forEach(([a, e]) => chk(a, e));
    for (const p of Object.values(PERSONALITIES)) p.exprs.forEach((e) => expect(EXPR.has(e), e).toBe(true));
    for (let k = 0; k < 30; k++) for (const s of SCENES) for (let n = s.min; n <= s.max; n++) for (const b of s.build(r, n)) for (const a of resolveBeat(typeof b === 'string' ? { acts: [b] } : (b as Beat), r, n)) chk(a.anim, a.expr);
    expect(Object.keys(PERSONALITIES).length).toBe(15);
  });
  it('setiap animasi benar-benar dipakai oleh suatu perilaku', () => {
    const src = ['behavior/ambient.ts', 'behavior/engine.ts', 'social/scenes.ts', 'coding/status.ts'].map((f) => readFileSync(`src/core/${f}`, 'utf8')).join('\n');
    const unused = ANIMATIONS.filter((a) => !new RegExp(`(?<![\\w])${a.id}(?![\\w])`).test(src)).map((a) => a.id); expect(unused).toEqual([]);
  });
});
describe('adegan', () => {
  it.each(SCENES.map((s) => [s.id, s] as const))('%s selesai sampai akhir & menaikkan keakraban', (id, s) => {
    const e = make(Math.max(2, s.min, Math.min(4, s.max)), quietSocial); run(e, 3);
    let tries = 0; while (!e.startScene(id) && tries++ < 200) run(e, 1);
    expect(e.scene?.def.id).toBe(id); let t = 0; while (e.scene && t < 150) { run(e, 1); t++; }
    expect(e.scene, `macet setelah ${t}s`).toBeNull(); expect(Object.values(e.rel.rt.relations).some((r) => r.likes[id] === 1)).toBe(true);
  });
  it('menyeret salah satu pemain membatalkan adegan dengan rapi', () => {
    const e = make(3, quietSocial); run(e, 3); while (!e.startScene('dance')) run(e, 1); run(e, 4); const a = e.scene!.cast[0];
    e.grab(a.cfg.id, a.body.x, a.body.y - 20); expect(e.scene).toBeNull(); expect(e.actors.every((x) => x.run === null)).toBe(true); run(e, 1); expect(a.state).toBe('DRAGGED'); e.drop(); run(e, 8); expect(a.body.air).toBe(false); expect(a.state).not.toBe('DROPPED');
  });
});
describe('sentuh & seret', () => {
  it('angkat → kaget, kaki bergerak; lepas → jatuh → mendarat', () => {
    const e = make(1, quietSocial), sfx: string[] = []; (e as any).ev.sfx = (s: string) => sfx.push(s); run(e, 4); const a = e.actors[0];
    e.grab('clawd', a.body.x, a.body.y - 20); expect(a.anim.id).toBe('dangle'); expect(a.expr.id).toBe('lifted'); e.dragTo(700, 200); run(e, 1); expect(Math.abs(a.body.x - 700)).toBeLessThan(1); expect(a.body.y).toBeCloseTo(220, 0);
    e.drop(); run(e, 0.2); expect(a.anim.id).toBe('fall'); const seen = new Set<string>(); run(e, 2, () => seen.add(a.anim.id)); expect(seen).toContain('land'); expect(a.body.y).toBe(800); expect(sfx).toEqual(expect.arrayContaining(['pickup', 'release', 'land']));
  });
  it('digoyang keras → pusing', () => { const e = make(1, quietSocial); run(e, 4); const a = e.actors[0]; e.grab('clawd', a.body.x, a.body.y); let k = 0; run(e, 2, () => e.dragTo(800 + (k++ % 2 ? 150 : -150), 400)); e.drop(); const seen = new Set<string>(); run(e, 3, () => seen.add(a.expr.id)); expect(seen).toContain('dizzy'); });
  it('ketuk berulang → digelitik lalu minta jeda', () => { const e = make(1, quietSocial); run(e, 4); const s = new Set<string>(); for (let i = 0; i < 10; i++) { e.tap('clawd'); s.add(e.actors[0].anim.id); run(e, 0.15); } expect(s).toContain('tickle'); expect(s).toContain('stomp'); });
});
describe('idle/ngambek', () => {
  it('mengikuti lini masa 30s/1m/3m/5m/10m pada kesabaran netral', () => {
    const e = make(1, (c) => { quietSocial(c); c.companions[0].personality = 'gamer'; c.companions[0].patience = 0.5; }); PERSONALITIES.gamer.patience = 1;
    const st: number[] = []; for (const t of [20, 45, 120, 240, 450, 700]) { e.time = t; e.lastTouch = 0; st.push(e.sulkStage(e.actors[0])); } expect(st).toEqual([0, 1, 2, 3, 4, 5]);
  });
  it('membelakangi layar, lalu kaget→malu→menyapa→senang saat pengguna kembali', () => {
    const e = make(1, quietSocial); e.lastTouch = -1e9; const a = e.actors[0]; e.lastTouch = 0; const anims = new Set<string>(), signs = new Set<string>();
    run(e, 420, () => { anims.add(a.anim.id); if (a.anim.cat === 'ngambek') signs.add(a.anim.id); }); expect(anims).toContain('sulk_back'); expect(signs.size).toBeGreaterThan(4);
    e.tap('clawd'); const seq: string[] = []; run(e, 7, () => { if (seq[seq.length - 1] !== a.expr.id) seq.push(a.expr.id); }); expect(seq.slice(0, 4)).toEqual(['surprised', 'shy', 'greeting', 'happy']); expect(a.stage).toBe(0);
  });
  it('mati saat Off, Focus Mode, dan Coding Mode', () => { const e = make(1); e.time = 900; e.lastTouch = 0; const a = e.actors[0]; expect(e.sulkStage(a)).toBe(5); e.cfg.settings.focusMode = true; expect(e.sulkStage(a)).toBe(0); e.cfg.settings.focusMode = false; e.setStatus('coding'); e.lastTouch = 0; expect(e.sulkStage(a)).toBe(0); e.setStatus('idle'); e.cfg.settings.sulk = 'off'; e.lastTouch = 0; expect(e.sulkStage(a)).toBe(0); });
});
describe('kursor', () => {
  const mode = (m: Config['settings']['cursorMode'], n = 1) => { const e = make(n, (c) => { quietSocial(c); c.settings.cursorMode = m; }); run(e, 4); return e; };
  it('chase: mengejar, menerkam, lalu istirahat', () => { const e = mode('chase'), a = e.actors[0], st = new Set<State>(), an = new Set<string>(); let t = 0; run(e, 20, () => { t += 1 / 30; e.pointer.move(1300 + 100 * Math.sin(t), 780, e.time); st.add(a.state); an.add(a.anim.id); }); expect(st).toContain('CHASE_CURSOR'); expect(an).toContain('pounce'); expect(an).toContain('puff_rest'); expect(a.body.x).toBeGreaterThan(1000); });
  it('avoid & catch: kabur; ketuk = tertangkap', () => { const e = mode('catch'), a = e.actors[0], x = a.body.x; run(e, 2, () => e.pointer.move(x + 30, 780, e.time)); expect(Math.abs(a.body.x - x)).toBeGreaterThan(80); e.tap('clawd'); expect(e.rel.rt.caught).toBe(1); expect(a.expr.id).toBe('caught'); });
  it('hide and seek: bersembunyi lalu ditemukan', () => { const e = mode('hide'), a = e.actors[0]; let t = 0; while (!a.hidden && t++ < 60) run(e, 1, () => e.pointer.move(20, 20, e.time)); expect(a.anim.id).toBe('hide'); run(e, 1, () => e.pointer.move(a.body.x, a.body.y - 15, e.time)); expect(['found_you', 'laugh_together']).toContain(a.anim.id); });
  it.each(['focus', 'coding', 'fullscreen'])('pengejaran berhenti saat %s', (w) => { const e = mode('chase'), a = e.actors[0]; run(e, 2, () => e.pointer.move(1500, 780, e.time)); expect(a.state).toBe('CHASE_CURSOR'); if (w === 'focus') e.cfg.settings.focusMode = true; else if (w === 'coding') e.setStatus('coding'); else e.fullscreen = true; run(e, 20, () => { e.pointer.move(1500 * Math.random(), 780, e.time); expect(a.state).not.toBe('CHASE_CURSOR'); }); });
});
describe('coding mode', () => {
  it.each(CODING_STATUSES.filter((s) => s !== 'idle'))('status %s ditampilkan semua karakter', (s) => { const e = make(3, quietSocial); run(e, 4); e.setStatus(s); run(e, 1); expect(e.actors.every((a) => a.task?.tag === 'coding')).toBe(true); });
  it('kembali idle setelah finished; status tak dikenal ditolak', () => { const e = make(1); e.setStatus('finished'); run(e, 10); expect(e.status).toBe('idle'); e.setStatus('rm -rf'); expect(e.status).toBe('idle'); expect(isStatus('x')).toBe(false); });
  it('konfigurasi hook hanya memanggil exe dengan nama status', () => { const all = Object.values(hookConfig('C:\\A B\\clawd.exe').hooks).flat().flatMap((h) => h.hooks); for (const h of all) { expect(h.command).toBe('C:\\A B\\clawd.exe'); expect(h.args[0]).toBe('--hook'); expect(isStatus(h.args[1])).toBe(true); expect(h.async).toBe(true); } });
});

describe('mengenali Claude', () => {
  it('mati secara bawaan; bila nyala menyapa sekali, lalu tenang', () => {
    const said: string[] = [], ev = { say: (_: unknown, t: string) => { said.push(t); } }, off = make(1, quietSocial, ev); run(off, 5); off.setPresence('web'); expect(off.presence).toBe(null);
    const e = make(1, (c) => { quietSocial(c); c.settings.detectClaude = true; c.settings.cursorMode = 'chase'; }, ev); run(e, 5); said.length = 0;
    e.setPresence('desktop'); expect(e.actors[0].task?.tag).toBe('presence'); expect(said).toHaveLength(1);
    let cursor = false; run(e, 400, () => { e.pointer.move(800 + Math.sin(e.time) * 300, 600, e.time); cursor ||= e.actors[0].task?.tag === 'cursor'; }); expect(cursor).toBe(false); expect(e.actors[0].stage).toBe(0);
    said.length = 0; e.setPresence(null); e.setPresence('web'); expect(said).toHaveLength(1); e.setPresence(null); e.setPresence('web'); expect(said).toHaveLength(1);
    const c = structuredClone(e.cfg); c.settings.detectClaude = false; e.setConfig(c); expect(e.presence).toBe(null);
  });
});

describe('kabar ponsel', () => {
  it('data rusak aman, kejadian tak dikenal dibuang', () => { for (const q of [null, '', '[', 'null', '{"pct":"x","wa":-4,"events":["rm"]}']) expect(parsePhone(q)).toMatchObject({ pct: null, wa: 0, events: [] }); expect(parsePhone('{"pct":18,"events":["wa","low"]}').events).toEqual(['low', 'wa']); });
  it('mengingatkan mengecas juga saat Focus Mode', () => {
    const said: string[] = [], e = make(2, (c) => { quietSocial(c); c.settings.focusMode = true; }, { say: (_: unknown, t: string) => { said.push(t); } }); run(e, 5); said.length = 0;
    e.phone('low', parsePhone('{"pct":18}')); run(e, 1); expect(said).toEqual(['Baterai tinggal 18%. Cas HP dulu, yuk!']);
  });
  it('semua kabar memakai animasi dan ekspresi yang ada', () => { const s = parsePhone('{"pct":8,"wa":3}'); for (const k of PHONE_EVENTS) for (const q of [s, { ...s, pct: 50, name: 'Ibu' }]) { const [a, x] = phoneLine(k, q); expect(ANIM.has(a)).toBe(true); expect(EXPR.has(x)).toBe(true); } });
});
