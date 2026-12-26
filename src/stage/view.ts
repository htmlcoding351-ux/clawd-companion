/** Kanvas kecil untuk satu karakter; dipakai oleh panggung maupun pratinjau panel. */
import { PixBuf } from '../core/character/pixels';
import { CANVAS_H, CANVAS_W, renderCompanion, type RenderInput } from '../core/character/renderer';
import { sprite } from '../core/character/sprites';

const buf = new PixBuf(CANVAS_W, CANVAS_H);
export class SpriteCanvas {
  readonly el = document.createElement('canvas'); private ctx: CanvasRenderingContext2D; private img: ImageData;
  /** crop: [x, y, w, h] pada kanvas karakter */
  constructor(private crop: [number, number, number, number] = [0, 0, CANVAS_W, CANVAS_H]) {
    this.el.width = crop[2]; this.el.height = crop[3]; this.el.className = 'px';
    this.ctx = this.el.getContext('2d')!; this.img = new ImageData(buf.data as Uint8ClampedArray<ArrayBuffer>, CANVAS_W, CANVAS_H);
  }
  draw(r: RenderInput) { buf.clear(); renderCompanion(buf, r); this.ctx.clearRect(0, 0, this.crop[2], this.crop[3]); this.ctx.putImageData(this.img, -this.crop[0], -this.crop[1]); }
}
export function spriteEl(id: string, scale: number): HTMLCanvasElement {
  const s = sprite(id)[0], c = document.createElement('canvas'); c.width = s.w; c.height = s.h; c.className = 'px'; c.style.width = `${s.w * scale}px`;
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(s.data), s.w, s.h), 0, 0); return c;
}
