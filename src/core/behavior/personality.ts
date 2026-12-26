/** Kepribadian → pengali perilaku. Nilai 1 = netral. */
export interface Personality {
  label: string; desc: string;
  /** frekuensi aksi */ act: number; /** kesabaran */ patience: number; /** minat pada kursor */ cursor: number; /** kecenderungan sosial */ social: number;
  /** kerewelan suara */ voice: number; /** kebutuhan tidur */ sleep: number; /** kecepatan gerak */ pace: number;
  likes: Record<string, number>; topics: string[]; exprs: string[];
}
const p = (label: string, desc: string, n: [number, number, number, number, number, number, number], likes: Record<string, number>, topics: string[], exprs: string[]): Personality =>
  ({ label, desc, act: n[0], patience: n[1], cursor: n[2], social: n[3], voice: n[4], sleep: n[5], pace: n[6], likes, topics, exprs });
export const PERSONALITIES = {
  programmer: p('Programmer', 'Betah di depan laptop.', [1, 1.1, 0.9, 1, 0.9, 0.9, 1], { coding: 3, daily: 0.8 }, ['coding', 'bug', 'proyek'], ['focused', 'thinking', 'content']),
  gamer: p('Gamer', 'Selalu siap satu ronde lagi.', [1.2, 0.8, 1.4, 1.1, 1.2, 0.7, 1.2], { play: 3, gaming: 5 }, ['game', 'santai'], ['playful', 'excited', 'cool']),
  lazy: p('Lazy', 'Hemat energi, banyak rebahan.', [0.55, 1.4, 0.4, 0.8, 0.7, 2.2, 0.7], { rest: 4, move: 0.4, eat: 1.6 }, ['istirahat', 'makanan'], ['lazy', 'sleepy', 'cozy']),
  energetic: p('Energetic', 'Tidak bisa diam.', [1.7, 0.8, 1.4, 1.2, 1.3, 0.4, 1.4], { move: 3, play: 2, rest: 0.3 }, ['game', 'santai'], ['excited', 'cheerful', 'happy']),
  curious: p('Curious', 'Menyelidiki semuanya.', [1.2, 1, 1.8, 1, 1, 0.8, 1.1], { look: 4, read: 2 }, ['teknologi', 'proyek', 'cuaca'], ['curious', 'amazed', 'analyzing']),
  mischievous: p('Mischievous', 'Jahil tapi sayang.', [1.4, 0.7, 1.7, 1.3, 1.3, 0.7, 1.2], { play: 2, prank: 5 }, ['bug', 'game', 'pengguna'], ['mischief', 'teasing', 'silly']),
  artist: p('Artist', 'Melihat warna di mana-mana.', [1, 1, 0.8, 1, 0.9, 1, 0.9], { art: 5, music: 2 }, ['proyek', 'santai', 'cuaca'], ['inspired', 'daydream', 'starstruck']),
  robot: p('Robot', 'Presisi, sedikit kaku.', [0.9, 1.6, 0.8, 0.8, 1, 0.5, 0.9], { coding: 2.5, look: 1.5 }, ['teknologi', 'coding'], ['robotic', 'calculating', 'neutral']),
  shy: p('Shy', 'Pemalu, suka sembunyi.', [0.7, 1.2, 0.5, 0.6, 0.6, 1.1, 0.9], { hide: 5, read: 2 }, ['persahabatan', 'santai'], ['shy', 'nervous', 'content']),
  social: p('Social', 'Senang mengobrol.', [1.1, 0.7, 1.1, 2, 1.3, 0.9, 1], { talk: 3 }, ['persahabatan', 'santai', 'makanan', 'pengguna'], ['cheerful', 'greeting', 'happy']),
  perfectionist: p('Perfectionist', 'Semua harus rapi.', [0.9, 1.1, 0.7, 0.9, 0.8, 0.8, 1], { coding: 2, clean: 5 }, ['coding', 'proyek'], ['analyzing', 'skeptical', 'proud']),
  debugger: p('Debugger', 'Memburu bug sampai ketemu.', [1, 1.2, 0.9, 0.9, 0.9, 0.8, 1], { coding: 2.5, debug: 5 }, ['bug', 'coding'], ['debugging', 'suspicious', 'focused']),
  creative: p('Creative', 'Penuh ide aneh.', [1.2, 0.9, 1, 1.1, 1.1, 0.8, 1.1], { art: 3, music: 2, play: 1.4 }, ['proyek', 'teknologi', 'santai'], ['idea', 'inspired', 'daydream']),
  calm: p('Calm', 'Tenang dan sabar.', [0.65, 2, 0.6, 0.9, 0.6, 1.2, 0.8], { read: 3, rest: 2, look: 1.5 }, ['cuaca', 'istirahat', 'persahabatan'], ['zen', 'content', 'soft'].filter((e) => e !== 'soft')),
  dramatic: p('Dramatic', 'Semua hal adalah pertunjukan.', [1.3, 0.45, 1.2, 1.3, 1.5, 0.8, 1.1], { sulk: 3, move: 1.5, music: 2 }, ['pengguna', 'persahabatan', 'makanan'], ['heartbroken', 'triumphant', 'touched']),
};
export type PersonalityId = keyof typeof PERSONALITIES;
export const personality = (id: PersonalityId): Personality => PERSONALITIES[id];
