import { describe, expect, it } from 'vitest';
import { ConversationEngine, exprOf, parseDialogue } from '../src/core/conversation/conversation';
import { LINES, SLOTS, TOPICS } from '../src/core/conversation/dialogues';
import { mulberry } from '../src/core/behavior/fsm';
import { personality } from '../src/core/behavior/personality';
import { RATE, SFX, SFX_IDS, synth, toWav } from '../src/core/audio/sfx';
import { SfxGate } from '../src/core/audio/gate';
import { defaultConfig, sanitize, sanitizeRuntime } from '../src/core/persistence/config';
import { Relations } from '../src/core/social/relations';

describe('percakapan', () => {
  it('semua naskah valid: slot & ekspresi dikenal', () => {
    let n = 0;
    for (const l of Object.values(TOPICS)) for (const d of l) { n++; for (const m of d.matchAll(/@(\w+):/g)) expect(exprOf(m[1]) !== 'chatting' || m[1] === 'chatting', `${m[1]} di "${d}"`).toBe(true); for (const s of d.matchAll(/\{(\w+)\}/g)) expect(['a', 'b', ...Object.keys(SLOTS)]).toContain(s[1]); expect(parseDialogue(d).lines.length).toBeGreaterThan(1); }
    expect(n).toBeGreaterThanOrEqual(100); expect(Object.keys(TOPICS).length).toBe(11);
  });
  it('tidak mengulang dialog dalam 40 percakapan & semua slot terisi', () => {
    const c = new ConversationEngine(mulberry(3)), ctx = { a: { name: 'Clawd', p: personality('programmer') }, b: { name: 'Byte', p: personality('social') }, affinity: 90 }, seen: string[] = [];
    for (let i = 0; i < 40; i++) { const d = c.next(ctx)!, k = d.lines.map((l) => l.text).join('|'); expect(seen).not.toContain(k); expect(k).not.toMatch(/[{}]/); seen.push(k); }
  });
  it('dialog akrab tidak muncul untuk kenalan baru', () => { const c = new ConversationEngine(mulberry(5)), p = personality('calm'); for (let i = 0; i < 60; i++) expect(c.next({ a: { name: 'A', p }, b: { name: 'B', p }, affinity: 0 }, 'persahabatan')!.lines[0].text).not.toMatch(/teman terbaik/); });
  it('kepribadian memengaruhi topik', () => { const f = (id: 'gamer' | 'lazy') => { const c = new ConversationEngine(mulberry(8)), p = personality(id); let g = 0; for (let i = 0; i < 200; i++) if (c.next({ a: { name: 'A', p }, b: { name: 'B', p }, affinity: 50 })!.topic === 'game') g++; return g; }; expect(f('gamer')).toBeGreaterThan(f('lazy') * 2); });
  it('ucapan tunggal tidak berulang beruntun', () => { const c = new ConversationEngine(mulberry(1)); for (const k of Object.keys(LINES)) { let p = ''; for (let i = 0; i < 20; i++) { const t = c.line(k, 'X'); expect(t).not.toBe(p); p = t; } } });
});
describe('audio', () => {
  it('semua SFX tersintesis: bersuara, tidak clipping, pendek, dan unik', () => {
    const h = new Set<string>();
    for (const id of SFX_IDS) { const p = synth(id); let pk = 0; for (const v of p) { expect(Number.isFinite(v)).toBe(true); pk = Math.max(pk, Math.abs(v)); } expect(pk, id).toBeGreaterThan(0.01); expect(pk, id).toBeLessThanOrEqual(0.81); expect(p.length / RATE, id).toBeLessThan(2); expect(Math.abs(p[p.length - 1])).toBeLessThan(0.02); h.add(p.slice(0, 4000).join().slice(0, 9000)); }
    expect(h.size).toBe(SFX_IDS.length); expect(synth('greet', 1.5)).not.toEqual(synth('greet', 1)); expect(toWav(synth('pop')).length).toBe(44 + synth('pop').length * 2);
  });
  it('gerbang: mute, cooldown, batas per menit, mode tenang, kategori', () => {
    const s = defaultConfig().settings.sound, g = new SfxGate(); expect(g.volume('jump', s, 0)).toBeGreaterThan(0); expect(g.volume('jump', s, 0.05)).toBe(0); expect(g.volume('jump', s, 1)).toBeGreaterThan(0);
    expect(g.volume('land', { ...s, mute: true }, 5)).toBe(0); expect(new SfxGate().volume('step', { ...s, quiet: true }, 5)).toBe(0); expect(new SfxGate().volume('compile_ok', { ...s, quiet: true }, 5)).toBeGreaterThan(0); expect(new SfxGate().volume('compile_ok', { ...s, coding: 0 }, 5)).toBe(0);
    const g2 = new SfxGate(); let n = 0; for (let i = 0; i < 600; i++) if (g2.volume(SFX_IDS[i % SFX_IDS.length], { ...s, maxPerMin: 20 }, i * 0.1) > 0) n++; expect(n).toBeLessThanOrEqual(21); expect(SFX.key.cd).toBeGreaterThan(50);
  });
});
describe('persistensi', () => {
  it('data rusak/berbahaya dinormalkan', () => {
    for (const x of [null, 1, 'x', [], { companions: 'x' }, { companions: [null, {}, { id: '../../x', name: '<img onerror=1>', look: { color: 'red', body: 'zzz' }, voice: { pitch: 1e9 } }], settings: { size: NaN, fps: 1000, sound: { master: -5 }, ai: { model: 'x y;' } } }]) {
      const c = sanitize(x); expect(sanitize(JSON.parse(JSON.stringify(c)))).toEqual(c); for (const k of c.companions) { expect(k.id).toMatch(/^[\w-]+$/); expect(k.name).not.toMatch(/[<>]/); expect(k.look.color).toMatch(/^#[0-9a-f]{6}$/i); expect(k.voice.pitch).toBeLessThanOrEqual(2); } expect([60, 30, 15]).toContain(c.settings.fps); expect(c.settings.sound.master).toBeGreaterThanOrEqual(0);
    }
    expect(sanitizeRuntime({ relations: { 'a|b': { a: 999 }, '__proto__': 1, evil: {} } }).relations).toEqual({ 'a|b': { a: 100, n: 0, likes: {} } });
  });
  it('enam karakter bawaan', () => expect(defaultConfig().companions.map((c) => c.name)).toEqual(['Clawd', 'Byte', 'Pixel', 'Buggy', 'Nova', 'Terminal']));
});
describe('relasi', () => { it('naik makin lambat, preferensi terbentuk, bisa dilupakan', () => { const r = new Relations({ v: 1, relations: {}, caught: 0 }); for (let i = 0; i < 500; i++) r.bump('b', 'a', 'ball', 3); expect(r.affinity('a', 'b')).toBeLessThanOrEqual(100); expect(r.affinity('a', 'b')).toBeGreaterThan(95); expect(r.favorite('a', 'b')).toBe('ball'); expect(r.preference('a', 'b', 'ball')).toBe(2); r.forget('a'); expect(r.affinity('a', 'b')).toBe(20); }); });
