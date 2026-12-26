/** Audio Engine: SFX disintesis sekali, di-cache sebagai AudioBuffer, dan hanya dibunyikan oleh event animasi. */
import { SfxGate } from '../core/audio/gate';
import { RATE, SFX, synth } from '../core/audio/sfx';
import { personality } from '../core/behavior/personality';
import type { CompanionCfg, Settings } from '../core/persistence/config';

export class AudioPlayer {
  private ctx: AudioContext | null = null; private cache = new Map<string, AudioBuffer>(); private gate = new SfxGate(); private idle = 0;
  played = 0;
  constructor(private s: () => Settings['sound']) {}
  /** Dipanggil dari gestur pengguna: beberapa WebView menahan audio sampai ada sentuhan. */
  unlock() { if (this.ctx?.state === 'suspended') void this.ctx.resume(); }
  private buf(id: string, pitch: number, timbre?: CompanionCfg['voice']['timbre']) {
    const k = `${id}|${pitch.toFixed(2)}|${timbre ?? ''}`; let b = this.cache.get(k);
    if (!b) { const pcm = synth(id, pitch, timbre); b = this.ctx!.createBuffer(1, pcm.length, RATE); b.getChannelData(0).set(pcm); if (this.cache.size > 300) this.cache.delete(this.cache.keys().next().value!); this.cache.set(k, b); }
    return b;
  }
  play(id: string, who?: CompanionCfg, pan = 0, user = false) {
    const d = SFX[id]; if (!d) return;
    if (who && !user && d.cat === 'character' && Math.random() > personality(who.personality).voice) return;
    const v = this.gate.volume(id, this.s(), performance.now() / 1000, user) * (who && d.cat === 'character' ? who.voice.volume : 1);
    if (v <= 0) return;
    try {
      this.ctx ??= new AudioContext({ latencyHint: 'interactive' }); if (this.ctx.state !== 'running') void this.ctx.resume();
      const c = this.ctx, b = this.buf(id, who && d.cat !== 'coding' ? who.voice.pitch : 1, who?.voice.timbre), n = id === 'chat' ? 3 + Math.floor(Math.random() * 3) : 1;
      for (let i = 0; i < n; i++) {
        const src = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner();
        src.buffer = b; src.playbackRate.value = 0.94 + Math.random() * 0.12 + (n > 1 ? (Math.random() - 0.4) * 0.35 : 0); g.gain.value = v * 0.6; p.pan.value = Math.max(-0.7, Math.min(0.7, pan));
        src.connect(g).connect(p).connect(c.destination); src.start(c.currentTime + i * 0.085);
      }
      this.played++;
      clearTimeout(this.idle); this.idle = window.setTimeout(() => void c.suspend(), 15000);
    } catch { /* perangkat tanpa audio */ }
  }
}
