/**
 * Social Engine (data): adegan multi-karakter. Satu beat = aksi serentak; beat selesai saat semua aktornya selesai.
 * Notasi: "A:animasi*ms@ekspresi>Dialog satu/Dialog dua"  ("*" sebagai aktor = semua yang belum disebut)
 */
import { pick, type Rng } from '../behavior/fsm';
import type { Role } from '../persistence/config';

export interface Beat { acts: string[]; /** pindah bersama sejauh n satuan jarak */ move?: number; gait?: string; /** lempar benda: [sprite, dari, ke] */ item?: [string, number, number]; run?: 'rps' | 'chase' }
export interface SceneDef { id: string; label: string; kind: 'social' | 'collab'; min: number; max: number; w: number; gain: number; cast?: Role[][]; energy?: number; build: (r: Rng, n: number) => (string | Beat)[] }
const b = (...acts: string[]): Beat => ({ acts });
const S = (id: string, label: string, w: number, build: SceneDef['build'], o: Partial<SceneDef> = {}): SceneDef => ({ id, label, kind: 'social', min: 2, max: 2, w, gain: 3, build, ...o });
const C = (id: string, label: string, cast: Role[][], build: SceneDef['build'], o: Partial<SceneDef> = {}): SceneDef => ({ id, label, kind: 'collab', min: 2, max: 4, w: 1, gain: 4, cast, build, ...o });

const boot = [b('A:laptop_take', '*:laptop_take'), b('A:laptop_open', '*:laptop_open'), b('A:laptop_on', '*:laptop_on')];
/** Hasil compile/tes/deploy: sukses → rayakan, gagal → diskusi, debug, coba lagi. */
const outcome = (r: Rng, okAnim = 'compile_ok', failAnim = 'compile_fail', ok2 = 'Berhasil!/Lolos semua!/Hijau!'): Beat[] => {
  const win = [b(`*:${okAnim}`, `A:${okAnim}>${ok2}`), b('A:highfive@cheerful', 'B:highfive@cheerful', '*:cheer'), b('*:sign_success@triumphant', 'B:cheer@excited>Kerja bagus!/Mantap!/Tim terbaik!')];
  if (r() < 0.6) return win;
  return [
    b(`*:${failAnim}`, `A:${failAnim}>Yah, gagal./Merah lagi.`), b('A:scratch@confused>Kok bisa, ya?/Padahal tadi jalan.', 'B:chat@thinking>Coba lihat log-nya./Pelan-pelan, kita telusuri.', '*:listen'),
    b('B:debug*3200@debugging', 'A:read_code*3200@reviewing', '*:debug*3200'), b('B:bug_found@bugfound>Ini dia!/Ketemu!', 'A:clap@amazed', '*:lookaround@curious'),
    b('A:bug_fix@focused', 'B:nod@understanding', '*:type_slow*1600'), b('*:compile_wait*2400@hopeful', 'A:press_enter>Jalankan lagi./Percobaan kedua.'), ...win,
  ];
};

