/** Audio Event Scheduler: menentukan apakah sebuah event boleh berbunyi dan sekeras apa. Tidak pernah dipanggil per frame. */
import type { Settings } from '../persistence/config';
import { SFX } from './sfx';
export class SfxGate {
  private last = new Map<string, number>(); private log: number[] = [];
  /** Kembalikan volume 0..1 (0 = jangan bunyikan). now dalam detik. user = akibat langsung aksi pengguna. */
  volume(id: string, s: Settings['sound'], now: number, user = false): number {
    const d = SFX[id]; if (!d || s.mute) return 0;
    if (s.quiet && d.prio < 2 && !user) return 0;
    if (now - (this.last.get(id) ?? -1e9) < d.cd / 1000) return 0;
    while (this.log.length && now - this.log[0] >= 60) this.log.shift();
    // sisakan ~25% jatah untuk suara penting agar langkah kaki tidak menghabiskannya
    if (!user && this.log.length >= s.maxPerMin * (d.prio === 0 ? 0.6 : d.prio === 1 ? 0.85 : 1)) return 0;
    const v = s.master * s[d.cat] * (s.quiet ? 0.45 : 1);
    if (v <= 0.001) return 0;
    this.last.set(id, now); this.log.push(now); return v;
  }
}
