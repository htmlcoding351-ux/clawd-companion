/** Bentuk mata & mulut: parametris (mata biasa) atau glyph piksel (mata simbol). Semua punya gerak sendiri. */
import { INK, PAL } from '../character/sprites';
import { type PixBuf, type RGB } from '../character/pixels';

export type EyeStyle = 'round' | 'square' | 'tall' | 'dot' | 'wide' | 'visor';
export const EYE_STYLES: EyeStyle[] = ['round', 'square', 'tall', 'dot', 'wide', 'visor'];

interface EyeP {
  pupil?: number; // ukuran pupil (0..5)
  dw?: number; dh?: number; // tambahan ukuran
  lid?: number; // baris kelopak atas
  slant?: number; // + marah, - sedih
  low?: number; // baris kelopak bawah
  shine?: number; // jumlah kilau
  fx?: number; fy?: number; // pandangan tetap
  dart?: number; // mata melirik cepat (px)
  roll?: number; // mata berputar
  tear?: boolean;
  odd?: number; // beda ukuran mata kanan
  blink?: number; // pengali frekuensi kedip (0 = tidak berkedip)
  color?: RGB;
}
const PARAM: Record<string, EyeP> = {
  normal: {}, soft: { lid: 1, shine: 1 }, wide: { dw: 1, dh: 2, pupil: 2, blink: 0 }, shock: { dw: 2, dh: 2, pupil: 1, blink: 0 },
  big: { dw: 1, dh: 1, pupil: 4, shine: 2 }, sparkle: { dw: 2, dh: 2, pupil: 5, shine: 3, blink: 0.5 },
  sleepy: { lid: 3, blink: 2 }, tired: { lid: 2, low: 1, blink: 1.6 }, half: { lid: 2 },
  angry: { slant: 2, lid: 1 }, furious: { slant: 3, lid: 1, pupil: 2, color: PAL.r, blink: 0 }, annoyed: { lid: 2, slant: 1 },
  sad: { slant: -2, lid: 1, shine: 2 }, tearful: { slant: -2, shine: 3, pupil: 4, tear: true, dw: 1 },
  squint: { lid: 2, low: 1, slant: 1 }, narrow: { lid: 2, low: 2 }, suspicious: { lid: 2, low: 1, dart: 2 },
  side: { fx: 1, lid: 1 }, away: { fx: -1, fy: -0.4, lid: 2 }, up: { fy: -1, fx: 0.4 }, down: { fy: 1, lid: 1 },
  odd: { odd: 2, pupil: 2 }, cross: { fx: 9 }, dart: { dart: 2, pupil: 2, dw: 1 }, roll: { roll: 1 }, focus: { lid: 1, low: 1, fy: 0.6, blink: 0.4 },
  scan: { dart: 1.4, fy: 0.4, lid: 1 }, blank: { pupil: 1, blink: 0.3 }, hollow: { pupil: 0, dw: 1, blink: 0 }, tinyp: { pupil: 1, dart: 0.7, dw: 1, dh: 1, blink: 0 },
};
/** Glyph: 7x6, "|" memisah frame. '#': tinta, huruf lain: palet. */
const GLYPH: Record<string, string> = {
  happy: '.......|..###..|.#...#.|#.....#|.......|.......', joy: '..###..|.#####.|##...##|#.....#|.......|.......',
  closed: '.......|.......|#.....#|.#...#.|..###..|.......', line: '.......|.......|.......|#######|.......|.......',
  x: '#....#.|.#..#..|..##...|..##...|.#..#..|#....#.', star: '...y...|..yyy..|yyyyyyy|.yyyyy.|.yy.yy.|.y...y.',
  heart: '.rr.rr.|rrwrrrr|rrrrrrr|.rrrrr.|..rrr..|...r...', spiral: '.#####.|#.....#|#.###.#|#.#.#.#|#...#.#|.###..#',
  lt: '....##.|..##...|##.....|##.....|..##...|....##.', gt: '.##....|...##..|.....##|.....##|...##..|.##....',
  T: '#######|...#...|..bbb..|..bcb..|..bcb..|..bbb..', dollar: '...e...|.eeeee.|.e.e...|.eeeee.|...e.e.|.eeeee.',
  question: '..###..|.#...#.|....##.|...#...|.......|...#...', bang: '..rr...|..rr...|..rr...|..rr...|.......|..rr...',
  bits: '#..###.|#..#.#.|#..#.#.|#..#.#.|#..###.|.......', plus: '...e...|...e...|.eeeee.|...e...|...e...|.......',
  check: '......e|.....ee|e...ee.|ee.ee..|.eee...|..e....', gem: '..ccc..|.cwccc.|cwccccc|.ccccc.|..ccc..|...c...',
  wave: '.......|.##...#|#..#..#|#...##.|.......|.......', slash: '.....#.|....##.|...##..|..##...|.##....|.#.....',
  brace: '..##...|.#.....|##.....|.#.....|.#.....|..##...', flame: '...r...|..rr.r.|.rrorr.|rrooorr|rroyorr|.royyr.',
  arcs: '..###..|.#...#.|#..#..#|..#.#..|.......|.......', pause: '.......|.##.##.|.##.##.|.##.##.|.##.##.|.......',
};
export const EYE_IDS = [...Object.keys(PARAM), ...Object.keys(GLYPH), 'wink', 'loading', 'peek', 'bars'];

