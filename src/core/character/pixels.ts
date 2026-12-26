/** Rasterizer piksel murni (tanpa DOM) sehingga bisa diuji di Node dan dipakai di browser via ImageData. */
export type RGB = number; // 0xRRGGBB

export class PixBuf {
  readonly data: Uint8ClampedArray;
  constructor(readonly w: number, readonly h: number) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }
  clear() { this.data.fill(0); }
  px(x: number, y: number, c: RGB, a = 255) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, d = this.data;
    if (a >= 255 || d[i + 3] === 0) {
      d[i] = c >> 16; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; d[i + 3] = a;
    } else {
      const k = a / 255;
      d[i] = d[i] * (1 - k) + (c >> 16) * k;
      d[i + 1] = d[i + 1] * (1 - k) + ((c >> 8) & 255) * k;
      d[i + 2] = d[i + 2] * (1 - k) + (c & 255) * k;
      d[i + 3] = Math.max(d[i + 3], a);
    }
  }
  rect(x: number, y: number, w: number, h: number, c: RGB, a = 255) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c, a);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++)
      this.rect(x0 + ((x1 - x0) * i) / n - (t - 1) / 2, y0 + ((y1 - y0) * i) / n - (t - 1) / 2, t, t, c);
  }
  alpha(x: number, y: number) {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.data[(y * this.w + x) * 4 + 3];
  }
  /** Beri garis luar 1px di sekitar piksel yang terisi. */
  outline(c: RGB) {
    const marks: number[] = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.data[(y * this.w + x) * 4 + 3]) continue;
      if (this.alpha(x - 1, y) || this.alpha(x + 1, y) || this.alpha(x, y - 1) || this.alpha(x, y + 1)) marks.push(x, y);
    }
    for (let i = 0; i < marks.length; i += 2) this.px(marks[i], marks[i + 1], c);
  }
  /** Tempel buffer lain; (ox,oy) = titik jangkar di sumber yang jatuh di (x,y). Rotasi nearest-neighbour. */
  blit(src: PixBuf, x: number, y: number, ox: number, oy: number, rot = 0, flip = false) {
    const s = src.data;
    if (Math.abs(rot) < 0.01) {
      const X = Math.round(x), Y = Math.round(y);
      for (let j = 0; j < src.h; j++) for (let i = 0; i < src.w; i++) {
        const k = (j * src.w + i) * 4;
        if (s[k + 3]) this.px(X + (flip ? ox - i : i - ox), Y + j - oy, (s[k] << 16) | (s[k + 1] << 8) | s[k + 2], s[k + 3]);
      }
      return;
    }
    const cos = Math.cos(rot), sin = Math.sin(rot);
    const r = Math.ceil(Math.hypot(Math.max(ox, src.w - ox), Math.max(oy, src.h - oy)));
    const X = Math.round(x), Y = Math.round(y);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const u = i * cos + j * sin, v = -i * sin + j * cos;
      const sx = Math.round((flip ? -u : u) + ox), sy = Math.round(v + oy);
      if (sx < 0 || sy < 0 || sx >= src.w || sy >= src.h) continue;
      const k = (sy * src.w + sx) * 4;
      if (s[k + 3]) this.px(X + i, Y + j, (s[k] << 16) | (s[k + 1] << 8) | s[k + 2], s[k + 3]);
    }
  }
  hash(): number {
    let h = 2166136261;
    for (let i = 0; i < this.data.length; i++) h = Math.imul(h ^ this.data[i], 16777619);
    return h >>> 0;
  }
}

export const parseHex = (s: string): RGB => parseInt(s.replace('#', ''), 16) || 0;
export const mix = (a: RGB, b: RGB, k: number): RGB => {
  const f = (s: number) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return (f(16) << 16) | (f(8) << 8) | f(0);
};
export const luma = (c: RGB) => (0.299 * (c >> 16) + 0.587 * ((c >> 8) & 255) + 0.114 * (c & 255)) / 255;

/** Font piksel 3x5 orisinal: tiap digit oktal = satu baris 3 piksel. */
const FONT: Record<string, string> = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152',
  K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222',
  U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247',
  0: '75557', 1: '26227', 2: '61247', 3: '61216', 4: '55711', 5: '74616', 6: '34757', 7: '71122', 8: '75757', 9: '75716',
  '!': '22202', '?': '61202', '.': '00002', ',': '00024', "'": '22000', '-': '00700', '+': '02720', ':': '02020',
  '/': '11244', '<': '12421', '>': '42124', '(': '12221', ')': '42224', '=': '07070', _: '00007', '{': '32623', '}': '62326',
  '#': '57575', '%': '51245', '*': '52500', ';': '02024',
};
export const textWidth = (s: string) => Math.max(0, s.length * 4 - 1);
export function drawText(b: PixBuf, s: string, x: number, y: number, c: RGB) {
  for (const ch of s.toUpperCase()) {
    const g = FONT[ch];
    if (g) for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) if ((+g[r] >> (2 - k)) & 1) b.px(x + k, y + r, c);
    x += 4;
  }
}
