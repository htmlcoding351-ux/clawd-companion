/** Pesan antara engine (overlay/ruang) dan panel. */
import type { CodingStatus, Presence } from '../core/coding/status';
export type Cmd =
  | { t: 'pause'; on: boolean } | { t: 'perform'; id: string; anim: string; expr?: string; ms?: number } | { t: 'scene'; id?: string } | { t: 'chat'; topic?: string }
  | { t: 'status'; s: CodingStatus } | { t: 'forget' } | { t: 'aiChanged' } | { t: 'hello' } | { t: 'stop' };
export interface ActorState { id: string; name: string; activity: string; expr: string; mood: number; energy: number; stage: number }
export interface HostState {
  paused: boolean; status: CodingStatus; presence: Presence; scene: string; quiet: boolean; actors: ActorState[]; fps: number; ms: number; caught: number;
  relations: { a: string; b: string; v: number; level: string; n: number; fav?: string }[]; log: { who: string; text: string }[]; note: string; sleepingLoop: boolean; coreMs?: number;
}