const BASE: Record<EyeStyle, [number, number, number]> = { round: [6, 7, 3], square: [6, 6, 3], tall: [5, 8, 3], dot: [4, 5, 4], wide: [7, 6, 3], visor: [6, 5, 3] };

function glyph(b: PixBuf, id: string, cx: number, cy: number, mirror: boolean, ink: RGB) {
  GLYPH[id].split('|').forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '.') b.px(cx - 3 + (mirror ? 6 - x : x), cy - 3 + y, ch === '#' ? ink : PAL[ch]);
  }));
}

export function drawEye(b: PixBuf, id: string, style: EyeStyle, cx: number, cy: number, side: -1 | 1, t: number,
  look: [number, number], lidExtra: number, accent: RGB, dark: boolean) {
  const ink = dark ? 0xf4fff6 : INK;
  if (id === 'wink') { if (side > 0) return glyph(b, Math.sin(t * 3) > -0.6 ? 'happy' : 'line', cx, cy, false, ink); id = 'big'; }
  if (id === 'peek') { if (side < 0) return glyph(b, 'line', cx, cy, false, ink); id = 'dart'; }
  if (id === 'loading') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, on = (Math.floor(t * 10) + 8 - i) % 8;
      if (on < 5) b.px(cx + Math.cos(a) * 3, cy + Math.sin(a) * 3, on < 2 ? accent : ink);
    }
    return;
  }
  if (id === 'bars') { for (let i = 0; i < 3; i++) { const h = 2 + Math.round(2 + 2 * Math.sin(t * 9 + i * 2 + side)); b.rect(cx - 3 + i * 3, cy + 3 - h, 2, h, i === 1 ? accent : ink); } return; }
  if (GLYPH[id]) {
    const bob = id === 'heart' || id === 'star' || id === 'flame' ? Math.round(Math.sin(t * 6)) * 0.5 : 0;
    return glyph(b, id, cx, cy + bob, id === 'spiral' ? Math.floor(t * 6) % 2 === 0 : side > 0 && id !== 'question' && id !== 'bits' && id !== 'dollar' && id !== 'lt' && id !== 'gt', ink);
  }
  const p = PARAM[id] ?? PARAM.normal;
  let [w, h, pu] = BASE[style];
  w += p.dw ?? 0; h += (p.dh ?? 0) + (p.odd && side > 0 ? p.odd : 0); if (p.odd && side > 0) w += 1;
  if (p.pupil !== undefined) pu = style === 'dot' ? Math.max(p.pupil, 2) : p.pupil;
  // kedip periodik
  const rate = p.blink ?? 1;
  const phase = (t * rate) % 3.7;
  let shut = lidExtra;
  if (rate > 0 && phase < 0.16) shut = Math.max(shut, phase < 0.05 || phase > 0.11 ? 0.6 : 1);
  if (shut >= 0.95) { b.rect(cx - Math.floor(w / 2), cy + 1, w, 1, ink); return; }
  const x0 = cx - Math.floor(w / 2), y0 = cy - Math.floor(h / 2);
  let lx = look[0], ly = look[1];
  if (p.fx !== undefined) lx = p.fx === 9 ? -side : p.fx;
  if (p.fy !== undefined) ly = p.fy;
  if (p.dart) lx = Math.sign(Math.sin(t * 2.6)) * Math.min(1, p.dart / 1.5);
  if (p.roll) { lx = Math.cos(t * 5); ly = Math.sin(t * 5); }
  const lidRows = (p.lid ?? 0) + Math.round(shut * h);
  const cut = (x: number) => { // baris pertama yang terlihat pada kolom x
    const inner = side < 0 ? x / (w - 1) : 1 - x / (w - 1);
    const s = p.slant ?? 0;
    return lidRows + Math.round(s > 0 ? s * inner : -s * (1 - inner));
  };
  const bot = h - (p.low ?? 0);
  const white = style === 'visor' ? 0x16202a : PAL.w;
  const pcol = style === 'visor' ? accent : p.color ?? INK;
  const px = x0 + Math.round((w - pu) / 2 + (lx * (w - pu)) / 2), py = y0 + Math.round((h - pu - 1) / 2 + (ly * (h - pu)) / 2);
  for (let x = 0; x < w; x++) {
    const c0 = cut(x);
    for (let y = c0; y < bot; y++) {
      const corner = (x === 0 || x === w - 1) && (y === 0 || y === h - 1) && style !== 'square' && style !== 'visor';
      if (corner) continue;
      const inP = x0 + x >= px && x0 + x < px + pu && y0 + y >= py && y0 + y < py + pu + (pu > 2 ? 1 : 0);
      if (style === 'dot' && !inP) { if ((p.dw ?? 0) > 0) b.px(x0 + x, y0 + y, PAL.w); continue; }
      b.px(x0 + x, y0 + y, inP ? pcol : white);
    }
    if (c0 > 0 && c0 <= bot) b.px(x0 + x, y0 + c0 - 1, ink);
    if (p.low) b.px(x0 + x, y0 + bot, ink);
  }
  const shine = p.shine ?? 1;
  if (pu >= 3 && py >= y0 + lidRows) {
    b.px(px, py, PAL.w);
    if (shine > 1) b.px(px + pu - 1, py + pu - 1, PAL.w);
    if (shine > 2) { b.px(px + 1, py, PAL.w); if (Math.sin(t * 7) > 0) b.px(px, py + 1, PAL.w); }
  }
  if (p.tear) { const k = (t * 1.2 + (side > 0 ? 0.5 : 0)) % 1; b.rect(x0 + w / 2 - 1, y0 + h - 1 + Math.round(k * 6), 2, 2, PAL.b); }
}

