/**
 * Bahasa mini untuk kanal animasi:
 *   5                     konstan
 *   "0:0 .5:-8 1:0"       keyframe (waktu 0..1 : nilai), transisi smoothstep; akhiran "!" = loncat tanpa interpolasi
 *   "~amp,siklus,off,ph"  sinus:  off + amp*sin(2π(siklus*u+ph))
 *   "^amp,siklus,off,ph"  |sinus| (pantulan)
 */
export type Track = number | string;
export type Curve = (u: number) => number;
const cache = new Map<string, Curve>();

export function curve(tr: Track): Curve {
  if (typeof tr === 'number') return () => tr;
  const hit = cache.get(tr);
  if (hit) return hit;
  let f: Curve;
  if (tr[0] === '~' || tr[0] === '^') {
    const [a, c = 1, o = 0, p = 0] = tr.slice(1).split(',').map(Number);
    if ([a, c, o, p].some(Number.isNaN)) throw new Error(`Track tidak valid: ${tr}`);
    f = tr[0] === '~' ? (u) => o + a * Math.sin(2 * Math.PI * (c * u + p)) : (u) => o + a * Math.abs(Math.sin(Math.PI * (c * u + p)));
  } else {
    const ks = tr.trim().split(/\s+/).map((k) => {
      const step = k.endsWith('!');
      const [t, v] = (step ? k.slice(0, -1) : k).split(':').map(Number);
      if (Number.isNaN(t) || Number.isNaN(v)) throw new Error(`Track tidak valid: ${tr}`);
      return { t, v, step };
    });
    f = (u) => {
      if (u <= ks[0].t) return ks[0].v;
      for (let i = 1; i < ks.length; i++) if (u < ks[i].t) {
        const a = ks[i - 1], b = ks[i];
        if (b.step) return a.v;
        const k = (u - a.t) / (b.t - a.t);
        return a.v + (b.v - a.v) * k * k * (3 - 2 * k);
      }
      return ks[ks.length - 1].v;
    };
  }
  cache.set(tr, f);
  return f;
}
