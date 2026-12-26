/**
 * SFX orisinal: seluruh suara disintesis dari definisi di bawah ini (tanpa sampel pihak ketiga).
 * Sintesis murni → bisa diuji di Node, diekspor ke WAV, dan di-cache sebagai AudioBuffer di aplikasi.
 */
export type SfxCat = 'character' | 'animation' | 'coding' | 'interaction';
/** [gelombang, f0, f1, mulai(ms), durasi(ms), volume, vibrato?(Hz)] */
type Voice = [w: 'sq' | 'tr' | 'sa' | 'si' | 'no', f0: number, f1: number, at: number, d: number, g: number, vib?: number];
export interface SfxDef { cat: SfxCat; label: string; cd: number; prio: number; v: Voice[] }
const D = (cat: SfxCat, label: string, v: Voice[], cd = 300, prio = 1): SfxDef => ({ cat, label, cd, prio, v });
const arp = (w: Voice[0], notes: number[], step: number, d: number, g: number): Voice[] => notes.map((f, i) => [w, f, f, i * step, d, g]);

export const SFX: Record<string, SfxDef> = {
  // karakter
  greet: D('character', 'Menyapa', [['tr', 520, 780, 0, 90, 0.5], ['tr', 780, 1040, 110, 130, 0.5]], 1500, 2),
  laugh: D('character', 'Tertawa', [0, 95, 190, 285].map((t, i): Voice => ['tr', 900 - i * 70, 640 - i * 50, t, 70, 0.45]), 1200),
  surprise: D('character', 'Kaget', [['sq', 420, 1300, 0, 130, 0.3], ['tr', 1300, 1200, 130, 90, 0.4]], 900, 2),
  confused: D('character', 'Bingung', [['tr', 480, 380, 0, 140, 0.45], ['tr', 420, 620, 180, 200, 0.45, 9]], 1500),
  angry: D('character', 'Marah', [['sa', 190, 130, 0, 180, 0.3, 26], ['sa', 170, 110, 200, 220, 0.3, 26]], 2500),
  hmph: D('character', 'Hmph!', [['sa', 260, 150, 0, 160, 0.28, 18], ['no', 900, 500, 40, 110, 0.12]], 2500),
  sleepy: D('character', 'Mengantuk', [['si', 420, 240, 0, 480, 0.4, 5]], 4000),
  yawn: D('character', 'Menguap', [['tr', 340, 620, 0, 300, 0.35, 5], ['tr', 620, 220, 300, 520, 0.35, 5]], 4000),
  cry: D('character', 'Menangis kartun', [['tr', 760, 520, 0, 230, 0.4, 14], ['tr', 700, 440, 270, 330, 0.4, 14]], 3000),
  celebrate: D('character', 'Merayakan', [...arp('sq', [523, 659, 784, 1047], 80, 90, 0.22), ['tr', 1047, 1047, 330, 260, 0.35, 8]], 1500, 2),
  think: D('character', 'Berpikir', [['si', 520, 540, 0, 90, 0.4], ['si', 460, 470, 160, 110, 0.4]], 3000),
  chat: D('character', 'Mengobrol', [['tr', 620, 720, 0, 55, 0.35], ['tr', 560, 520, 70, 55, 0.35], ['tr', 680, 600, 140, 70, 0.35]], 260),
  whisper: D('character', 'Berbisik', [['no', 3200, 2600, 0, 70, 0.12], ['no', 2800, 3400, 100, 90, 0.12]], 700),
  whistle: D('character', 'Bersiul', [['si', 1250, 1500, 0, 180, 0.28, 7], ['si', 1500, 1120, 210, 260, 0.28, 7]], 3500),
  sing: D('character', 'Bernyanyi', [['tr', 523, 523, 0, 160, 0.35, 6], ['tr', 659, 659, 170, 160, 0.35, 6], ['tr', 587, 587, 340, 240, 0.35, 6]], 1200),
  sneeze: D('character', 'Bersin', [['no', 2600, 700, 0, 190, 0.35], ['sq', 900, 300, 0, 110, 0.2]], 2000),
  effort: D('character', 'Mengejan', [['sa', 220, 280, 0, 170, 0.22, 22]], 1200),
  call: D('character', 'Memanggil teman', [['tr', 700, 700, 0, 120, 0.45], ['tr', 940, 900, 140, 210, 0.45, 7]], 700, 2),
  blip: D('character', 'Suku kata', [['tr', 640, 600, 0, 45, 0.35]], 40),
  // gerakan
  step: D('animation', 'Berjalan', [['no', 1400, 500, 0, 26, 0.13], ['si', 170, 110, 0, 34, 0.2]], 150, 0),
  hop: D('animation', 'Lompat kecil', [['si', 330, 520, 0, 80, 0.3]], 240, 0),
  jump: D('animation', 'Melompat', [['sq', 260, 760, 0, 150, 0.2]], 250),
  land: D('animation', 'Mendarat', [['si', 190, 70, 0, 110, 0.55], ['no', 900, 200, 0, 70, 0.2]], 250),
  slip: D('animation', 'Terpeleset kartun', [['si', 1500, 320, 0, 380, 0.35, 12]], 900),
  whoosh: D('animation', 'Wus', [['no', 500, 2800, 0, 110, 0.14], ['no', 2800, 400, 110, 140, 0.14]], 350, 0),
  thud: D('animation', 'Gedebuk', [['si', 150, 60, 0, 120, 0.5], ['no', 500, 150, 0, 50, 0.18]], 250),
  stomp: D('animation', 'Hentakan kaki', [['si', 130, 50, 0, 140, 0.6], ['sq', 90, 60, 0, 60, 0.15]], 300),
  pop: D('animation', 'Pop', [['si', 380, 980, 0, 60, 0.4]], 200, 0),
  bounce: D('animation', 'Bola memantul', [['si', 260, 420, 0, 90, 0.4]], 350, 0),
  sweep: D('animation', 'Menyapu', [['no', 2200, 3600, 0, 180, 0.1]], 450, 0),
  skate: D('animation', 'Roda skateboard', [['no', 420, 380, 0, 420, 0.12], ['sq', 80, 84, 0, 420, 0.05]], 900, 0),
  rain: D('animation', 'Hujan', [['no', 5200, 4800, 0, 900, 0.06]], 2000, 0),
  wind: D('animation', 'Angin', [['no', 600, 1300, 0, 700, 0.09], ['no', 1300, 500, 700, 600, 0.08]], 2500, 0),
  tick: D('animation', 'Tik', [['sq', 1900, 1700, 0, 18, 0.2]], 140, 0),
  // coding
  laptop_open: D('coding', 'Membuka laptop', [['no', 1800, 900, 0, 40, 0.16], ['si', 420, 640, 40, 110, 0.35]], 500),
  laptop_close: D('coding', 'Menutup laptop', [['si', 560, 300, 0, 90, 0.35], ['no', 1200, 300, 80, 60, 0.25]], 500),
  boot: D('coding', 'Laptop menyala', [...arp('si', [392, 523, 784], 90, 160, 0.35)], 800),
  key: D('coding', 'Ketikan', [['no', 3200, 1800, 0, 22, 0.16], ['sq', 1200, 900, 0, 12, 0.06]], 90, 0),
  keys: D('coding', 'Ketikan cepat', [0, 62, 118, 190].map((t, i): Voice => ['no', 3000 + i * 240, 1700, t, 20, 0.15]), 260, 0),
  enter: D('coding', 'Tekan Enter', [['no', 1700, 700, 0, 45, 0.28], ['si', 300, 180, 0, 60, 0.35]], 300),
  terminal: D('coding', 'Notifikasi terminal', [['sq', 880, 880, 0, 60, 0.2], ['sq', 1175, 1175, 75, 80, 0.2]], 700),
  loading: D('coding', 'Loading', [0, 140, 280].map((t, i): Voice => ['si', 420 + i * 90, 420 + i * 90, t, 80, 0.25]), 2200, 0),
  compile_ok: D('coding', 'Compile berhasil', [...arp('tr', [659, 784, 988], 75, 95, 0.4), ['tr', 1319, 1319, 225, 220, 0.4]], 1200, 3),
  compile_fail: D('coding', 'Compile gagal', [['sq', 330, 320, 0, 150, 0.2], ['sq', 247, 233, 170, 300, 0.2]], 1200, 3),
  bug_found: D('coding', 'Bug ditemukan', [['sq', 700, 1400, 0, 60, 0.2], ['tr', 1400, 1400, 90, 60, 0.4], ['tr', 1760, 1760, 165, 130, 0.4]], 1000, 2),
  fix: D('coding', 'Bug diperbaiki', [['si', 300, 200, 0, 50, 0.4], ...arp('tr', [784, 1175], 90, 110, 0.4).map(([w, a, b, t, d, g]): Voice => [w, a, b, t + 70, d, g])], 600, 2),
  deploy_ok: D('coding', 'Deploy berhasil', [...arp('sq', [523, 523, 784, 1047], 95, 85, 0.18), ['tr', 1319, 1319, 390, 340, 0.4, 7]], 1500, 3),
  deploy_fail: D('coding', 'Deploy gagal', [['tr', 440, 415, 0, 170, 0.35], ['tr', 392, 370, 190, 170, 0.35], ['tr', 330, 200, 380, 420, 0.35, 8]], 1500, 3),
  error: D('coding', 'Error', [['sq', 210, 200, 0, 110, 0.22], ['sq', 210, 200, 150, 160, 0.22]], 1000, 2),
  rocket: D('coding', 'Roket deploy', [['no', 300, 2400, 0, 850, 0.22], ['sa', 60, 160, 0, 800, 0.12]], 2500),
  write: D('coding', 'Menulis', [0, 90, 170].map((t, i): Voice => ['no', 4200 - i * 500, 3400, t, 60, 0.09]), 500, 0),
  // interaksi
  pickup: D('interaction', 'Diangkat', [['si', 300, 900, 0, 170, 0.45]], 300, 3),
  release: D('interaction', 'Dilepaskan', [['si', 950, 280, 0, 210, 0.4]], 300, 3),
  touch: D('interaction', 'Disentuh', [['si', 620, 880, 0, 90, 0.4]], 250, 2),
  boop: D('interaction', 'Boop', [['si', 480, 340, 0, 90, 0.5]], 220, 3),
  cursor: D('interaction', 'Menemukan kursor', [['tr', 880, 1320, 0, 70, 0.4], ['tr', 1320, 1760, 85, 80, 0.4]], 2500, 2),
  chase: D('interaction', 'Mengejar kursor', [...arp('sq', [440, 554, 659, 880], 55, 50, 0.18)], 4000, 2),
  gift: D('interaction', 'Mendapat hadiah', [...arp('tr', [784, 988, 1175, 1568], 70, 120, 0.38)], 1200, 2),
  friend: D('interaction', 'Menyapa teman', [['tr', 660, 880, 0, 80, 0.45], ['tr', 880, 880, 100, 60, 0.45], ['tr', 1100, 1200, 175, 110, 0.45]], 1500, 2),
  play: D('interaction', 'Bermain bersama', [...arp('tr', [587, 740, 880, 740], 80, 80, 0.38)], 2000),
  message: D('interaction', 'Menerima pesan', [['si', 1047, 1047, 0, 110, 0.4], ['si', 1397, 1397, 120, 190, 0.4]], 1200, 2),
  highfive: D('interaction', 'Tos', [['no', 2600, 900, 0, 70, 0.4], ['si', 500, 900, 30, 90, 0.35]], 400, 2),
  throw: D('interaction', 'Melempar', [['no', 700, 2400, 0, 130, 0.13], ['si', 380, 760, 0, 130, 0.25]], 300),
  catch: D('interaction', 'Menangkap', [['si', 520, 260, 0, 60, 0.45], ['no', 1300, 600, 0, 40, 0.2]], 300),
  // benda
  page: D('animation', 'Balik halaman', [['no', 2400, 4200, 0, 130, 0.12]], 500, 0),
  sip: D('animation', 'Menyeruput', [['si', 300, 520, 0, 110, 0.25, 30], ['no', 900, 1700, 0, 120, 0.06]], 400, 0),
  slurp: D('animation', 'Seruput mi', [['no', 700, 2600, 0, 260, 0.12], ['si', 260, 620, 0, 260, 0.2, 24]], 700, 0),
  munch: D('animation', 'Kunyah', [['no', 1500, 700, 0, 45, 0.22], ['no', 1300, 600, 90, 45, 0.18]], 300, 0),
  camera: D('animation', 'Jepret', [['no', 5000, 2500, 0, 25, 0.35], ['no', 3000, 1500, 60, 35, 0.28]], 700),
  rustle: D('animation', 'Kresek', [0, 70, 150].map((t): Voice => ['no', 3000, 5000, t, 45, 0.13]), 500, 0),
  birthday: D('animation', 'Terompet pesta', [['sa', 420, 700, 0, 330, 0.2, 18], ...arp('tr', [784, 988, 1319], 90, 110, 0.35).map(([w, a, b, t, d, g]): Voice => [w, a, b, t + 340, d, g])], 2500, 2),
  game: D('animation', 'Bunyi game', [...arp('sq', [988, 740, 1319], 60, 45, 0.12)], 900, 0),
  strum: D('animation', 'Petik gitar', [0, 18, 36, 54].map((t, i): Voice => ['tr', [196, 247, 294, 392][i], [196, 247, 294, 392][i], t, 380, 0.2]), 500, 0),
  magic: D('animation', 'Sulap', [...arp('si', [1047, 1319, 1568, 2093, 2637], 45, 130, 0.25)], 1200),
  quack: D('animation', 'Kwek', [['sa', 520, 330, 0, 120, 0.28, 40]], 900),
  pour: D('animation', 'Menuang air', [['si', 500, 900, 0, 420, 0.12, 22], ['no', 2200, 3000, 0, 420, 0.06]], 1200, 0),
  splash: D('animation', 'Cipratan', [['no', 3400, 800, 0, 260, 0.25], ['si', 700, 300, 0, 130, 0.25]], 1000),
};
export const SFX_IDS = Object.keys(SFX);
export const RATE = 22050;