/** Mulut 11x5; frame dipisah "/" dan diputar menurut waktu. */
const MOUTHS: Record<string, string> = {
  smile: '#.....#|.#...#.|..###..', grin: '#######|#wwwww#|.#####.', laugh: '#######|#rrrrr#|#rpppr#|.#####./.......|#######|#rpppr#|.#####.',
  open: '.#####.|#rrrrr#|#rpppr#|.#####.', o: '.###.|#rrr#|#rrr#|.###.', O: '.#####.|#rrrrr#|#rrrrr#|#rrrrr#|.#####.', oo: '.##.|#rr#|.##.',
  flat: '#####', dash: '###', frown: '..###..|.#...#.|#.....#', bigfrown: '.#####.|#.....#|#.....#', wavy: '.#..#..|#.##.#./#..#..#|.##.##.',
  zigzag: '#.#.#.#|.#.#.#./.#.#.#.|#.#.#.#', tongue: '#######|.#pppp.|..#ppp.|...pp..', cat: '#..#..#|.##.##.', pout: '.###.|#...#', smirk: '......#|.....##|#####..',
  teeth: '#######|#w#w#w#|#######', yawn: '..##..|.#rr#.|.#rr#.|..##../.####.|#rrrr#|#rppr#|#rppr#|.####.', drool: '#.....#|.#####b|......b|....../#.....#|.#####b|......b|......b',
  whistle: '.##.|#rr#|.##./.#.|#r#|.#.', kiss: '.##|#..|.##|#..|.##', gasp: '..###..|.#rrr#.|#rrrrr#|#rrrrr#|.#####.', tiny: '##', tinyo: '##|##',
  talk: '#####/.###.|#rrr#|.###./#####|#rrr#|.###./.###.|#rrr#|#ppp#|.###.', mumble: '###/.#.|#r#|.#./####', grit: '#######|#wkwkw#|#kwkwk#|#######/.......|#######|#wkwkw#|#######',
  lop: '....###|####...', munch: '.####.|#....#|.####./.####.|######|.####.', bubble: '..ccc..|.cw..c.|.c...c.|..ccc../...cc..|..c..c.|...cc..', sing: '.###.|#rrr#|#rpr#|.###./.####.|#rrrr#|.####.',
  sob: '.#####.|#rrrrr#|#rrbrr#|.#.#.#./.#####.|#rrrrr#|#.#.#.#', proud: '#.....#|#.....#|.#####.', nervous: '#.###.#|.#...#./.#.#.#.|#.#.#.#', blep: '#####|..pp.', fang: '#######|.w...w.',
  bigO: '..####..|.#rrrr#.|#rrrrrr#|#rrpprr#|.######.', chew: '.###.|#.#.#/#.#.#|.###.', stitch: '#.#.#.#', robot: '#######|#e#e#e#|#######/#######|#.e#e.#|#######',
};
export const MOUTH_IDS = [...Object.keys(MOUTHS), 'none'];

export function drawMouth(b: PixBuf, id: string, cx: number, y: number, t: number, dark: boolean) {
  const src = MOUTHS[id];
  if (!src) return;
  const fr = src.split('/');
  const f = fr[Math.floor(t * (id === 'talk' || id === 'mumble' ? 9 : 4)) % fr.length].split('|');
  const w = Math.max(...f.map((r) => r.length));
  const ink = dark ? 0xf4fff6 : INK;
  f.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') b.px(cx - Math.floor(w / 2) + i, y + j, ch === '#' ? ink : PAL[ch]); }));
}
