/** Character Engine: menggabungkan lapisan (bayangan, prop, ekor, kaki, badan, mulut, mata, aksesori, tangan, efek) ke PixBuf. */
import { CHANNEL_DEFAULT, type AnimDef, type Channel, type Prop } from '../animation/animations';
import { curve } from '../animation/tracks';
import { bodyMod, type Expression } from '../expression/expressions';
import { drawFx } from '../expression/effects';
import { drawEye, drawMouth, type EyeStyle } from '../expression/face';
import { PixBuf, drawText, luma, mix, parseHex, textWidth, type RGB } from './pixels';
import { INK, PAL, sprite } from './sprites';

export type BodyShape = 'box' | 'round' | 'tall' | 'wide' | 'monitor' | 'drop';
export const BODY_SHAPES: BodyShape[] = ['box', 'round', 'tall', 'wide', 'monitor', 'drop'];
export const ACCESSORIES = ['none', 'glasses', 'cap', 'beanie', 'headphones', 'headset', 'bow', 'scarf', 'crown', 'wizard', 'tie', 'flower', 'beret', 'antenna', 'goggles', 'bandana'] as const;
export type Accessory = (typeof ACCESSORIES)[number];
export interface Appearance { color: string; accent: string; body: BodyShape; eyes: EyeStyle; accessory: Accessory }

export const CANVAS_W = 136, CANVAS_H = 124, GROUND = 112, CENTER = 68;
const T = 84, TC = 42, TG = 66; // buffer badan sementara: ukuran, pusat x, tanah y

const DIM: Record<BodyShape, [number, number]> = { box: [26, 20], round: [27, 22], tall: [21, 26], wide: [32, 17], monitor: [28, 21], drop: [26, 23] };
const ACC_POS: Record<string, [number, number, 'top' | 'eye' | 'neck']> = {
  glasses: [0, 0, 'eye'], goggles: [0, 0, 'eye'], cap: [0, -2, 'top'], beanie: [0, -2, 'top'], headphones: [0, 4, 'top'], headset: [0, 4, 'top'], bow: [8, -1, 'top'],
  crown: [0, -3, 'top'], wizard: [0, -4, 'top'], flower: [-9, 0, 'top'], beret: [-1, -2, 'top'], antenna: [0, -3, 'top'], scarf: [1, 0, 'neck'], tie: [0, 2, 'neck'], bandana: [0, 2, 'top'],
};

export interface RenderInput {
  look: Appearance; anim: AnimDef; expr: Expression;
  /** detik sejak animasi mulai */ t: number;
  /** detik sejak ekspresi mulai */ te: number;
  gaze?: [number, number]; dir?: 1 | -1; talk?: boolean; reduced?: boolean; shadow?: boolean; speed?: number;
}
const tmp = new PixBuf(T, T);

function inset(shape: BodyShape, row: number, h: number): number {
  const top = row, bot = h - 1 - row;
  switch (shape) {
    case 'box': return top === 0 || bot === 0 ? 1 : 0;
    case 'round': return top === 0 ? 5 : top === 1 ? 3 : top === 2 ? 2 : top === 3 ? 1 : bot === 0 ? 4 : bot === 1 ? 2 : bot === 2 ? 1 : 0;
    case 'tall': return top === 0 ? 3 : top === 1 ? 1 : bot === 0 ? 1 : 0;
    case 'wide': return top === 0 || bot === 0 ? 3 : top === 1 || bot === 1 ? 1 : 0;
    case 'monitor': return top === 0 || bot === 0 ? 2 : bot === 1 ? 1 : 0;
    case 'drop': return Math.max(0, 8 - row * 1.3 | 0, bot === 0 ? 3 : bot === 1 ? 1 : 0);
  }
}

