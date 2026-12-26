/** Finite State Machine + Priority Queue + cooldown + pemilihan acak berbobot. */
export type State = 'IDLE' | 'WALK' | 'WATCH_CURSOR' | 'FOLLOW_CURSOR' | 'CHASE_CURSOR' | 'AVOID_CURSOR' | 'PLAY' | 'DRAGGED' | 'DROPPED' | 'CODING' | 'THINKING' | 'DEBUGGING' | 'READING' | 'TALKING' | 'SOCIALIZING' | 'BORED' | 'ANGRY' | 'SLEEPING' | 'RESTING';
export const PRIO = { ambient: 10, sulk: 30, cursor: 40, scene: 50, coding: 60, user: 80, drop: 90, drag: 100 } as const;

/** Transisi yang dilarang; selain ini ditentukan oleh prioritas. */
export function canEnter(from: State, to: State): boolean {
  if (from === 'DRAGGED') return to === 'DROPPED' || to === 'DRAGGED';
  if (from === 'SLEEPING') return to !== 'WATCH_CURSOR';
  return true;
}
export interface Queued { prio: number; expires: number }
export class PriorityQueue<T extends Queued> {
  private q: T[] = [];
  push(t: T) { let i = this.q.length; while (i > 0 && this.q[i - 1].prio < t.prio) i--; this.q.splice(i, 0, t); if (this.q.length > 12) this.q.length = 12; }
  peek(now: number): T | undefined { while (this.q.length && this.q[0].expires < now) this.q.shift(); return this.q[0]; }
  pop(now: number): T | undefined { return this.peek(now) ? this.q.shift() : undefined; }
  clear() { this.q.length = 0; }
  get size() { return this.q.length; }
}
export class Cooldowns {
  private m = new Map<string, number>();
  ready(k: string, now: number) { return (this.m.get(k) ?? -1) <= now; }
  set(k: string, now: number, sec: number) { this.m.set(k, now + sec); }
}
export type Rng = () => number;
export const mulberry = (seed: number): Rng => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const pick = <T>(r: Rng, l: readonly T[]): T => l[Math.min(l.length - 1, Math.floor(r() * l.length))];
export function weighted<T>(r: Rng, l: readonly T[], w: (t: T) => number): T | undefined {
  const ws = l.map((x) => Math.max(0, w(x))), sum = ws.reduce((a, b) => a + b, 0);
  if (sum <= 0) return undefined;
  let k = r() * sum;
  for (let i = 0; i < l.length; i++) { k -= ws[i]; if (k < 0) return l[i]; }
  return l[l.length - 1];
}
