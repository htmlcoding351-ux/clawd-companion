import { describe, expect, it } from 'vitest';
import { ANIM, ANIMATIONS } from '../src/core/animation/animations';
import { curve } from '../src/core/animation/tracks';
import { PixBuf } from '../src/core/character/pixels';
import { ACCESSORIES, BODY_SHAPES, CANVAS_H, CANVAS_W, renderCompanion, type Appearance } from '../src/core/character/renderer';
import { sprite, SPRITE_IDS } from '../src/core/character/sprites';
import { EXPR, EXPRESSIONS } from '../src/core/expression/expressions';
import { EYE_IDS, EYE_STYLES, MOUTH_IDS } from '../src/core/expression/face';
import { FX_IDS } from '../src/core/expression/effects';
import { SFX } from '../src/core/audio/sfx';

const look: Appearance = { color: '#f08a3c', accent: '#ffd24a', body: 'box', eyes: 'round', accessory: 'none' };
const sig = (anim: string, expr: string, o: object = {}) => {
  const b = new PixBuf(CANVAS_W, CANVAS_H), a = ANIM.get(anim)!, h: number[] = [];
  for (let i = 0; i < 10; i++) { b.clear(); renderCompanion(b, { look, anim: a, expr: EXPR.get(expr)!, t: ((i + 0.5) / 10) * (a.ms / 1000), te: i * 0.21, ...o }); h.push(b.hash()); }
  return h;
};

describe('target konten', () => {
  it('≥100 ekspresi, id unik, lengkap mata/mulut/badan/efek yang benar-benar ada', () => {
    expect(EXPRESSIONS.length).toBeGreaterThanOrEqual(100);
    expect(new Set(EXPRESSIONS.map((e) => e.id)).size).toBe(EXPRESSIONS.length);
    for (const e of EXPRESSIONS) {
      expect(EYE_IDS, e.id).toContain(e.eyes); expect(MOUTH_IDS, e.id).toContain(e.mouth); expect(FX_IDS, e.id).toContain(e.fx);
      if (e.sfx) expect(SFX, e.id).toHaveProperty(e.sfx);
    }
  });
  it('setiap ekspresi menghasilkan gambar berbeda dan bergerak', () => {
    const seen = new Map<string, string>();
    for (const e of EXPRESSIONS) {
      const h = sig('idle', e.id), k = h.join();
      expect(seen.get(k), `${e.id} = ${seen.get(k)}`).toBeUndefined(); seen.set(k, e.id);
      expect(new Set(h).size, e.id).toBeGreaterThan(3);
    }
  });
  it('kombinasi wajah (mata+mulut) unik per ekspresi', () => {
    const k = EXPRESSIONS.map((e) => `${e.eyes}+${e.mouth}+${e.body}+${e.fx}`);
    expect(new Set(k).size).toBe(k.length);
  });
  it('≥120 animasi unik; gerak berbeda walau ekspresinya sama', () => {
    expect(ANIMATIONS.length).toBeGreaterThanOrEqual(120);
    expect(new Set(ANIMATIONS.map((a) => a.id)).size).toBe(ANIMATIONS.length);
    const seen = new Map<string, string>();
    for (const a of ANIMATIONS) {
      const h = sig(a.id, 'neutral'), k = h.join();
      expect(seen.get(k), `${a.id} = ${seen.get(k)}`).toBeUndefined(); seen.set(k, a.id);
      expect(new Set(h).size, a.id).toBeGreaterThan(3);
      expect(EXPR.has(a.expr), a.id).toBe(true);
      for (const [u, s] of a.sfx) { expect(SFX, `${a.id}:${s}`).toHaveProperty(s); expect(u).toBeLessThan(1); }
    }
  });
});
describe('sistem lapisan', () => {
  it('ekspresi mengubah hasil gerakan yang sama (Happy+Coding ≠ Angry+Debugging)', () => {
    expect(sig('type_slow', 'happy')).not.toEqual(sig('type_slow', 'sleepy'));
    expect(sig('debug', 'angry')).not.toEqual(sig('debug', 'happy'));
  });
  it('semua sprite, bentuk badan, mata, dan aksesori bisa dirender & berbeda', () => {
    for (const s of SPRITE_IDS) for (const f of sprite(s)) expect(f.data.some((v) => v)).toBe(true);
    const all = [...BODY_SHAPES.map((body) => ({ ...look, body })), ...EYE_STYLES.slice(1).map((eyes) => ({ ...look, eyes })), ...ACCESSORIES.slice(1).map((accessory) => ({ ...look, accessory }))];
    expect(new Set(all.map((l) => sig('idle', 'neutral', { look: l }).join())).size).toBe(all.length);
  });
  it('kepala tidak terpotong kanvas pada lompatan tertinggi', () => {
    const b = new PixBuf(CANVAS_W, CANVAS_H);
    renderCompanion(b, { look: { ...look, accessory: 'wizard', body: 'tall' }, anim: ANIM.get('flip')!, expr: EXPR.get('neutral')!, t: 0.6, te: 0 });
    for (let x = 0; x < b.w; x++) expect(b.alpha(x, 0)).toBe(0);
  });
});
describe('track', () => {
  it('keyframe, sinus, dan step', () => {
    expect(curve('0:0 1:10')(0.5)).toBeCloseTo(5); expect(curve('0:0 .5:3!')(0.49)).toBe(0); expect(curve('0:0 .5:3!')(0.5)).toBe(3);
    expect(curve('~2,1,5')(0.25)).toBeCloseTo(7); expect(curve('^4,1')(0.5)).toBeCloseTo(4);
    expect(() => curve('0:a')).toThrow(); expect(() => curve('~x')).toThrow();
  });
});