export const SCENES: SceneDef[] = [
  S('greet', 'Saling menyapa', 3, () => [b('A:greet>Hai!/Halo!/Eh, ketemu lagi!', 'B:lookaround*900@seefriend'), b('B:greet>Halo juga!/Haiii!/Yo!', 'A:nod@cheerful')]),
  S('walk', 'Berjalan bersama', 2, (r) => [b('A:chat>Jalan-jalan, yuk./Keliling sebentar?', 'B:nod@cheerful'), { acts: [], move: r() < 0.5 ? -4 : 4, gait: 'walk' }, b('A:stretch@content', 'B:stretch@content>Segar!/Enak, ya.')]),
  S('tag', 'Kejar-kejaran', 2, () => [b('A:tag>Kena! Kamu jaga!/Kejar aku!', 'B:startle_jump@startled'), { acts: [], run: 'chase' }, b('B:tag>Kena!/Gantian!', 'A:laugh_together'), b('*:puff_rest*2400@exhausted', 'A:puff_rest*2400@exhausted>Capek.../Hah... hah...')], { energy: -12 }),
  S('jump', 'Melompat bersama', 1.6, () => [b('A:call_friend>Lompat bareng!/Satu, dua...', 'B:nod@excited'), b('*:jump_pair*3200@playing', 'A:jump_pair*3200@playing')], { max: 4 }),
  S('dance', 'Menari bersama', 2, (r) => [b('A:headbob*1600@cool>Musiknya enak./Ayo joget!', '*:headbob*1600@listening'), pick(r, [b('*:dance_pair*5600', 'A:dance_pair*5600'), b('*:disco*4000', 'A:dance*4000'), b('*:shuffle*4500', 'A:shuffle*4500')]), b('*:pose@cool', 'A:pose@cool')], { max: 6 }),
  S('read', 'Membaca bersama', 1.6, () => [b('A:chat>Baca bareng, yuk./Buku ini bagus.', 'B:nod@curious'), b('A:read_together*5600', 'B:read_book*5600@listening'), b('B:chat@amazed>Wah, plot twist!/Halaman ini seru.', 'A:laugh_together')]),
  S('swapbook', 'Bertukar buku', 1.2, () => [b('A:chat>Tukar buku?/Aku sudah selesai baca.', 'B:nod@hopeful'), b('A:exchange_book', 'B:exchange_book'), b('A:read_book*3000@curious', 'B:read_book*3000@amazed'), b('B:bow@grateful>Terima kasih!/Nanti kukembalikan.', 'A:nod@happy')]),
  S('gift', 'Memberi hadiah', 1.3, () => [b('A:give_gift>Ini buat kamu./Kejutan!', 'B:lookaround*1700@surprised'), { acts: ['A:throw@shy', 'B:catch@receive'], item: ['gift', 0, 1] }, b('B:open_gift', 'A:clap@hopeful'), b('B:hug>Makasih banyak!/Aku suka!', 'A:hug@touched')], { gain: 6 }),
  S('ball', 'Bermain bola', 2, () => [b('A:chat@wantplay>Main bola!/Tangkap, ya!', 'B:hop*1000@excited'), ...[0, 1, 2, 3].map((i): Beat => ({ acts: i % 2 ? ['B:throw', 'A:catch'] : ['A:throw', 'B:catch'], item: ['ball', i % 2, 1 - (i % 2)] })), b('A:cheer@playing>Seru!/Sekali lagi kapan-kapan.', 'B:laugh_together')], { energy: -8 }),
  S('sleep', 'Tidur bersama', 0.8, () => [b('A:yawn>Ngantuk.../Hoaam...', 'B:lookaround*1700@sleepy'), b('B:yawn', 'A:sit*1700@sleepy'), b('*:sleep*12000', 'A:sleep*12000'), b('A:stretch@waking>Segar lagi./Pagi?', '*:yawn@waking')], { max: 6, energy: 30 }),
  S('rps', 'Batu-gunting-kertas', 2, () => [b('A:chat@wantplay>Suit!/Batu gunting kertas?', 'B:nod@playful'), { acts: [], run: 'rps' }]),
  S('hide', 'Bersembunyi bersama', 1.3, () => [b('A:whisper>Sembunyi!/Sst, ada yang datang.', 'B:startle_jump@spooked'), b('*:hide*3600', 'A:hide*3600'), b('A:peek', 'B:peek'), b('*:laugh_together', 'A:laugh_together>Aman!/Tidak ada siapa-siapa.')], { max: 4 }),
  S('celebrate', 'Merayakan keberhasilan', 1, () => [b('A:trophy>Kita hebat!/Untuk tim ini!', '*:cheer'), b('A:birthday', '*:clap'), b('*:jump_pair*2400', 'A:dance*2400@triumphant')], { max: 6 }),
  S('startle', 'Saling terkejut', 1.3, () => [b('A:tiptoe*1400@mischief', 'B:ignore_cursor@daydream'), b('A:found_you@teasing>Dorr!/Baa!', 'B:startle_jump@shocked>Waa!/Kaget aku!'), b('B:stomp@annoyed>Jahil!/Jangan gitu!', 'A:laugh_together'), b('B:laugh_together', 'A:comfort@caring>Maaf, maaf./Damai, ya.')]),
  S('call', 'Memanggil teman', 1.4, () => [b('A:call_friend>Sini, sini!/Hei, ke sini!', 'B:lookaround*1500@curious'), b('B:greet>Ada apa?/Iya?', 'A:hop*1000@happy'), b('A:whisper@gossip>Tidak apa-apa, kangen saja./Cuma mau bilang hai.', 'B:shrug@touched')]),
  S('wait', 'Menunggu teman bekerja', 1.2, () => [b('B:type_fast*4200@focused>Sebentar, ya./Dikit lagi.', 'A:wait_friend*4200'), b('B:type_slow*2600@focused', 'A:tap_watch@impatient>Sudah belum?/Lama...'), b('B:laptop_close@relieved>Selesai!/Yuk, jalan.', 'A:cheer@happy')]),
  S('hug', 'Berpelukan', 0.8, () => [b('A:chat@caring>Sini peluk./Kamu hebat hari ini.', 'B:embarrassed@touched'), b('A:hug', 'B:hug')], { gain: 6 }),
  S('highfive', 'Tos', 1.6, () => [b('A:highfive@cheerful>Tos!/High five!', 'B:highfive@cheerful')]),
  S('comfort', 'Menghibur teman', 0.8, () => [b('B:kick_pebble@lonely>Hari ini berat./Kodeku kacau.', 'A:lookaround*1700@curious'), b('A:comfort>Besok coba lagi./Aku temani.', 'B:listen@touched'), b('B:hug@grateful', 'A:hug@caring')], { gain: 7 }),
  S('snack', 'Makan bareng', 1.3, (r) => { const f = pick(r, ['noodle', 'cookie', 'icecream', 'drink']); return [b('A:chat@hungry>Lapar?/Makan dulu, yuk.', 'B:nod@hungry'), b(`*:${f}*4200`, `A:${f}*4200`), b('B:chat@yummy>Enak!/Nambah!', 'A:laugh_together')]; }, { max: 4, energy: 8 }),

  C('pair', 'Pair Programming', [['Programmer'], ['Debugger', 'Reviewer', 'Assistant']], (r) => [
    b('A:laptop_take', 'B:chat>Mulai dari mana?/Aku navigasi, ya.'), b('A:laptop_open', 'B:docs*2000@analyzing'), b('A:laptop_on', 'B:docs*1200@analyzing'),
    b('A:type_fast*3600@focused', 'B:listen*3600'), b('B:point>Bagian ini, deh./Coba cek baris ini.', 'A:type_slow*1400@curious'), b('A:scratch@confused>Eh, kenapa error?/Kok kosong, ya?', 'B:read_code*1600'),
    b('B:bug_found>Ketemu bug-nya!/Ini penyebabnya.', 'A:startle_jump@amazed'), b('A:bug_fix>Oalah.../Pantas saja.', 'B:nod@proud'), b('A:compile_wait*3000@hopeful', 'B:compile_wait*3000@nervous'), ...outcome(r), b('*:laptop_close', 'A:laptop_close'),
  ], { max: 2, w: 2 }),
  C('group', 'Group Coding', [['Programmer'], ['Debugger'], ['Designer', 'Reviewer'], ['DevOps', 'Tester']], (r, n) => [
    b('A:call_friend>Kumpul, tim!/Ngoding bareng!', '*:cheer'), ...boot, b('A:type_fast*4200@hacker', 'B:type_slow*4200@focused', ...(n > 2 ? ['C:diagram@inspired'] : []), ...(n > 3 ? ['D:terminal@hacker'] : [])),
    b('B:chat>Modulku siap./Aku sudah push.', 'A:nod@understanding', '*:type_fast*1400'), b('A:merge>Gabungkan!/Merge, ya.', '*:lookaround*1700@nervous'), b('*:compile_wait*3000', 'A:compile_wait*3000'), ...outcome(r), b('*:laptop_close', 'A:laptop_close'),
  ], { min: 3 }),
  C('review', 'Code Review', [['Programmer'], ['Reviewer', 'Debugger']], (r) => [
    b('A:showcode>Tolong review, ya./Ini hasilku.', 'B:lookaround*1900@curious'), b('B:review*4200@reviewing', 'A:wait_friend*4200@nervous'),
    ...(r() < 0.5 ? [b('B:point@skeptical>Nama variabelnya "x"?/Ini bisa lebih singkat.', 'A:embarrassed'), b('A:refactor*3000@focused', 'B:drink*1900'), b('B:review*2000@reviewing', 'A:wait_friend*2000@hopeful')] : []),
    b('B:commit>LGTM!/Disetujui.', 'A:cheer@relieved'), b('A:highfive', 'B:highfive'),
  ], { max: 3 }),
  C('debug', 'Debugging Session', [['Debugger', 'Tester'], ['Programmer', 'Reviewer']], (r) => [
    b('A:sign_error>Ada yang rusak!/Produksi merah.', 'B:startle_jump@panic'), ...boot.slice(1), b('A:debug*3600', '*:read_code*3600'), b('A:rubberduck', 'B:scratch@puzzled'),
    b('B:chat@idea>Bagaimana kalau null?/Cek zona waktunya.', 'A:listen*1500@gaping'), b('A:bug_found>Kena kau!/Ini biangnya!', 'B:cheer'), b('A:bug_fix', 'B:test_run'), ...outcome(r).slice(-3),
  ]),
  C('plan', 'Project Planning', [['Designer', 'Assistant'], ['Programmer'], ['Reviewer', 'DevOps']], () => [
    b('A:chat@idea>Aku punya ide!/Dengarkan rencanaku.', '*:listen*1800@curious'), b('A:diagram', '*:lookaround*2600@analyzing'), b('B:point@curious>Kotak ini apa?/Datanya lewat mana?', 'A:diagram*2600@thinking', '*:listen'),
    b('A:pseudocode', 'B:note@understanding', '*:note'), b('B:chat@excited>Mulai besok!/Aku ambil bagian API.', 'A:hero@proud', '*:clap'),
  ]),
  C('docs', 'Documentation Session', [['Assistant', 'Reviewer'], ['Programmer']], () => [
    b('A:docs*3000>Dokumentasinya kosong./README belum ada.', '*:embarrassed'), b('*:type_slow*4200@focused', 'A:note*4200'), b('A:chat>Contohnya apa?/Ini cara pakainya?', 'B:showcode'), b('*:type_slow*3000', 'A:docs*3000@analyzing'), b('A:commit@proud>Terdokumentasi!/README rapi.', '*:clap'),
  ]),
  C('test', 'Testing Session', [['Tester'], ['Programmer', 'Debugger']], (r) => [
    b('A:chat@mischief>Kucoba isi "0"./Kalau diklik 100 kali?', 'B:lookaround*1500@nervous'), b('A:test_run', '*:compile_wait*2200@nervous'), ...outcome(r), b('A:laptop_close', '*:stretch'),
  ]),
  C('deploy', 'Deployment Session', [['DevOps'], ['Programmer'], ['Tester', 'Reviewer']], (r) => [
    b('A:terminal>Siap deploy?/Hari Jumat, lho...', '*:lookaround*2000@nervous'), b('B:git_push>Kode sudah naik./Push!', 'A:server_fix'), b('A:deploy@uploading>Meluncur!/3... 2... 1...', '*:lookaround*2600@hopeful'),
    ...(r() < 0.75 ? [b('*:cheer@deployok', 'A:sign_success@deployok>Live!/Sudah tayang!'), b('*:dance*3600@triumphant', 'A:dance*3600@triumphant')] : [b('A:sign_error@deployfail>Rollback!/Balikkan dulu!', '*:startle_jump@panic'), b('A:terminal@focused', '*:debug*2400'), b('A:deploy@hopeful>Coba lagi.', '*:wait_friend*2600@nervous'), b('*:cheer@deployok', 'A:sign_success@deployok>Kali ini aman!')]),
  ]),
  C('break', 'Break Time', [['Assistant', 'Designer'], ['Programmer']], (r) => [
    b('A:chat>Istirahat dulu./Mata butuh jeda.', '*:laptop_close@relieved'), pick(r, [b('*:drink', 'A:coffee_code@content'), b('*:noodle*4000', 'A:cookie')]), pick(r, [b('*:music*4200', 'A:guitar*4200'), b('*:nap*5000', 'A:fishing')]), b('A:stretch', '*:stretch@relieved'),
  ]),
];
export const SCENE = new Map(SCENES.map((s) => [s.id, s]));

