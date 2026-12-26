/** Physics Engine: gravitasi, lempar, pantul dinding, dan lantai multi-monitor. Semua berbasis delta time. */
export interface Rect { x: number; y: number; w: number; h: number }
export interface Body { x: number; y: number; vx: number; vy: number; air: boolean }
export const GRAVITY = 2400;

/** Area kerja (monitor) yang memuat titik; bila tidak ada, yang terdekat. */
export function areaAt(areas: Rect[], x: number, y: number): Rect {
  let best = areas[0], bd = Infinity;
  for (const r of areas) {
    const dx = Math.max(r.x - x, 0, x - (r.x + r.w)), dy = Math.max(r.y - y, 0, y - (r.y + r.h)), d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = r; }
  }
  return best;
}
/** Batas jalan horizontal: gabungan area yang bersinggungan sisi samping dan tumpang tindih vertikal. */
export function walkSpan(areas: Rect[], a: Rect, half: number): [number, number] {
  let lo = a.x, hi = a.x + a.w, grew = true;
  while (grew) {
    grew = false;
    for (const r of areas) {
      if (r.y >= a.y + a.h || r.y + r.h <= a.y) continue;
      if (Math.abs(r.x + r.w - lo) <= 2 && r.x < lo) { lo = r.x; grew = true; }
      if (Math.abs(r.x - hi) <= 2 && r.x + r.w > hi) { hi = r.x + r.w; grew = true; }
    }
  }
  return hi - lo < half * 2 ? [(lo + hi) / 2, (lo + hi) / 2] : [lo + half, hi - half];
}
/** Maju satu langkah. Mengembalikan kecepatan benturan saat mendarat, atau 0. */
export function stepBody(b: Body, dt: number, areas: Rect[], half: number): number {
  dt = Math.min(dt, 0.05);
  const a = areaAt(areas, b.x, b.y - 1), floor = a.y + a.h, [lo, hi] = walkSpan(areas, a, half);
  if (b.x < lo) { b.x = lo; b.vx = Math.abs(b.vx) * 0.5; } else if (b.x > hi) { b.x = hi; b.vx = -Math.abs(b.vx) * 0.5; }
  if (!b.air) {
    if (b.y < floor - 1) b.air = true; else { b.y = floor; return 0; }
  }
  b.vy += GRAVITY * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= Math.pow(0.4, dt);
  if (b.y >= floor) { const hit = b.vy; b.y = floor; b.vy = 0; b.vx = 0; b.air = false; return Math.max(1, hit); }
  return 0;
}
