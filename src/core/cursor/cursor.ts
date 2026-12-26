/** Cursor Engine: hanya MEMBACA posisi pointer yang diberikan platform; tidak pernah mengubahnya. */
import type { CursorMode } from '../persistence/config';
export interface Pointer { x: number; y: number; speed: number; seen: boolean }
export class PointerTracker {
  readonly p: Pointer = { x: 0, y: 0, speed: 0, seen: false };
  private lt = 0;
  move(x: number, y: number, now: number) {
    const dt = Math.max(0.008, now - this.lt), d = this.p.seen ? Math.hypot(x - this.p.x, y - this.p.y) : 0;
    this.p.speed = this.p.speed * 0.6 + (Math.min(d / dt, 6000)) * 0.4; this.p.x = x; this.p.y = y; this.p.seen = true; this.lt = now;
  }
  decay(now: number) { if (now - this.lt > 0.12) this.p.speed *= 0.8; }
  /** waktu gerakan terakhir */ get last() { return this.lt; }
  leave() { this.p.seen = false; }
}
export function gaze(px: number, py: number, ex: number, ey: number): [number, number] {
  const dx = px - ex, dy = py - ey, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 90);
  return [(dx / d) * k, (dy / d) * k];
}
/** Permainan kursor tidak pernah berjalan saat pengguna bekerja. */
export const cursorPlayAllowed = (o: { focus: boolean; coding: boolean; fullscreen: boolean; mode: CursorMode }) =>
  !o.focus && !o.coding && !o.fullscreen && o.mode !== 'off' && o.mode !== 'roam';