export interface Act { who: number; anim: string; ms?: number; expr?: string; say?: string }
export function parseAct(src: string, r: Rng, n: number, taken: Set<number>): Act[] {
  const m = /^([A-F*]):(\w+)(?:\*(\d+))?(?:@(\w+))?(?:>(.*))?$/.exec(src);
  if (!m) throw new Error(`Aksi adegan tidak valid: ${src}`);
  const base = { anim: m[2], ms: m[3] ? +m[3] : undefined, expr: m[4], say: m[5] ? pick(r, m[5].split('/')) : undefined };
  if (m[1] !== '*') { const who = m[1].charCodeAt(0) - 65; return who < n ? [{ who, ...base }] : []; }
  return Array.from({ length: n }, (_, i) => i).filter((i) => !taken.has(i)).map((who) => ({ who, ...base }));
}
/** Urai satu beat: aktor bernama lebih dulu, lalu "*" mengisi sisanya. */
export function resolveBeat(beat: Beat, r: Rng, n: number): Act[] {
  const named = beat.acts.filter((a) => a[0] !== '*').flatMap((a) => parseAct(a, r, n, new Set())), taken = new Set(named.map((a) => a.who));
  return [...named, ...beat.acts.filter((a) => a[0] === '*').flatMap((a) => parseAct(a, r, n, taken))];
}