export function renderCompanion(out: PixBuf, r: RenderInput) {
  const a = r.anim, dur = a.ms / 1000 / (r.speed ?? 1);
  const u = a.loop ? (r.t / dur) % 1 : Math.min(1, r.t / dur);
  const c = {} as Record<Channel, number>;
  for (const k in CHANNEL_DEFAULT) { const tr = a.ch[k as Channel]; c[k as Channel] = tr === undefined ? CHANNEL_DEFAULT[k as Channel] : curve(tr)(u); }
  const calm = r.reduced ? 0.35 : 1;
  const m = bodyMod(r.expr.body, r.te, calm * (a.id === 'idle' || a.id === 'blink' ? 1 : 0.55));
  if (r.reduced) { c.by *= 0.4; c.bx *= 0.4; if (Math.abs(c.rot) < 1) c.rot *= 0.4; }
  const dir = r.dir ?? 1;
  const base = parseHex(r.look.color), accent = parseHex(r.look.accent), dark = luma(base) < 0.24;
  const shade = mix(base, 0x1a1030, 0.22), light = mix(base, 0xffffff, 0.3), line: RGB = dark ? mix(accent, base, 0.35) : INK;

  // ── badan ke buffer sementara
  const b = tmp; b.clear();
  const [W, H] = DIM[r.look.body];
  const w = Math.max(5, Math.round(W * (c.sx + m.sx))), h = Math.max(6, Math.round(H * (c.sy + m.sy)));
  const leg = Math.round(5 * Math.max(0, Math.min(1, c.lh)));
  const x0 = TC - Math.floor(w / 2), y0 = TG - leg - h, back = c.turn >= 0.5;
  // kaki
  for (let i = 0; i < 4; i++) {
    const px = Math.round(x0 + w * [0.08, 0.3, 0.6, 0.82][i]), lift = Math.max(0, i % 2 ? c.lr : c.ll);
    const L = Math.max(1, leg - Math.round(lift * 0.6)), sway = Math.round(c.sw * (i % 2 ? 1 : 0.6));
    for (let j = 0; j < L; j++) b.rect(px + Math.round((sway * j) / 5), TG - leg + j, 3, 1, j === L - 1 ? mix(shade, 0x1a1030, 0.25) : shade);
  }
  // ekor kursor "▮" — ciri khas orisinal: berkedip seperti caret terminal
  const caret = Math.sin(r.te * 5) > -0.2;
  const tail = (tx: number) => { b.rect(tx - 1, y0 + h - 6, 3, 2, shade); if (caret) b.rect(tx + (back ? 0 : -dir * 3), y0 + h - 12, 3, 7, accent); };
  if (!back) tail(dir > 0 ? x0 - 2 : x0 + w + 1);
  // telinga tab
  b.rect(x0 + 2, y0 - 2, 4, 3, base); b.rect(x0 + w - 6, y0 - 2, 4, 3, base); b.px(x0 + 3, y0 - 1, shade); b.px(x0 + w - 4, y0 - 1, shade);
  // badan
  for (let j = 0; j < h; j++) {
    const k = inset(r.look.body, Math.round((j / (h - 1)) * (H - 1)), H);
    b.rect(x0 + k, y0 + j, w - 2 * k, 1, j < 2 ? light : j > h - 4 ? shade : base);
    if (j >= 2 && j <= h - 4) { b.px(x0 + k, y0 + j, light); b.px(x0 + w - 1 - k, y0 + j, shade); }
  }
  if (r.look.body === 'monitor') { b.rect(x0 + 3, y0 + 3, w - 6, h - 8, mix(base, 0x10202c, dark ? 0.2 : 0.16)); b.px(x0 + w - 5, y0 + h - 3, accent); }
  const fx = Math.round(c.side * dir * 3), eyeY = y0 + Math.round(h * 0.4), gap = Math.min(7, Math.round(w * 0.25));
  if (back) {
    b.rect(TC - 5, y0 + h - 9, 10, 6, light); tail(TC - 1);
  } else {
    // moncong krem + pipi
    b.rect(TC + fx - 6, y0 + Math.round(h * 0.58), 12, Math.max(3, Math.round(h * 0.3)), dark ? mix(base, 0xffffff, 0.12) : mix(base, 0xfff1dc, 0.5));
    if (r.expr.blush) { b.rect(TC + fx - gap - 5, eyeY + 4, 3, 2, 0xff7f9c); b.rect(TC + fx + gap + 3, eyeY + 4, 3, 2, 0xff7f9c); }
    const g = r.gaze ?? [0, 0], usesOwn = a.ch.lx !== undefined || a.ch.ly !== undefined;
    const gz: [number, number] = usesOwn ? [c.lx * dir, c.ly] : [Math.max(-1, Math.min(1, g[0])), Math.max(-1, Math.min(1, g[1]))];
    drawMouth(b, (r.talk || c.talk > 0.5) && r.expr.mouth !== 'talk' ? 'talk' : r.expr.mouth, TC + fx, y0 + Math.round(h * 0.64), r.te, dark);
    for (const s of [-1, 1] as const) drawEye(b, r.expr.eyes, r.look.eyes, TC + fx + s * gap, eyeY, s, r.te, gz, c.lid, accent, dark);
  }
  // aksesori
  if (r.look.accessory !== 'none') {
    const [ax, ay, at] = ACC_POS[r.look.accessory], sp = sprite('acc_' + r.look.accessory)[0];
    if (!(back && at === 'eye')) {
      const oy = at === 'top' ? y0 + ay : at === 'eye' ? eyeY : y0 + h - 5 + ay;
      b.blit(sp, TC + (at === 'top' ? ax : ax + fx), oy, sp.w >> 1, sp.h >> 1);
    }
  }
  // tangan
  const hand = (s: -1 | 1, raise: number): [number, number] => {
    const an = Math.max(-1, Math.min(1, raise + m.arms)) * 1.35, len = 6 + c.ex;
    const sx = TC + s * (w / 2 - 1), sy = y0 + h * 0.6;
    const hx = sx + s * Math.cos(an) * len, hy = sy - Math.sin(an) * len;
    b.line(sx, sy, hx, hy, shade, 3); b.rect(hx - 1, hy - 1, 3, 3, light);
    return [hx, hy];
  };
  const front = hand(dir, c.ar), rear = hand(-dir as 1 | -1, c.al);
  b.outline(line);

  // ── komposisi
  const X = CENTER + (c.bx + m.x) * dir, Y = GROUND + c.by + m.y, rot = (c.rot + m.rot) * dir;
  const pv = TG - leg - h / 2; // poros rotasi = tengah badan
  const cy = Y - (TG - pv) - Math.sin(rot) ** 2 * (w / 2 + 4 - (TG - pv)); // rebah: lengan tidak menembus lantai
  const world = (p: [number, number]): [number, number] => {
    const dx = p[0] - TC, dy = p[1] - pv, cs = Math.cos(rot), sn = Math.sin(rot);
    return [X + dx * cs - dy * sn, cy + dx * sn + dy * cs];
  };
  const anchors: Record<Prop['at'], [number, number]> = { G: [CENTER, GROUND], R: world(front), L: world(rear), H: world([TC, y0]) };
  if (r.shadow !== false) {
    const sw = Math.max(6, Math.round(w * 0.95 * (1 + c.by / 60)));
    b2ellipse(out, CENTER + c.bx * dir, GROUND, sw);
  }
  const drawProps = (isBack: boolean) => {
    for (const p of a.props) {
      if (!!p.back !== isBack || (p.v !== undefined && curve(p.v)(u) < 0.5)) continue;
      const [ax, ay] = anchors[p.at];
      const px = ax + curve(p.x)(u) * dir, py = ay + curve(p.y)(u), pr = (p.r ? curve(p.r)(u) : 0) * dir;
      const kind = p.s.split(':');
      if (kind[0] === 'sign') drawSign(out, px, py, p.text!, kind[1]);
      else if (kind[0] === 'board') drawBoard(out, kind[1], px, py, curve(p.k ?? 0)(u), r.t, dir, accent);
      else if (p.s === 'check' || p.s === 'cross') drawMark(out, p.s, px, py);
      else { const f = sprite(p.s), s = f[Math.max(0, Math.min(f.length - 1, Math.round(p.f === undefined ? 0 : curve(p.f)(u))))]; out.blit(s, px, py, s.w >> 1, s.h >> 1, pr, dir < 0); }
    }
  };
  drawProps(true);
  out.blit(b, X, cy, TC, Math.round(pv), rot);
  drawProps(false);
  if (!r.reduced || r.expr.fx !== 'soft') drawFx(out, r.expr.fx, r.reduced ? r.te * 0.5 : r.te, X, Math.round(world([TC, y0])[1]) - (r.look.accessory === 'none' ? 1 : 3), w);
}

