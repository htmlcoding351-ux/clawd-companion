/** Mengekspor aset yang bisa dilihat/didengar manusia dari definisi di kode: spritesheet, contact sheet, WAV, dan ikon. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { ANIMATIONS } from '../src/core/animation/animations';
import { drawText, PixBuf } from '../src/core/character/pixels';
import { CANVAS_H, CANVAS_W, CENTER, GROUND, renderCompanion } from '../src/core/character/renderer';
import { SPRITE_IDS, sprite } from '../src/core/character/sprites';
import { EXPR, EXPRESSIONS } from '../src/core/expression/expressions';
import { DEFAULT_COMPANIONS } from '../src/core/persistence/config';
import { SFX_IDS, synth, toWav } from '../src/core/audio/sfx';
import { png } from './png';

for (const d of ['characters', 'expressions', 'animations', 'props', 'sfx', 'icons']) mkdirSync(`assets/${d}`, { recursive: true });
const clawd = DEFAULT_COMPANIONS[0], idle = ANIMATIONS[0];
const cell = (o: PixBuf, x: number, y: number, f: (b: PixBuf) => void, crop: [number, number, number, number]) => {
  const b = new PixBuf(CANVAS_W, CANVAS_H); f(b);
  for (let j = 0; j < crop[3]; j++) for (let i = 0; i < crop[2]; i++) { const k = ((j + crop[1]) * b.w + i + crop[0]) * 4; if (b.data[k + 3]) o.px(x + i, y + j, (b.data[k] << 16) | (b.data[k + 1] << 8) | b.data[k + 2], b.data[k + 3]); }
};
const bg = (o: PixBuf) => o.rect(0, 0, o.w, o.h, 0xdfe6dc);

{ // ekspresi
  const cols = 12, cw = 64, ch = 60, o = new PixBuf(cols * cw, Math.ceil(EXPRESSIONS.length / cols) * ch); bg(o);
  EXPRESSIONS.forEach((e, i) => { const x = (i % cols) * cw, y = ((i / cols) | 0) * ch; cell(o, x, y, (b) => renderCompanion(b, { look: clawd.look, anim: idle, expr: e, t: 0.4, te: 1.15 }), [CENTER - 32, GROUND - 50, 64, 54]); drawText(o, e.id.slice(0, 15), x + 2, y + 54, 0x2b2233); });
  writeFileSync('assets/expressions/contact-sheet.png', png(o, 2));
}
{ // animasi: 6 frame per baris
  const cw = 96, ch = 86, F = 6, cols = 3, rows = Math.ceil(ANIMATIONS.length / cols), per = 11;
  for (let page = 0; page * per < rows; page++) {
    const o = new PixBuf(cols * (F * cw + 10), per * ch); bg(o);
    ANIMATIONS.slice(page * per * cols, (page + 1) * per * cols).forEach((a, i) => {
      const x = (i % cols) * (F * cw + 10), y = ((i / cols) | 0) * ch;
      for (let f = 0; f < F; f++) cell(o, x + f * cw, y, (b) => renderCompanion(b, { look: clawd.look, anim: a, expr: EXPR.get(a.expr)!, t: ((f + 0.4) / F) * (a.ms / 1000), te: 0.9 + f * 0.2 }), [CENTER - 48, GROUND - 78, 96, 80]);
      drawText(o, a.id, x + 2, y + 80, 0x2b2233);
    });
    writeFileSync(`assets/animations/contact-sheet-${page + 1}.png`, png(o, 1));
  }
}
DEFAULT_COMPANIONS.forEach((c) => { // spritesheet karakter: 8 frame × 6 gerak
  const list = ['idle', 'walk', 'run', 'jump', 'wave', 'type_fast'], o = new PixBuf(CANVAS_W * 8, CANVAS_H * list.length);
  list.forEach((id, j) => { const a = ANIMATIONS.find((q) => q.id === id)!; for (let f = 0; f < 8; f++) cell(o, f * CANVAS_W, j * CANVAS_H, (b) => renderCompanion(b, { look: c.look, anim: a, expr: EXPR.get(a.expr)!, t: (f / 8) * (a.ms / 1000), te: 0.5 + f * 0.1 }), [0, 0, CANVAS_W, CANVAS_H]); });
  writeFileSync(`assets/characters/${c.id}.png`, png(o));
});
{ // atlas prop
  let x = 1, y = 1, row = 0; const pos: Record<string, number[][]> = {}, o = new PixBuf(256, 260);
  for (const id of SPRITE_IDS) pos[id] = sprite(id).map((s) => { if (x + s.w > 255) { x = 1; y += row + 1; row = 0; } o.blit(s, x, y, 0, 0); const r = [x, y, s.w, s.h]; x += s.w + 1; row = Math.max(row, s.h); return r; });
  writeFileSync('assets/props/atlas.png', png(o)); writeFileSync('assets/props/atlas.json', JSON.stringify(pos));
}
for (const id of SFX_IDS) writeFileSync(`assets/sfx/${id}.wav`, toWav(synth(id)));
{ // ikon aplikasi 1024
  const S = 48, mk = (fill: boolean) => { const o = new PixBuf(S, S); if (fill) { o.rect(0, 0, S, S, 0x3b57d6); } cell(o, 0, 0, (b) => renderCompanion(b, { look: clawd.look, anim: idle, expr: EXPR.get('happy')!, t: 0, te: 0.3, shadow: false }), [CENTER - 24, GROUND - 38, S, S - 4]); return o; };
  const o = mk(true); for (const [cx, cy] of [[0, 0], [S - 1, 0], [0, S - 1], [S - 1, S - 1]]) for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) if (Math.hypot(6 - i, 6 - j) > 6.4) { const k = ((cy ? cy - j : j) * S + (cx ? cx - i : i)) * 4; o.data[k + 3] = 0; }
  writeFileSync('assets/icons/icon.png', png(o, 21)); writeFileSync('assets/icons/foreground.png', png(mk(false), 9));
}
console.log(`${EXPRESSIONS.length} ekspresi, ${ANIMATIONS.length} animasi, ${SPRITE_IDS.length} sprite, ${SFX_IDS.length} SFX`);
