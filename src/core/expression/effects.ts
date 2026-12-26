/** Efek emosi prosedural: sebuah glyph kecil + pola gerak. Tidak ada PNG per-frame. */
import { PAL } from '../character/sprites';
import { drawText, PixBuf, textWidth, type RGB } from '../character/pixels';

type Pattern = 'rise' | 'orbit' | 'pop' | 'fall' | 'burst' | 'stream' | 'side' | 'rain' | 'spin' | 'blink';
interface Fx { g: string[]; p: Pattern; n: number; speed?: number; spread?: number }
const G: Record<string, string> = {
  spark: '.y.|yyy|.y.', heart: 'r.r|rrr|.r.', sweat: '.b.|bcb|bbb', steam: '.ww|ww.|.ww', vein: 'r.r|.r.|r.r', drop: 'b|b', z: 'TZ', q: 'T?', bang: 'T!',
  bulb: '.yyy.|yywyy|yyyyy|.yyy.|.GGG.', dot: 'ww|ww', note: '.vv|.v.|vv.|vv.', note2: 'bbb|b.b|b.b', star: '..y..|.yyy.|yyyyy|.y.y.', confA: 'rr', confB: 'bb', confC: 'ee', confD: 'yy',
  flame: '.r.|ror|oyo', shock: 'y|y|y', gear: '.G.G.|GGGGG|.G.G.|GGGGG|.G.G.', bug: 'k.k|eEe|k.k', check: '....e|...ee|e.ee.|eee..|.e...', cross: 'r...r|.r.r.|..r..|.r.r.|r...r',
  one: 'T1', zero: 'T0', broken: 'rr.rr|rr.rr|.r.r.|..r..', bub: '.c.|c.c|.c.', bolt: '..yy|.yy.|yyyy|..y.|.y..', dust: '.g.|ggg', smoke: '.GG.|GGgG|.GG.', warn: '..y..|.yky.|.yky.|yyyyy|yykyy', petal: 'p.|pp',
  coin: '.yy.|yYYy|yYYy|.yy.', cloud: '..ggg...|.gggggg.|gggggggg', fork: 'v.b|v.b|.g.|.g.', lt: 'T<', gt: 'T>', semi: 'T;', percent: 'T%', brace: 'T{', dots: 'T...', leaf: '.e|ee|e.', gem: '.c.|cwc|.c.', eye: '.ww.|wkkw|.ww.',
  zap: 'T#', plus: '.e.|eee|.e.', minus: 'rrr', envelope: 'wwwww|wgwgw|wwwww', arrow: '..b..|.bbb.|bbbbb|..b..|..b..', lock: '.GG.|G..G|yyyy|yyyy', crumb: 'n', snow: 'w.w|.w.|w.w', blush: 'p.p',
  mus: '..v|..v|vvv|vv.', hand: 's.s.s|sssss|.sss.', clock: '.www.|wwkww|wwkkw|wwwww|.www.',
};
export const FX: Record<string, Fx> = {
  sparkle: { g: ['spark'], p: 'blink', n: 4 }, hearts: { g: ['heart'], p: 'rise', n: 3 }, sweat: { g: ['sweat'], p: 'side', n: 1 }, sweats: { g: ['sweat', 'drop'], p: 'burst', n: 4 },
  steam: { g: ['steam'], p: 'side', n: 2, speed: 1.6 }, vein: { g: ['vein'], p: 'pop', n: 1 }, rain: { g: ['cloud', 'drop'], p: 'rain', n: 5 }, tears: { g: ['drop', 'sweat'], p: 'stream', n: 4 }, zzz: { g: ['z'], p: 'rise', n: 3, speed: 0.5 },
  question: { g: ['q'], p: 'pop', n: 1 }, questions: { g: ['q'], p: 'orbit', n: 3 }, exclaim: { g: ['bang'], p: 'pop', n: 1, speed: 2 }, bangs: { g: ['bang'], p: 'burst', n: 3 }, bulb: { g: ['bulb'], p: 'pop', n: 1 },
  dots: { g: ['dots'], p: 'pop', n: 1, speed: 0.6 }, notes: { g: ['note', 'note2'], p: 'rise', n: 3 }, dizzy: { g: ['star'], p: 'orbit', n: 3 }, confetti: { g: ['confA', 'confB', 'confC', 'confD'], p: 'fall', n: 12 },
  fire: { g: ['flame'], p: 'rise', n: 6, speed: 2 }, shock: { g: ['shock'], p: 'burst', n: 5, speed: 2 }, gears: { g: ['gear'], p: 'spin', n: 2 }, bugs: { g: ['bug'], p: 'orbit', n: 2 }, check: { g: ['check'], p: 'pop', n: 1 }, cross: { g: ['cross'], p: 'pop', n: 1 },
  bits: { g: ['one', 'zero'], p: 'fall', n: 7, speed: 1.4 }, broken: { g: ['broken'], p: 'pop', n: 1, speed: 0.7 }, bubbles: { g: ['bub'], p: 'rise', n: 4, speed: 0.7 }, bolts: { g: ['bolt'], p: 'blink', n: 3 }, dust: { g: ['dust'], p: 'burst', n: 4 },
  smoke: { g: ['smoke'], p: 'rise', n: 4 }, warn: { g: ['warn'], p: 'pop', n: 1, speed: 2 }, petals: { g: ['petal'], p: 'fall', n: 6, speed: 0.6 }, coins: { g: ['coin'], p: 'fall', n: 4 }, gloom: { g: ['cloud'], p: 'side', n: 1, speed: 0.4 },
  fork: { g: ['fork', 'q'], p: 'spin', n: 2 }, code: { g: ['lt', 'gt', 'semi', 'brace'], p: 'rise', n: 4 }, percent: { g: ['percent'], p: 'pop', n: 1 }, gems: { g: ['gem', 'spark'], p: 'blink', n: 5 }, leaf: { g: ['leaf'], p: 'side', n: 1, speed: 0.6 },
  eyes: { g: ['eye'], p: 'blink', n: 2 }, swear: { g: ['zap', 'percent', 'bang'], p: 'blink', n: 4, speed: 2 }, plus: { g: ['plus'], p: 'rise', n: 3 }, minus: { g: ['minus'], p: 'fall', n: 2 }, mail: { g: ['envelope'], p: 'pop', n: 1 },
  upload: { g: ['arrow'], p: 'rise', n: 2, speed: 1.5 }, lock: { g: ['lock'], p: 'pop', n: 1 }, snow: { g: ['snow'], p: 'fall', n: 5, speed: 0.5 }, stars: { g: ['star', 'spark'], p: 'burst', n: 6 }, clock: { g: ['clock'], p: 'pop', n: 1 },
  warm: { g: ['heart', 'spark'], p: 'orbit', n: 3 }, crumbs: { g: ['crumb'], p: 'fall', n: 5 }, melody: { g: ['mus', 'note', 'spark'], p: 'orbit', n: 3 }, high: { g: ['hand'], p: 'pop', n: 1 }, soft: { g: ['dot'], p: 'blink', n: 2, speed: 0.6 },
};
export const FX_IDS = Object.keys(FX);

