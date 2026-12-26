/** Relationship System sederhana: keakraban 0..100 per pasangan + preferensi aktivitas. */
import type { Runtime } from '../persistence/config';
export const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
export const LEVELS: [number, string][] = [[85, 'Sahabat'], [60, 'Teman dekat'], [35, 'Teman'], [15, 'Kenalan'], [0, 'Baru kenal']];
export const levelOf = (a: number) => LEVELS.find(([m]) => a >= m)![1];
export class Relations {
  constructor(public rt: Runtime) {}
  get(a: string, b: string) { return this.rt.relations[pairKey(a, b)] ?? { a: 20, n: 0, likes: {} }; }
  affinity(a: string, b: string) { return this.get(a, b).a; }
  /** Makin akrab makin lambat naik; aktivitas yang sering dilakukan jadi favorit. */
  bump(a: string, b: string, activity: string, amount = 3) {
    const k = pairKey(a, b), r = (this.rt.relations[k] ??= { a: 20, n: 0, likes: {} });
    r.a = Math.min(100, Math.max(0, r.a + amount * (1 - r.a / 130))); r.n++; r.likes[activity] = (r.likes[activity] ?? 0) + 1;
  }
  preference(a: string, b: string, activity: string) { const r = this.get(a, b); return 1 + Math.min(1, (r.likes[activity] ?? 0) * 0.08); }
  favorite(a: string, b: string) { return Object.entries(this.get(a, b).likes).sort((x, y) => y[1] - x[1])[0]?.[0]; }
  forget(id: string) { for (const k of Object.keys(this.rt.relations)) if (k.split('|').includes(id)) delete this.rt.relations[k]; }
}
