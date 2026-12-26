/** Ruang virtual pixel art yang digambar prosedural; mengikuti jam perangkat (pagi, siang, senja, malam). */
import { drawText, mix, PixBuf, type RGB } from '../core/character/pixels';
import { mulberry } from '../core/behavior/fsm';

const SKY: [number, RGB, RGB][] = [[0, 0x141c3f, 0x2c3a6b], [5, 0x35406f, 0xd98a6a], [8, 0x8cc6ea, 0xd7eef5], [16, 0x7fb9e6, 0xe8e3c4], [18, 0x5a5a9a, 0xf0936a], [20, 0x1b2450, 0x3d4a80], [24, 0x141c3f, 0x2c3a6b]];
export const isNight = (hr: number) => hr < 5.5 || hr >= 18.5;
export function paintRoom(b: PixBuf, floorY: number, hr: number) {
  const W = b.w, H = b.h, night = isNight(hr), r = mulberry(7), n = (c: RGB) => (night ? mix(c, 0x1a2250, 0.42) : c);
  const wall = n(0xa9c3bd), wall2 = n(0x9fbab4), trim = n(0x5d7f86), wood = n(0xc08a5a), wood2 = n(0xb07c4f), dark = n(0x6b4a3a), ink = 0x26313a;
  b.rect(0, 0, W, floorY, wall); for (let x = 6; x < W; x += 14) b.rect(x, 0, 1, floorY, wall2);
  const base = floorY - 16; b.rect(0, base, W, 3, n(0xe6ece4)); b.rect(0, base + 3, W, 1, trim);
  b.rect(0, base + 4, W, H - base, wood); for (let y = base + 4, i = 0; y < H; y += 7, i++) { b.rect(0, y, W, 1, wood2); for (let x = (i % 2) * 22 + 8; x < W; x += 44) b.rect(x, y, 1, 7, wood2); }
  // jendela
  const ww = Math.min(58, Math.floor(W * 0.5)), wh = Math.min(50, Math.floor(base * 0.36)), wx = Math.floor(W * 0.5 - ww / 2), wy = Math.max(12, Math.floor(base * 0.2));
  let i = 0; while (i < SKY.length - 2 && hr >= SKY[i + 1][0]) i++; const [h0, a0, c0] = SKY[i], [h1, a1, c1] = SKY[i + 1], k = (hr - h0) / (h1 - h0), top = mix(a0, a1, k), bot = mix(c0, c1, k);
  b.rect(wx - 3, wy - 3, ww + 6, wh + 6, n(0xe6ece4)); for (let y = 0; y < wh; y++) b.rect(wx, wy + y, ww, 1, mix(top, bot, Math.floor((y / wh) * 6) / 6));
  if (night) { for (let s = 0; s < 16; s++) b.px(wx + 2 + r() * (ww - 4), wy + 2 + r() * wh * 0.6, 0xf4f1d0); b.rect(wx + ww - 16, wy + 6, 8, 8, 0xf4eec2); b.rect(wx + ww - 18, wy + 5, 6, 6, top); }
  else { const sx = wx + Math.floor(((hr - 5.5) / 13) * (ww - 10)), sy = wy + 4 + Math.floor(Math.abs((hr - 12) / 6.5) * wh * 0.4); b.rect(sx, sy, 8, 8, 0xffe08a); b.rect(sx + 1, sy - 1, 6, 10, 0xffe08a); b.rect(wx + 6, wy + 12, 14, 4, 0xf7fbfa); b.rect(wx + 9, wy + 10, 8, 2, 0xf7fbfa); }
  for (let x = 0; x < ww; x += 7) { const bh = 5 + Math.floor(r() * 12); b.rect(wx + x, wy + wh - bh, Math.min(6, ww - x), bh, mix(bot, 0x2c4a55, 0.6)); if (night) for (let y = 2; y < bh - 1; y += 3) if (r() < 0.6) b.px(wx + x + 2, wy + wh - bh + y, 0xffd98a); }
  b.rect(wx + ww / 2 - 1, wy, 2, wh, n(0xe6ece4)); b.rect(wx, wy + wh / 2, ww, 2, n(0xe6ece4)); b.rect(wx - 6, wy + wh + 3, ww + 12, 3, n(0xf6f8f2));
  // poster & rak
  if (wx > 44) { const px = Math.floor(wx / 2 - 14); b.rect(px, wy + 2, 28, 34, ink); b.rect(px + 1, wy + 3, 26, 32, n(0xf08a3c)); b.rect(px + 8, wy + 14, 12, 9, n(0xffd9b0)); b.rect(px + 11, wy + 17, 1, 3, ink); b.rect(px + 16, wy + 17, 1, 3, ink); drawText(b, 'HALO', px + 7, wy + 27, 0xffffff); }
  const shelf = (x: number, y: number, w: number) => { b.rect(x, y, w, 3, dark); b.rect(x + 3, y + 3, 2, 4, dark); b.rect(x + w - 5, y + 3, 2, 4, dark); let q = x + 2; while (q < x + w - 6) { const w2 = 2 + Math.floor(r() * 3), h = 8 + Math.floor(r() * 6); b.rect(q, y - h, w2, h, n([0xe8564a, 0x4a8df0, 0xffd24a, 0x4fbf67, 0x9a6bea][Math.floor(r() * 5)])); q += w2 + (r() < 0.2 ? 5 : 1); } };
  const rx = wx + ww + 14; if (W - rx > 30) { shelf(rx, wy + 16, Math.min(46, W - rx - 8)); shelf(rx, wy + 38, Math.min(46, W - rx - 8)); }
  // meja, tanaman, karpet
  const dx = Math.max(4, Math.floor(W * 0.06)); b.rect(dx, base - 22, 44, 3, dark); b.rect(dx + 3, base - 19, 3, 25, dark); b.rect(dx + 38, base - 19, 3, 25, dark);
  b.rect(dx + 12, base - 40, 22, 15, ink); b.rect(dx + 14, base - 38, 18, 11, night ? 0x58e07c : n(0x3557e0)); for (let y = 0; y < 3; y++) b.rect(dx + 16, base - 36 + y * 3, 6 + ((y * 5) % 9), 1, night ? 0x14402a : 0xdcebff); b.rect(dx + 21, base - 25, 4, 3, ink);
  const tx = W - 26; b.rect(tx, base - 6, 14, 12, n(0xd46a4a)); b.rect(tx - 1, base - 8, 16, 3, n(0xe07d5a)); for (const [ox, h, l] of [[2, 20, -6], [6, 28, 0], [10, 22, 6]]) for (let y = 0; y < h; y++) { const q = Math.round((l * y) / h); b.rect(tx + ox + q, base - 9 - y, y > h * 0.4 ? 4 : 1, 1, n(y % 4 ? 0x3f9a5a : 0x57b872)); }
  const cw = Math.min(W - 30, 110), cx = Math.floor((W - cw) / 2); b.rect(cx, floorY - 5, cw, 14, n(0x3557e0)); b.rect(cx + 3, floorY - 3, cw - 6, 10, n(0x5b78ee)); for (let x = cx + 8; x < cx + cw - 8; x += 8) b.rect(x, floorY + 1, 4, 2, n(0xdcebff));
  if (night) for (let y = 0; y < H; y++) for (let x = dx; x < dx + 60; x++) { const d = Math.hypot(x - dx - 23, y - base + 32); if (d < 34 && (x + y) % 2 === 0) b.px(x, y, 0x8affc0, 26); }
}
export class Room {
  readonly el = document.createElement('canvas'); private key = '';
  constructor(root: HTMLElement) { this.el.className = 'px room'; root.prepend(this.el); }
  paint(w: number, h: number, floor: number, scale: number, at = new Date()) {
    const W = Math.ceil(w / scale), H = Math.ceil(h / scale), hr = at.getHours() + at.getMinutes() / 60, k = `${W}|${H}|${floor}|${Math.floor(hr * 4)}`; if (k === this.key || W < 20 || H < 40) return; this.key = k;
    const b = new PixBuf(W, H); paintRoom(b, Math.round(floor / scale), hr); this.el.width = W; this.el.height = H; this.el.style.width = `${W * scale}px`; this.el.style.height = `${H * scale}px`;
    this.el.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(b.data), W, H), 0, 0);
  }
}