const glyphs = new Map<string, PixBuf>();
function textGlyph(s: string, col: RGB): PixBuf {
  const k = s + col; let g = glyphs.get(k);
  if (!g) { g = new PixBuf(textWidth(s) + 2, 7); drawText(g, s, 1, 1, col); g.outline(0x2b2233); glyphs.set(k, g); }
  return g;
}
function put(b: PixBuf, g: string, x: number, y: number, a = 255) {
  const s = G[g];
  if (s[0] === 'T') { const col: RGB = g === 'q' ? PAL.v : g === 'bang' ? PAL.r : g === 'z' ? PAL.c : g === 'dots' ? PAL.w : 0x7be08f; b.blit(textGlyph(s.slice(1), col), x, y, 1, 1); return; }
  s.split('|').forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') b.px(x + i, y + j, PAL[c], a); }));
}
const frac = (n: number) => n - Math.floor(n);
const rnd = (i: number) => frac(Math.sin(i * 127.1 + 11.7) * 43758.5453);

/** cx = tengah badan, top = puncak kepala, w = lebar badan. */
export function drawFx(b: PixBuf, id: string, t: number, cx: number, top: number, w: number) {
  const f = FX[id];
  if (!f) return;
  const sp = f.speed ?? 1, hw = w / 2;
  for (let i = 0; i < f.n; i++) {
    const g = f.g[i % f.g.length];
    const k = frac(t * 0.6 * sp + i / f.n), cyc = Math.floor(t * 0.6 * sp + i / f.n), r = rnd(i * 7 + cyc);
    const fade = k > 0.75 ? Math.round(255 * (1 - k) * 4) : 255;
    switch (f.p) {
      case 'rise': put(b, g, cx + hw * 0.5 + Math.sin(k * 6 + i) * 3 + (i % 2 ? -w * 0.8 : 0) * (f.n > 3 ? 1 : 0), top + 2 - k * 18, fade); break;
      case 'orbit': { const a = t * 2.4 * sp + (i / f.n) * Math.PI * 2; put(b, g, cx - 2 + Math.cos(a) * (hw + 3), top - 5 + Math.sin(a) * 3); break; }
      case 'pop': { const u = Math.min(1, frac(t * 0.5 * sp) * 6); put(b, g, cx + hw - 1, top - 4 - u * 5 + Math.round(Math.sin(t * 5))); break; }
      case 'fall': put(b, g, cx - hw - 6 + r * (w + 10), top - 14 + k * 34, fade); break;
      case 'burst': { const a = -Math.PI * (0.1 + (0.8 * i) / Math.max(1, f.n - 1)); put(b, g, cx - 1 + Math.cos(a) * (hw + 2 + k * 8), top + 5 + Math.sin(a) * (7 + k * 9), fade); break; }
      case 'stream': { const s = i % 2 ? 1 : -1; put(b, g, cx + s * (hw * 0.45 + k * 7), top + 9 + k * 12 - Math.sin(k * 3) * 5, fade); break; }
      case 'side': { const s = i % 2 ? -1 : 1; put(b, g, cx + s * (hw + 1 + k * 4) - (s < 0 ? 3 : 0), top + 3 + (id === 'sweat' ? k * 8 : -k * 6), fade); break; }
      case 'rain': if (i === 0) put(b, 'cloud', cx - 4 + Math.sin(t) * 2, top - 12); else put(b, 'drop', cx - 8 + i * 3, top - 8 + frac(t * 1.6 + i * 0.37) * 9); break;
      case 'spin': { const s = i ? -1 : 1; put(b, g, cx + s * (hw - 1) - 2, top - 7 - i * 4 + (Math.floor(t * 6 * sp + i) % 2)); break; }
      case 'blink': if (Math.sin(t * 5 * sp + i * 2.1) > 0) put(b, g, cx + (rnd(i) - 0.5) * (w + 12) - 1, top - 9 + rnd(i + 40) * 14); break;
    }
  }
}