function b2ellipse(o: PixBuf, x: number, y: number, w: number) {
  o.rect(x - w / 2, y, w, 1, 0x101020, 70); o.rect(x - w / 2 + 2, y + 1, w - 4, 1, 0x101020, 45); o.rect(x - w / 2 + 2, y - 1, w - 4, 1, 0x101020, 45);
}
const box = (o: PixBuf, x: number, y: number, w: number, h: number, fill: RGB, line: RGB = INK) => { o.rect(x, y, w, h, line); o.rect(x + 1, y + 1, w - 2, h - 2, fill); };

function drawMark(o: PixBuf, k: string, x: number, y: number) {
  const g = k === 'check' ? ['......e', '.....ee', 'e...ee.', 'ee.ee..', '.eee...', '..e....'] : ['r....r', 'rr..rr', '.rrrr.', '.rrrr.', 'rr..rr', 'r....r'];
  const b = new PixBuf(9, 8);
  g.forEach((r, j) => [...r].forEach((c, i) => c !== '.' && b.px(i + 1, j + 1, PAL[c])));
  b.outline(INK); o.blit(b, x, y, 4, 4);
}
function drawSign(o: PixBuf, x: number, y: number, text: string, kind: string) {
  const lines = text.split('|'), w = Math.max(...lines.map(textWidth)) + 8, h = lines.length * 7 + 5;
  const c = { ok: PAL.e, err: PAL.r, q: PAL.y, a: PAL.b, b: PAL.v }[kind] ?? PAL.y;
  x = Math.max(1, Math.min(o.w - w - 1, Math.round(x - w / 2))); y = Math.max(1, Math.round(y - h));
  o.rect(x + w / 2 - 1, y + h, 2, 6, PAL.N);
  box(o, x, y, w, h, c); o.rect(x + 2, y + 2, w - 4, h - 4, PAL.w);
  lines.forEach((l, i) => drawText(o, l, x + Math.round((w - textWidth(l)) / 2), y + 3 + i * 7, INK));
}
/** Papan prosedural: isinya tumbuh menurut k (0..1). */
export function drawBoard(o: PixBuf, kind: string, x: number, y: number, k: number, t: number, dir: number, accent: RGB) {
  x = Math.round(x); y = Math.round(y);
  switch (kind) {
    case 'code': case 'term': case 'diagram': {
      const w = 30, h = 26, X = Math.max(0, Math.min(o.w - w, x - 15)), Y = y - 13, term = kind === 'term';
      box(o, X, Y, w, h, term ? 0x14231c : kind === 'code' ? 0x243049 : PAL.w);
      if (kind !== 'diagram') {
        o.rect(X + 1, Y + 1, w - 2, 3, PAL.G); o.px(X + 3, Y + 2, PAL.r); o.px(X + 5, Y + 2, PAL.y); o.px(X + 7, Y + 2, PAL.e);
        const rows = [[0, 12, 'v'], [3, 16, 'c'], [3, 10, 'y'], [6, 14, 'e'], [3, 7, 'p'], [0, 4, 'v']] as const, total = 63;
        let left = Math.round(k * total), caret = [X + 3, Y + 6];
        rows.forEach(([ind, len, col], i) => { const n = Math.min(len, left); left -= n; if (n > 0) { o.rect(X + 3 + (term ? 0 : ind), Y + 6 + i * 3, n, 1, term ? PAL.e : PAL[col]); caret = [X + 4 + (term ? 0 : ind) + n, Y + 6 + i * 3]; } });
        if (Math.sin(t * 8) > 0) o.rect(caret[0], caret[1] - 1, 1, 3, accent);
      } else {
        o.rect(X + 14, Y + h, 2, 13, PAL.n);
        const st = Math.floor(k * 6.99);
        if (st > 0) box(o, X + 3, Y + 3, 8, 6, PAL.b); if (st > 1) o.line(X + 11, Y + 6, X + 18, Y + 6, INK);
        if (st > 2) box(o, X + 18, Y + 3, 8, 6, PAL.p); if (st > 3) o.line(X + 22, Y + 9, X + 22, Y + 16, INK);
        if (st > 4) box(o, X + 18, Y + 16, 8, 6, PAL.y); if (st > 5) { o.line(X + 7, Y + 9, X + 7, Y + 18, INK); o.line(X + 7, Y + 18, X + 17, Y + 18, INK); }
      }
      break;
    }
    case 'bar': box(o, x - 17, y - 4, 34, 7, PAL.w); o.rect(x - 15, y - 2, Math.round(30 * k), 3, PAL.e); break;
    case 'test': for (let i = 0; i < 5; i++) { const on = k * 5 > i + 0.5; box(o, x - 20 + i * 8, y - 3, 7, 7, on ? PAL.e : PAL.g); if (on) { o.px(x - 18 + i * 8, y + 1, PAL.w); o.px(x - 17 + i * 8, y + 2 - 1, PAL.w); o.px(x - 16 + i * 8, y - 1, PAL.w); } } break;
    case 'eq': for (let i = 0; i < 7; i++) { const h = 2 + Math.round(4 + 4 * Math.sin(t * 8 + i * 1.7)); o.rect(x - 14 + i * 4, y - h, 3, h, [PAL.v, PAL.p, PAL.y][i % 3]); } break;
    case 'orb': { const R = 6; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + k * 6.283; o.rect(x + Math.cos(a) * R, y + Math.sin(a) * R * 0.8, 2, 2, i % 3 ? PAL.c : PAL.v); } o.rect(x - 1, y - 1, 3, 3, PAL.w); break; }
    case 'dust': for (let i = 0; i < 5; i++) o.rect(x + i * 3 - 6, y - Math.round(4 * Math.abs(Math.sin(k * 6.283 + i))), 2, 2, PAL.g); break;
    case 'string': o.line(x, y, x, y + 17 * k, PAL.w); break;
    case 'rope': o.line(x, y + 8, x + 3 * dir, y - 9, PAL.w); break;
    case 'kiteline': o.line(x, y, CENTER + dir * (36 + 4 * Math.sin(k * 6.283)), GROUND - 60 + 4 * Math.sin(k * 12.566), PAL.g); break;
    case 'rain': for (let i = 0; i < 16; i++) { const f = (k * 3 + i * 0.37) % 1; o.rect(x - 34 + ((i * 17) % 68), y - 22 + f * 60, 1, 3, PAL.b); } break;
    case 'drops': for (let i = 0; i < 5; i++) o.rect(x - 3 + ((i * 3) % 7), y + ((k * 6 + i * 0.23) % 1) * 9, 1, 2, PAL.b); break;
    case 'stars': for (let i = 0; i < 7; i++) if (Math.sin(k * 6.283 * 2 + i * 2) > -0.3) { const sx = x - 22 + ((i * 13) % 44), sy = y - 10 + ((i * 7) % 24); o.px(sx, sy, PAL.y); if (i % 2) { o.px(sx - 1, sy, PAL.y); o.px(sx + 1, sy, PAL.y); o.px(sx, sy - 1, PAL.y); o.px(sx, sy + 1, PAL.y); } } break;
    case 'gum': { const R = Math.round(8 * k); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (i * i + j * j <= R * R + 1 && R > 0) o.px(x + i, y + j, i * i + j * j > (R - 1) * (R - 1) ? PAL.P : i < -R / 3 && j < -R / 3 ? PAL.w : PAL.p); break; }
    case 'pebble': box(o, x - 2, y - 3, 4, 4, PAL.g); break;
  }
}