const osc = (w: Voice[0], p: number, n: () => number) => {
  const f = p - Math.floor(p);
  return w === 'si' ? Math.sin(6.28318 * f) : w === 'sq' ? (f < 0.5 ? 1 : -1) : w === 'tr' ? 4 * Math.abs(f - 0.5) - 1 : w === 'sa' ? 2 * f - 1 : n();
};
/** Render deterministik ke PCM mono. pitch mengalikan frekuensi (timbre per karakter). */
export function synth(id: string, pitch = 1, timbre?: 'tr' | 'sq' | 'si' | 'sa'): Float32Array {
  const def = SFX[id];
  if (!def) throw new Error(`SFX tidak dikenal: ${id}`);
  const len = Math.max(...def.v.map((v) => v[3] + v[4])) + 15;
  const out = new Float32Array(Math.ceil((len / 1000) * RATE));
  let seed = 1; for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const noise = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2147483648 - 1; };
  for (const [w0, f0, f1, at, d, g, vib] of def.v) {
    const w = w0 !== 'no' && timbre && def.cat === 'character' ? timbre : w0;
    const s0 = Math.floor((at / 1000) * RATE), n = Math.floor((d / 1000) * RATE);
    let ph = 0, hold = 0, hp = 0;
    for (let i = 0; i < n && s0 + i < out.length; i++) {
      const k = i / n, f = (f0 + (f1 - f0) * k) * (w === 'no' ? 1 : pitch) * (vib ? 1 + 0.05 * Math.sin((6.28318 * vib * i) / RATE) : 1);
      ph += f / RATE;
      let s: number;
      if (w === 'no') { hp += (f * 2) / RATE; if (hp >= 1) { hp -= Math.floor(hp); hold = noise(); } s = hold; } else s = osc(w, ph, noise);
      const env = Math.min(1, i / 60) * Math.pow(1 - k, 1.3);
      out[s0 + i] += s * g * env * (w === 'sq' ? 0.7 : 1);
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * 1.2) * 0.8;
  return out;
}
export function toWav(pcm: Float32Array): Uint8Array {
  const b = new DataView(new ArrayBuffer(44 + pcm.length * 2)), s = (o: number, t: string) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); b.setUint32(4, 36 + pcm.length * 2, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, RATE, true); b.setUint32(28, RATE * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, pcm.length * 2, true);
  pcm.forEach((v, i) => b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true));
  return new Uint8Array(b.buffer);
}
