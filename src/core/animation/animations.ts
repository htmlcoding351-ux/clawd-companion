/** Animation Engine (data): setiap animasi = kanal pose + prop + event audio. Digabung dengan ekspresi apa pun saat render. */
import type { Track } from './tracks';

export type AnimCategory = 'dasar' | 'coding' | 'harian' | 'sosial' | 'kursor' | 'ngambek';
export const ANIM_CATS: Record<AnimCategory, string> = {
  dasar: 'Gerakan dasar', coding: 'Coding', harian: 'Sehari-hari', sosial: 'Sosial', kursor: 'Kursor', ngambek: 'Ngambek',
};
/**
 * Kanal: bx,by geser badan; sx,sy skala; rot rotasi (rad); turn 1=membelakangi; side arah wajah -1..1;
 * lx,ly pandangan; lid kelopak 0..1; al,ar angkat tangan -1..1; ex panjang tangan; ll,lr angkat kaki; lh panjang kaki 0..1; sw ayun kaki; mouth 1=bicara.
 */
export type Channel = 'bx' | 'by' | 'sx' | 'sy' | 'rot' | 'turn' | 'side' | 'lx' | 'ly' | 'lid' | 'al' | 'ar' | 'ex' | 'll' | 'lr' | 'lh' | 'sw' | 'talk' | 'hide';
export const CHANNEL_DEFAULT: Record<Channel, number> = {
  bx: 0, by: 0, sx: 1, sy: 1, rot: 0, turn: 0, side: 0, lx: 0, ly: 0, lid: 0, al: -0.8, ar: -0.8, ex: 0, ll: 0, lr: 0, lh: 1, sw: 0, talk: 0, hide: 0,
};
export type Tracks = Partial<Record<Channel, Track>>;
/** at: G=tanah tengah, R/L=tangan depan/belakang, H=puncak kepala */
export interface Prop {
  s: string; at: 'G' | 'R' | 'L' | 'H'; x: Track; y: Track; r?: Track; f?: Track; v?: Track; back?: boolean; text?: string; k?: Track;
}
export interface AnimDef {
  id: string; label: string; cat: AnimCategory; ms: number; loop: boolean; expr: string;
  ch: Tracks; props: Prop[]; sfx: [number, string][]; speed: number; energy: number;
}
type Opt = { loop?: 1; p?: Prop[]; sfx?: [number, string][]; v?: number; e?: number };

const P = (s: string, at: Prop['at'], x: Track, y: Track, o: Partial<Prop> = {}): Prop => ({ s, at, x, y, ...o });
export const ANIMATIONS: AnimDef[] = [];
let cat: AnimCategory = 'dasar';
const A = (id: string, label: string, ms: number, expr: string, ch: Tracks, o: Opt = {}) =>
  ANIMATIONS.push({ id, label, cat, ms, loop: !!o.loop, expr, ch, props: o.p ?? [], sfx: o.sfx ?? [], speed: o.v ?? 0, energy: o.e ?? -0.5 });

// ───────────── Gerakan dasar
A('idle', 'Diam santai', 3200, 'neutral', { sy: '~.02,1,1', al: '~.05,1,-.8', ar: '~.05,1,-.8,.5' }, { loop: 1, e: 0.2 });
A('blink', 'Berkedip', 700, 'neutral', { lid: '0:0 .2:1 .35:1 .5:0 .62:1 .8:0' });
A('walk', 'Berjalan', 640, 'happy', { by: '^-1.5,2', ll: '~3,1,0', lr: '~3,1,0,.5', side: 0.8, al: '~.4,1,-.6', ar: '~.4,1,-.6,.5', rot: '~.03,1' }, { loop: 1, v: 34, sfx: [[0, 'step'], [0.5, 'step']] });
A('run', 'Berlari', 380, 'excited', { by: '^-4,2', ll: '~5,1', lr: '~5,1,0,.5', side: 1, rot: 0.14, al: '~.8,1,-.1', ar: '~.8,1,-.1,.5', ex: 1 }, { loop: 1, v: 110, e: -1.5, sfx: [[0, 'step'], [0.5, 'step']] });
A('tiptoe', 'Mengendap-endap', 1100, 'mischief', { by: '^-3,2', ll: '~4,1', lr: '~4,1,0,.5', side: 0.8, sy: '~.06,2,.94', al: 0.3, ar: 0.4, ex: 1 }, { loop: 1, v: 14 });
A('jump', 'Melompat', 900, 'excited', { by: '0:0 .18:0 .5:-22 .82:0 1:0', sy: '0:1 .16:.72 .3:1.18 .5:1 .8:1.1 .88:.78 1:1', sx: '0:1 .16:1.16 .3:.9 .8:.95 .88:1.14 1:1', al: '0:-.8 .16:-1 .4:.9 .8:.2 1:-.8', ar: '0:-.8 .16:-1 .4:.9 .8:.2 1:-.8' }, { sfx: [[0.18, 'jump'], [0.82, 'land']], e: -1 });
A('doublejump', 'Lompat ganda', 1500, 'triumphant', { by: '0:0 .1:0 .28:-14 .45:0 .5:0 .74:-26 .95:0 1:0', sy: '0:1 .08:.8 .2:1.1 .45:.8 .5:.7 .6:1.2 .95:.76 1:1', al: '0:-.8 .28:.5 .48:-.8 .7:1 1:-.8', ar: '0:-.8 .28:.5 .48:-.8 .7:1 1:-.8' }, { sfx: [[0.1, 'jump'], [0.45, 'land'], [0.5, 'jump'], [0.95, 'land']], e: -1.5 });
A('sit', 'Duduk', 2600, 'content', { lh: '0:1 .15:.1 1:.1', sy: '0:1 .12:.85 .22:1.03 .3:1 1:1', al: -0.5, ar: -0.5 }, { e: 0.6 });
A('stand', 'Berdiri', 800, 'neutral', { lh: '0:.1 .4:.1 .6:1 1:1', sy: '0:.95 .35:.8 .6:1.14 1:1', al: '0:-.5 .5:.2 1:-.8', ar: '0:-.5 .5:.2 1:-.8' });
A('roll', 'Berguling', 1100, 'silly', { rot: '0:0 1:6.283', by: '^-4,1', lh: 0.3, side: 0.5 }, { v: 60, sfx: [[0, 'whoosh']], e: -1 });
A('spin', 'Berputar', 1000, 'cheerful', { sx: '0:1 .125:.35 .25:1 .375:.35 .5:1 .625:.35 .75:1 .875:.35 1:1', turn: '0:0 .125:1! .375:0! .625:1! .875:0!', by: '^-3,2' }, { sfx: [[0, 'whoosh']] });
A('wave', 'Melambaikan tangan', 1500, 'greeting', { ar: '0:-.8 .15:.8 .3:.4 .45:.9 .6:.4 .75:.9 1:-.8', ex: 2, rot: -0.05 }, { sfx: [[0.12, 'greet']] });
A('wavebig', 'Melambai dua tangan', 1600, 'cheerful', { al: '~.4,4,.6', ar: '~.4,4,.6,.5', ex: 2, by: '^-4,4' }, { sfx: [[0.05, 'greet']] });
A('peek', 'Mengintip', 2200, 'hidden', { bx: '0:-10 .25:-10 .45:4 .75:4 1:-10', rot: '0:0 .45:.22 .75:.22 1:0', lx: 1, side: 0.8 }, { p: [P('bush', 'G', -12, -7)] });
A('hide', 'Bersembunyi', 2600, 'hidden', { sy: '0:1 .2:.62 .9:.62 1:1', lh: '0:1 .2:.1 .9:.1 1:1', lx: '~1,2' }, { p: [P('box', 'G', 0, '0:-60 .22:-9 .9:-9 1:-40', { v: '0:1 .97:0!' })], sfx: [[0.2, 'thud']] });
A('stretch', 'Meregangkan badan', 1900, 'relieved', { sy: '0:1 .2:.85 .55:1.28 .8:1.28 1:1', sx: '0:1 .2:1.1 .55:.86 .8:.86 1:1', al: '0:-.8 .5:1 .8:1 1:-.8', ar: '0:-.8 .5:1 .8:1 1:-.8', ex: '0:0 .55:4 .8:4 1:0' }, { e: 1 });
A('slip', 'Terpeleset kartun', 1300, 'panic', { bx: '0:0 .3:7 1:12', by: '0:0 .25:-12 .5:0 .62:-3 .74:0 1:0', rot: '0:0 .25:-.9 .5:-1.57 1:-1.57', ll: '0:0 .2:6 1:2', lr: '0:0 .3:5 1:1', al: 1, ar: 1 }, { sfx: [[0, 'slip'], [0.5, 'land']] });
A('getup', 'Bangkit kembali', 1100, 'dizzy', { rot: '0:-1.57 .35:-1.4 .7:.15 .85:-.06 1:0', bx: '0:12 1:0', sy: '0:1 .6:.85 .8:1.1 1:1', lh: '0:.6 .7:1 1:1' });
A('sleep', 'Tidur', 4200, 'sleeping', { sy: '~.05,1,.82', sx: '~.03,1,1.08,.5', lh: 0.05, al: -1, ar: -1, lid: 1 }, { loop: 1, e: 4 });
A('sleepside', 'Tidur miring', 5000, 'dreaming', { rot: 1.45, sx: '~.04,1,1', by: 1, lh: 0.8, ll: '0:0 .5:0 .55:3 .6:0 1:0' }, { loop: 1, e: 4, p: [P('pillow', 'G', 9, -2, { back: true })] });
A('yawn', 'Menguap', 1700, 'yawning', { sy: '0:1 .4:1.16 .7:1.16 1:1', ar: '0:-.8 .3:.35 .75:.35 1:-.8', ex: -2, rot: '0:0 .4:-.1 .75:-.1 1:0' }, { sfx: [[0.2, 'yawn']], e: 0.4 });
A('dance', 'Menari', 1200, 'singing', { rot: '~.16,1', bx: '~5,1', by: '^-4,4', al: '~.8,1,.1', ar: '~.8,1,.1,.5', ll: '^3,2', lr: '^3,2,0,.5' }, { loop: 1, sfx: [[0, 'pop']] });
A('shuffle', 'Joget geser', 900, 'cool', { bx: '0:-7 .25:-7 .5:7 .75:7 1:-7', sx: '~.07,2,1', ll: '^4,2', lr: '^4,2,0,.5', side: '~.8,1', al: 0, ar: 0, ex: '~2,2,1' }, { loop: 1 });
A('disco', 'Joget disko', 1000, 'starstruck', { ar: '0:1 .45:1 .5:-1 .95:-1 1:1', al: -0.4, ex: 3, rot: '0:-.1 .45:-.1 .5:.12 .95:.12 1:-.1', by: '^-2,4' }, { loop: 1, sfx: [[0, 'pop'], [0.5, 'pop']] });
A('pose', 'Berpose', 1800, 'cool', { rot: '0:0 .2:-.18 .85:-.18 1:0', ar: '0:-.8 .2:.7 .85:.7 1:-.8', al: '0:-.8 .2:0 .85:0 1:-.8', ex: 1, side: 0.5 }, { sfx: [[0.2, 'pop']] });
A('hero', 'Pose pahlawan', 2000, 'triumphant', { sy: '0:1 .15:.85 .3:1.12 .9:1.12 1:1', ar: '0:-.8 .3:1 .9:1 1:-.8', al: '0:-.8 .3:-.2 .9:-.2 1:-.8', ex: 3 }, { sfx: [[0.25, 'celebrate']] });
A('lookaround', 'Melihat sekitar', 2400, 'curious', { lx: '0:0 .15:-1 .4:-1 .55:1 .85:1 1:0', side: '0:0 .15:-.8 .4:-.8 .55:.8 .85:.8 1:0' });
A('nod', 'Mengangguk', 900, 'understanding', { by: '^2,3', sy: '^-.08,3,1', ly: '^1,3' });
A('shakehead', 'Menggeleng', 900, 'doubt', { side: '~1,2.5', bx: '~1.5,2.5' });
A('crawl', 'Merayap', 1000, 'lazy', { sy: 0.66, sx: '~.1,1,1.2', lh: 0.4, ll: '~2,1', lr: '~2,1,0,.5', side: 0.8 }, { loop: 1, v: 12 });
A('moonwalk', 'Moonwalk', 900, 'cool', { side: -0.9, ll: '^3,1', lr: '^3,1,0,.5', rot: 0.1, by: '^-1,2' }, { loop: 1, v: 22 });
A('hop', 'Melompat kecil', 520, 'happy', { by: '^-8,1', sy: '0:.82 .3:1.1 .8:1 1:.82', ll: '^2,1', lr: '^2,1' }, { loop: 1, v: 40, sfx: [[0, 'hop']] });
A('flip', 'Salto', 1200, 'triumphant', { by: '0:0 .15:0 .5:-30 .85:0 1:0', rot: '0:0 .2:0 .8:-6.283 1:-6.283', sy: '0:1 .13:.7 .25:1.1 .85:.75 1:1', lh: '0:1 .4:.4 .8:1 1:1' }, { sfx: [[0.15, 'jump'], [0.85, 'land']], e: -2 });
A('shiver', 'Menggigil', 1200, 'frozen', { bx: '~1,14', al: 0, ar: 0, ex: -2, sy: 0.92 });
A('sneeze', 'Bersin', 1500, 'sneezy', { rot: '0:0 .45:-.25 .55:.35 .7:.1 1:0', by: '0:0 .45:-2 .55:2 1:0', sy: '0:1 .45:1.14 .55:.8 1:1', bx: '0:0 .45:-2 .55:5 1:0' }, { sfx: [[0.52, 'sneeze']] });
A('fall', 'Jatuh', 500, 'falling', { al: '~.4,2,.8', ar: '~.4,2,.8,.5', sy: 1.12, sx: 0.92, sw: '~3,2', ex: 2 }, { loop: 1 });
A('land', 'Mendarat', 650, 'released', { sy: '0:.55 .3:1.2 .55:.9 .8:1.04 1:1', sx: '0:1.3 .3:.88 .55:1.06 1:1', al: '0:.6 .5:-.4 1:-.8', ar: '0:.6 .5:-.4 1:-.8' }, { sfx: [[0, 'land']] });
A('dangle', 'Melayang diangkat', 700, 'lifted', { sw: '~4,1', al: '~.25,2,.75', ar: '~.25,2,.75,.5', rot: '~.1,1', sy: 1.1, sx: 0.94, ll: '~2,2', lr: '~2,2,0,.5' }, { loop: 1 });
A('wriggle', 'Meronta kartun', 420, 'dragged', { sw: '~6,1', al: '~.9,1', ar: '~.9,1,0,.5', rot: '~.2,1', ll: '~4,2', lr: '~4,2,0,.5' }, { loop: 1 });
A('tickle', 'Kegelian', 1100, 'tickled', { bx: '~2.5,6', rot: '~.14,3', al: '~.3,5,-.3', ar: '~.3,5,-.3,.5', ll: '^4,5', lr: '^4,5,0,.5' }, { sfx: [[0.05, 'laugh']] });
A('pat', 'Dielus', 1100, 'loved', { sy: '^-.13,2,1', sx: '^.08,2,1', lid: 0.2 }, { sfx: [[0, 'touch']] });
A('boop', 'Ditoel', 600, 'touched_', { sy: '0:1 .2:.7 .5:1.14 1:1', sx: '0:1 .2:1.2 .5:.92 1:1' }, { sfx: [[0, 'boop']] });
A('headbob', 'Angguk irama', 800, 'cool', { sy: '^-.1,2,1', side: '~.4,1', rot: '~.05,1' }, { loop: 1 });
A('shrug', 'Angkat bahu', 1400, 'confused', { al: '0:-.8 .25:.3 .75:.3 1:-.8', ar: '0:-.8 .25:.3 .75:.3 1:-.8', ex: 2, by: '0:0 .25:-2 .75:-2 1:0', rot: '0:0 .25:.08 .75:.08 1:0' });
A('point', 'Menunjuk', 1400, 'surprised', { ar: '0:-.8 .2:.15 .85:.15 1:-.8', ex: '0:0 .2:5 .85:5 1:0', side: 0.8, rot: 0.06 }, { sfx: [[0.18, 'pop']] });
A('cheer', 'Bersorak', 1200, 'cheering', { al: '~.3,4,.7', ar: '~.3,4,.7,.5', ex: 3, by: '^-9,3', sy: '~.08,3,1' }, { sfx: [[0.05, 'celebrate']] });
A('facepalm', 'Tepuk jidat', 1500, 'disappointed', { ar: '0:-.8 .2:.55 .8:.55 1:-.8', ex: '0:0 .2:-5 .8:-5 1:0', rot: '0:0 .25:.12 .8:.12 1:0', lid: '0:0 .2:1 .8:1 1:0', side: '0:0 .5:-.3 .6:.3 .8:0' }, { sfx: [[0.18, 'pop']] });
A('clap', 'Tepuk tangan', 900, 'proud', { al: '~.15,4', ar: '~.15,4,0,.5', ex: '~3,4,-1', by: '^-1.5,4' }, { sfx: [[0.05, 'pop'], [0.5, 'pop']] });
A('bow', 'Membungkuk', 1500, 'grateful', { rot: '0:0 .3:.55 .65:.55 1:0', by: '0:0 .3:2 .65:2 1:0', lid: '0:0 .3:1 .65:1 .8:0' });
A('pushup', 'Push-up', 1100, 'focused', { rot: 1.35, by: '0:3 .5:-4 1:3', al: 0, ar: 0.2, ex: 3 }, { loop: 1, e: -2 });

// ───────────── Coding
cat = 'coding';
const LAP = (f: Track = 3, o: Partial<Prop> = {}) => P('laptop', 'G', 0, -4, { f, ...o });
const TYPE: Tracks = { lh: 0.15, al: '~.12,6,-.35', ar: '~.12,6,-.35,.5', ex: -2, ly: 0.8 };
A('laptop_take', 'Mengeluarkan laptop', 1300, 'happy', { ar: '0:-.8 .3:.9 .7:-.3 1:-.5', al: '0:-.8 .6:-.3 1:-.5', lh: '0:1 .6:1 .9:.15', ly: 0.6 }, { p: [LAP(0, { y: '0:-46 .3:-40 .7:-4 1:-4' })], sfx: [[0.05, 'whoosh'], [0.7, 'thud']] });
A('laptop_open', 'Membuka laptop', 1000, 'curious', { ...TYPE, al: '0:-.6 .5:0 1:-.4', ar: '0:-.6 .5:0 1:-.4' }, { p: [LAP('0:0 .3:1! .6:2! 1:2')], sfx: [[0.3, 'laptop_open']] });
A('laptop_on', 'Menyalakan laptop', 1000, 'hopeful', { ...TYPE, ar: '0:-.4 .3:.1 .5:-.4 1:-.4', al: -0.4 }, { p: [LAP('0:2 .4:3! .55:2! .65:3!')], sfx: [[0.4, 'boot']] });
A('type_slow', 'Mengetik perlahan', 1600, 'focused', { ...TYPE, al: '0:-.4 .2:-.1 .3:-.45 1:-.4', ar: '0:-.4 .6:-.4 .7:-.1 .8:-.45 1:-.4' }, { loop: 1, p: [LAP()], sfx: [[0.3, 'key'], [0.8, 'key']] });
A('type_fast', 'Mengetik cepat', 700, 'hacker', { ...TYPE, by: '^-1,4', al: '~.3,5,-.3', ar: '~.3,5,-.3,.5' }, { loop: 1, p: [LAP(3, { x: '~.6,7' })], sfx: [[0, 'keys'], [0.5, 'keys']], e: -1 });
A('press_enter', 'Menekan Enter', 900, 'triumphant', { ...TYPE, al: -0.4, ar: '0:-.4 .35:1 .5:-.6 1:-.4', ex: '0:-2 .35:3 .5:0 1:-2', sy: '0:1 .35:1.1 .5:.82 .7:1 1:1' }, { p: [LAP(3, { y: '0:-4 .5:-4 .55:-2 .65:-4 1:-4' })], sfx: [[0.5, 'enter']] });
A('read_code', 'Membaca kode', 2600, 'reviewing', { lh: 0.15, ar: 0.05, ex: -4, rot: 0.06, lx: '~1,2', ly: '0:0 1:1', al: -0.5 }, { loop: 1, p: [LAP(), P('board:code', 'G', -27, -30, { k: '0:1 1:1', back: true })] });
A('terminal', 'Membuka terminal', 2000, 'hacker', { ...TYPE }, { p: [LAP(), P('board:term', 'G', 27, '0:-12 .15:-30 1:-30', { k: '0:0 1:1', back: true })], sfx: [[0.05, 'terminal'], [0.4, 'keys'], [0.7, 'keys']] });
A('debug', 'Debugging', 2400, 'debugging', { lh: 0.15, rot: '~.1,1', ar: '~.2,2,.1', al: -0.4, bx: '~3,1' }, { loop: 1, p: [LAP(), P('magnifier', 'R', 2, -2, { r: '~.3,1' }), P('bug', 'G', '~16,1,-8', -13, { f: '~.5,9,.5', v: '0:0 .3:1! .7:0!' })], sfx: [[0.3, 'think']] });
A('scratch', 'Menggaruk kepala', 1500, 'confused', { ar: '~.12,6,.85', ex: '~1.5,6,-1', rot: '0:0 .2:-.12 .8:-.12 1:0' }, { sfx: [[0.1, 'confused']] });
A('bug_found', 'Menemukan bug', 1600, 'bugfound', { ar: '0:-.8 .2:.3 1:.3', ex: 3, by: '0:0 .15:0 .28:-8 .42:0', side: 0.7 }, { p: [P('bug', 'R', 7, -3, { f: '~.5,10,.5', v: '0:0 .2:1!' })], sfx: [[0.2, 'bug_found']] });
A('bug_fix', 'Memperbaiki bug', 1600, 'focused', { ar: '0:.9 .15:-.3 .3:.9 .45:-.3 .6:.9 .75:-.3 1:-.4', ex: 2, side: 0.7, lh: 0.4 }, { p: [P('bug', 'G', 23, -5, { f: '~.5,8,.5', v: '0:1 .75:0!' }), P('check', 'G', 23, -9, { v: '0:0 .76:1!' }), P('hammer', 'R', 1, -3, { r: '0:-.4 .15:1.1 .3:-.4 .45:1.1 .6:-.4 .75:1.1 1:0' })], sfx: [[0.15, 'thud'], [0.45, 'thud'], [0.75, 'fix']] });
A('compile_wait', 'Menunggu compile', 2400, 'loading', { lh: 0.15, al: -0.4, ar: -0.4, lx: '~.8,1' }, { loop: 1, p: [LAP(), P('board:bar', 'G', 0, -42, { k: '0:0 .4:.35 .6:.4 1:1' })], sfx: [[0, 'loading']] });
A('compile_ok', 'Compile berhasil', 1500, 'compileok', { lh: 0.15, al: '0:-.4 .2:1 .8:1 1:-.4', ar: '0:-.4 .2:1 .8:1 1:-.4', ex: 3, by: '^-5,3' }, { p: [LAP(), P('check', 'H', 0, '0:0 .2:-12 1:-12')], sfx: [[0.05, 'compile_ok']] });
A('compile_fail', 'Compile gagal', 1600, 'compilefail', { lh: 0.15, by: '0:0 .4:0 .5:5 1:5', rot: '0:0 .5:.2 1:.2', al: -0.9, ar: -0.9 }, { p: [LAP('0:3 .3:2!'), P('cross', 'H', 0, '0:0 .2:-10 1:-10')], sfx: [[0.05, 'compile_fail']] });
A('deploy', 'Deploy aplikasi', 2600, 'uploading', { ar: '0:-.8 .1:.3 .25:-.4 1:-.4', ly: '0:.5 .3:0 .6:-1 1:-1', lx: 0.7, side: 0.5 }, { p: [P('rocket', 'G', 30, '0:-7 .3:-7 .5:-14 1:-120', { f: '~.6,14,.4', r: '~.05,8' })], sfx: [[0.1, 'enter'], [0.3, 'rocket']] });
A('pseudocode', 'Menulis pseudocode', 2400, 'calculating', { ar: '~.15,6,.1', ex: '~1.5,3,2', side: 0.8, lx: 1 }, { p: [P('board:code', 'G', 34, -24, { k: '0:0 1:1', back: true }), P('pencil', 'R', 3, -2)], sfx: [[0.2, 'write'], [0.6, 'write']] });
A('diagram', 'Menggambar diagram', 2600, 'inspired', { ar: '~.35,3,.2', ex: '~2,2,2', side: 0.8, lx: 1 }, { p: [P('board:diagram', 'G', 34, -26, { k: '0:0 1:1', back: true }), P('pencil', 'R', 3, -2)], sfx: [[0.15, 'write'], [0.55, 'write'], [0.9, 'pop']] });
A('docs', 'Membaca dokumentasi', 2800, 'analyzing', { lh: 0.15, al: -0.05, ar: -0.05, ex: -3, ly: 0.9, lx: '~.9,3' }, { loop: 1, p: [P('doc', 'G', '0:0 .9:0 .95:9 1:9', -9, { r: '0:0 .9:0 1:.4' })], sfx: [[0.92, 'page']] });
A('laptop_close', 'Menutup laptop', 1000, 'relieved', { ...TYPE, al: '0:-.4 .4:.1 .7:-.6 1:-.6', ar: '0:-.4 .4:.1 .7:-.6 1:-.6' }, { p: [LAP('0:3 .3:2! .5:1! .65:0!')], sfx: [[0.62, 'laptop_close']] });
A('laptop_carry', 'Membawa laptop', 700, 'cheerful', { by: '^-2,2', ll: '~3,1', lr: '~3,1,0,.5', side: 0.7, ar: 0, al: 0 }, { loop: 1, v: 30, p: [P('laptop', 'G', 6, '^-2,2,-14', { f: 0 })], sfx: [[0, 'step'], [0.5, 'step']] });
A('sign_success', 'Papan SUCCESS', 2200, 'triumphant', { al: 0.95, ar: 0.95, ex: 2, by: '^-4,4' }, { p: [P('sign:ok', 'H', 0, '~1.5,4,-10', { text: 'SUCCESS' })], sfx: [[0.03, 'celebrate']] });
A('sign_error', 'Papan ERROR', 2200, 'compilefail', { al: 0.95, ar: 0.95, ex: 2, rot: '~.05,2' }, { p: [P('sign:err', 'H', 0, -10, { text: 'ERROR' })], sfx: [[0.03, 'error']] });
A('commit', 'Commit perubahan', 1500, 'proud', { ar: '0:-.8 .3:.9 .5:-.2 .7:.2 1:-.8', ex: 2, side: 0.6 }, { p: [P('envelope', 'G', 24, -5), P('stamp', 'G', 24, '0:-30 .3:-30 .5:-6 1:-6', { v: '0:0 .2:1!' })], sfx: [[0.5, 'thud']] });
A('git_push', 'Git push', 1700, 'stubborn', { ar: 0.05, al: 0.05, ex: 3, rot: 0.22, side: 0.9, ll: '~3,2', lr: '~3,2,0,.5' }, { v: 14, p: [P('server', 'G', 27, -6)], sfx: [[0, 'thud'], [0.5, 'thud']] });
A('conflict', 'Git conflict', 1900, 'gitconflict', { bx: '~4,3', al: 0.1, ar: 0.1, ex: 4, rot: '~.12,3' }, { p: [P('sign:a', 'G', '~4,3,-29', -15, { text: '<<<' }), P('sign:b', 'G', '~4,3,29', -15, { text: '>>>' })], sfx: [[0.05, 'confused']] });
A('merge', 'Merge branch', 1700, 'merging', { al: '0:.1 .5:.1 .65:-.2 1:-.2', ar: '0:.1 .5:.1 .65:-.2 1:-.2', ex: '0:5 .5:0 1:0', by: '0:0 .5:0 .6:-6 .75:0' }, { p: [P('sign:a', 'G', '0:-34 .5:-10 1:-10', -15, { text: 'A', v: '0:1 .52:0!' }), P('sign:b', 'G', '0:34 .5:10 1:10', -15, { text: 'B', v: '0:1 .52:0!' }), P('sign:ok', 'G', 0, -13, { text: 'A+B', v: '0:0 .52:1!' })], sfx: [[0.5, 'pop'], [0.6, 'compile_ok']] });
A('rubberduck', 'Curhat ke bebek', 2200, 'chatting', { side: 0.8, lx: 1, ar: '~.3,3,-.2', ex: 1, talk: 1, lh: 0.3 }, { p: [P('duck', 'G', 25, '^-2,3,-4')], sfx: [[0.1, 'chat'], [0.5, 'chat'], [0.85, 'quack']] });
A('review', 'Code review', 2400, 'reviewing', { ar: 0.15, ex: 2, side: 0.8, lx: 0.8, ly: '0:-.5 1:.6', by: '^1,2' }, { p: [P('board:code', 'G', 34, -24, { k: 1, back: true }), P('magnifier', 'R', 5, 0)], sfx: [[0.1, 'think']] });
A('test_run', 'Menjalankan test', 2200, 'testing', { ...TYPE }, { p: [LAP(), P('board:test', 'G', 0, -48, { k: '0:0 .9:1' })], sfx: [[0.2, 'tick'], [0.45, 'tick'], [0.7, 'tick'], [0.92, 'compile_ok']] });
A('server_fix', 'Merawat server', 2100, 'secure', { ar: '~.4,4,.1', ex: 2, side: 0.8 }, { p: [P('server', 'G', 26, -6, { f: '~.5,6,.5' }), P('wrench', 'R', 2, -2, { r: '~.6,4' })], sfx: [[0.1, 'tick'], [0.5, 'tick']] });
A('ai_think', 'AI berpikir', 2400, 'aithinking', { sy: '~.05,2,1', al: '~.2,1', ar: '~.2,1,0,.5', by: '~1.5,1,-3' }, { loop: 1, p: [P('board:orb', 'H', 0, -13, { k: '0:0 1:1' })], sfx: [[0, 'think']] });
A('showcode', 'Memamerkan kode', 1900, 'proud', { al: '0:-.8 .2:.3 .9:.3 1:-.8', ex: 3, side: -0.5, sy: 1.06 }, { p: [P('board:code', 'G', -34, -24, { k: 1, back: true })], sfx: [[0.15, 'pop']] });
A('refactor', 'Refactor (bersih-bersih)', 1500, 'cheerful', { ar: '~.4,2', al: '~.4,2', ex: 2, bx: '~3,2', side: 0.5 }, { loop: 1, p: [P('broom', 'R', 4, 0, { r: '~.45,2' }), P('board:dust', 'G', '~5,2,24', -2, { k: '0:0 1:1' })], sfx: [[0.1, 'sweep'], [0.6, 'sweep']] });
A('coffee_code', 'Ngopi sambil coding', 2600, 'content', { lh: 0.15, ar: '0:-.4 .3:.35 .6:.35 .9:-.4', al: '~.15,6,-.35', ex: '0:-1 .3:-3 .6:-3 1:-1', lid: '0:0 .32:1 .58:1 .65:0' }, { p: [LAP(), P('mug', 'R', 3, -2)], sfx: [[0.35, 'sip'], [0.75, 'keys']] });

// ───────────── Sehari-hari
cat = 'harian';
A('drink', 'Minum air', 1900, 'relieved', { ar: '0:-.5 .25:.4 .7:.4 1:-.5', ex: '0:0 .25:-3 .7:-3 1:0', rot: '0:0 .3:-.12 .7:-.12 1:0', lid: '0:0 .3:1 .7:1 .8:0' }, { p: [P('glass', 'R', 2, -3, { r: '0:0 .25:-.7 .7:-.7 1:0' })], sfx: [[0.3, 'sip'], [0.5, 'sip']], e: 1 });
A('read_book', 'Membaca buku', 3000, 'curious', { lh: 0.1, al: -0.1, ar: -0.1, ex: -3, ly: 0.9, lx: '~.9,2' }, { loop: 1, p: [P('book', 'G', 0, -8, { f: '0:0 .85:1! .93:0!' })], sfx: [[0.85, 'page']], e: 0.5 });
A('draw', 'Menggambar', 2400, 'inspired', { lh: 0.1, ar: '~.2,5,-.2', ex: '~1.5,3', ly: 0.9, al: -0.3 }, { loop: 1, p: [P('notepad', 'G', 3, -5), P('pencil', 'R', 1, 0, { r: '~.25,5' })], sfx: [[0.1, 'write'], [0.6, 'write']] });
A('note', 'Menulis catatan', 2000, 'remembering', { al: 0, ex: -1, ar: '~.12,8', ly: '0:-.8 .3:-.8 .4:.8 1:.8' }, { p: [P('notepad', 'L', -1, -2), P('pencil', 'R', -4, -1)], sfx: [[0.45, 'write'], [0.75, 'write']] });
A('music', 'Mendengarkan musik', 1200, 'listening', { rot: '~.1,1', sy: '^-.07,2,1', al: 0.45, ar: 0.45, ex: -3 }, { loop: 1, p: [P('acc_headphones', 'H', 0, 4), P('board:eq', 'G', 0, -44, { k: '0:0 1:1' })], e: 0.8 });
A('gaming', 'Bermain game', 1000, 'playful', { lh: 0.1, al: '~.08,5,-.2', ar: '~.08,5,-.2,.5', ex: -2, rot: '~.12,1', ly: 0.5 }, { loop: 1, p: [P('gamepad', 'G', '~2,1', -8, { r: '~.15,1' })], sfx: [[0.1, 'game'], [0.7, 'game']] });
A('ball', 'Bermain bola', 1000, 'playing', { ll: 0, lr: '0:0 .1:5 .3:0', by: '0:0 .1:-3 .3:0', ly: '~-.8,1,-.2,-.25', side: 0.6 }, { loop: 1, p: [P('ball', 'G', 18, '^-26,1,-5', { r: '0:0 1:6.283' })], sfx: [[0, 'bounce']], e: -1 });
A('yoyo', 'Bermain yo-yo', 1100, 'cool', { ar: '~.2,1,.3', ex: 3, ly: '~.6,1,.4,-.25', side: 0.5 }, { loop: 1, p: [P('board:string', 'R', 1, 0, { k: '^1,1' }), P('yoyo', 'R', 1, '^17,1,3', { r: '0:0 1:12.566' })], sfx: [[0, 'whoosh']] });
A('balloon', 'Membawa balon', 2400, 'hopeful', { ar: '~.1,1,.7', ex: 1, by: '~2,1,-3', ly: -0.7, ll: '^2,2', lr: '^2,2,0,.5' }, { loop: 1, p: [P('board:rope', 'R', 1, -8, { k: 1 }), P('balloon', 'R', '~2,1,3', -22, { r: '~.1,1' })] });
A('umbrella', 'Memakai payung', 2600, 'gloomy', { ar: 0.55, ex: 0, side: 0.3, ly: '~.4,1,-.4' }, { loop: 1, p: [P('umbrella', 'R', -6, -13), P('board:rain', 'G', 0, -40, { k: '0:0 1:1', back: true })], sfx: [[0, 'rain']] });
A('photo', 'Mengambil foto', 1700, 'focused', { al: 0.3, ar: 0.3, ex: -3, by: '0:0 .5:0 .55:-1 .65:0', lid: '0:0 .4:0 .45:.5 .65:0' }, { p: [P('camera', 'G', 0, -18, { f: '0:0 .55:1! .68:0!' })], sfx: [[0.55, 'camera']] });
A('skate', 'Skateboard virtual', 1300, 'cool', { by: '^-1,3,-6', rot: '~.12,1', al: '~.3,1,.2', ar: '~.3,1,.2,.5', ex: 3, side: 0.8 }, { loop: 1, v: 90, p: [P('skateboard', 'G', 0, -2, { r: '~.03,3' })], sfx: [[0, 'skate']], e: -1 });
A('open_gift', 'Membuka hadiah', 2000, 'receive', { ar: '0:-.4 .4:-.2 .5:.9 .9:.9 1:-.8', al: '0:-.4 .4:-.2 .5:.9 .9:.9 1:-.8', by: '0:0 .5:0 .6:-7 .75:0', ly: 0.8 }, { p: [P('gift', 'G', 0, -4, { f: '0:0 .5:1!', x: '0:0 .3:0 .34:-1 .38:1 .42:-1 .46:0' }), P('acc_crown', 'G', 0, '0:-6 .5:-6 .75:-40 1:-38', { v: '0:0 .5:1!' })], sfx: [[0.35, 'rustle'], [0.5, 'gift']] });
A('birthday', 'Ulang tahun', 2800, 'cheerful', { al: '~.15,4,.2', ar: '~.15,4,.2,.5', ex: 1, by: '^-2,4', rot: '~.04,2' }, { p: [P('cake', 'G', 0, -5, { f: '~.5,8,.5' }), P('hat', 'H', 0, -3)], sfx: [[0.05, 'birthday']] });
A('noodle', 'Makan mi', 2000, 'eating', { al: -0.2, ex: -2, ar: '0:-.3 .25:.3 .4:.3 .55:-.3 .8:.3 1:-.3', ly: 0.5 }, { loop: 1, p: [P('noodle', 'G', 0, -6)], sfx: [[0.3, 'slurp'], [0.8, 'slurp']], e: 2 });
A('cookie', 'Makan kue', 1800, 'yummy', { ar: '0:-.4 .2:.25 .7:.25 1:-.4', ex: '0:0 .2:-3 .7:-3 1:0' }, { p: [P('cookie', 'R', 1, -2, { f: '0:0 .4:1!' })], sfx: [[0.3, 'munch'], [0.5, 'munch']], e: 1.5 });
A('icecream', 'Makan es krim', 2100, 'yummy', { ar: 0.25, ex: '~1.5,3,-1', rot: '~.06,3', side: 0.4 }, { loop: 1, p: [P('icecream', 'R', 2, -5)], sfx: [[0.3, 'munch']], e: 1 });
A('water_plant', 'Menyiram tanaman', 2200, 'caring', { ar: '0:-.4 .2:.2 .85:.2 1:-.4', ex: 2, side: 0.7, ly: 0.5 }, { p: [P('plant', 'G', 29, -4, { f: '0:0 .7:1!' }), P('can', 'R', 3, -2, { r: '0:0 .25:.5 .8:.5 1:0' }), P('board:drops', 'G', 27, -14, { k: '0:0 1:1', v: '0:0 .25:1! .8:0!' })], sfx: [[0.25, 'pour']] });
A('paper_plane', 'Pesawat kertas', 2000, 'amazed', { ar: '0:.6 .15:.9 .25:-.2 .5:-.8', ex: 3, side: 0.7, lx: 1, ly: '0:0 .5:-.8 1:0' }, { p: [P('plane', 'G', '0:14 .15:10 .25:18 1:62', '0:-22 .25:-24 .5:-46 .75:-34 1:-44', { r: '0:-.2 .5:-.4 .75:.3 1:-.2' })], sfx: [[0.2, 'whoosh']] });
A('kite', 'Bermain layang-layang', 2600, 'daydream', { ar: '~.12,2,.7', ex: 2, lx: 0.8, ly: -1, by: '^-1,2' }, { loop: 1, p: [P('board:kiteline', 'R', 0, 0, { k: '0:0 1:1' }), P('kite', 'G', '~4,1,36', '~4,2,-66', { r: '~.3,1,.3' })], sfx: [[0, 'wind']] });
A('dumbbell', 'Angkat beban', 1500, 'stubborn', { al: '~.5,1,.5', ar: '~.5,1,.5', ex: 2, sy: '~.08,1,1', lh: 0.8 }, { loop: 1, p: [P('dumbbell', 'H', 0, '~7,1,-3')], e: -2, sfx: [[0.6, 'effort']] });
A('sweep', 'Menyapu', 1300, 'neutral', { ar: '~.3,1', al: '~.3,1,-.2', ex: 1, bx: '~4,1', ll: '^2,2', lr: '^2,2,0,.5' }, { loop: 1, v: 10, p: [P('broom', 'R', 3, 3, { r: '~.35,1' })], sfx: [[0.1, 'sweep']] });
A('stargaze', 'Melihat bintang', 3000, 'amazed', { lh: 0.4, ar: 0.3, ex: 1, side: 0.6, lx: 1, ly: -0.8, by: '~.8,1' }, { loop: 1, p: [P('telescope', 'G', 22, -14), P('board:stars', 'G', 30, -66, { k: '0:0 1:1', back: true })], e: 0.5 });
A('paint', 'Melukis kanvas', 2600, 'inspired', { ar: '~.4,2,.2', ex: '~2,3,1', side: 0.8, lx: 1 }, { p: [P('easel', 'G', 33, -6, { f: '0:0 .55:1!' }), P('pencil', 'R', 3, -2)], sfx: [[0.2, 'write'], [0.55, 'pop']] });
A('cube', 'Memutar kubus warna', 1500, 'calculating', { al: '~.15,3,-.1', ar: '~.15,3,-.1,.5', ex: -2, ly: 0.8 }, { loop: 1, p: [P('cube', 'G', 0, -11, { f: '0:0 .5:1! 1:0!', r: '0:0 .4:0 .5:.6 .6:0 1:0' })], sfx: [[0.45, 'tick']] });
A('phone', 'Main ponsel', 2400, 'gotmail', { ar: 0, ex: -2, ly: 0.8, lx: 0.6, al: '~.1,6,-.1' }, { loop: 1, p: [P('phone', 'R', 0, -3)], sfx: [[0.02, 'message']] });
A('guitar', 'Bermain gitar', 1200, 'singing', { ar: '~.25,3,-.2', al: 0.2, ex: 0, rot: '~.06,1', by: '^-1.5,2' }, { loop: 1, p: [P('guitar', 'G', 1, -10)], sfx: [[0, 'strum'], [0.5, 'strum']] });
A('sing', 'Karaoke', 1600, 'singing', { ar: 0.25, ex: -2, al: '~.4,1,.4', rot: '~.12,1', talk: 1 }, { loop: 1, p: [P('mic', 'R', 1, -3)], sfx: [[0, 'sing'], [0.5, 'sing']] });
A('trophy', 'Mengangkat piala', 1900, 'triumphant', { al: 1, ar: 1, ex: 1, by: '^-6,3' }, { p: [P('trophy', 'H', 0, '^-2,3,-9')], sfx: [[0.05, 'celebrate']] });
A('nap', 'Rebahan', 4000, 'nodoff', { sy: '~.04,1,.8', sx: 1.12, lh: 0, by: -3, al: -0.9, ar: -0.9 }, { loop: 1, p: [P('pillow', 'G', 0, -2)], e: 3 });
A('bubblegum', 'Meniup balon karet', 1900, 'bubblegum', { sx: '0:1 .7:1.12 .75:1 1:1', ly: 0.4 }, { p: [P('board:gum', 'G', 0, -13, { k: '0:0 .72:1 .75:0! 1:0' })], sfx: [[0.73, 'pop']] });
A('juggle', 'Juggling', 1200, 'nervous', { al: '~.25,2,.1', ar: '~.25,2,.1,.5', ex: 2, lx: '~1,1', ly: -0.8 }, { loop: 1, p: [P('ball', 'G', '~15,1', '^-24,1,-20'), P('disc', 'G', '~15,1,0,.33', '^-24,1,-20,.33'), P('cookie', 'G', '~15,1,0,.66', '^-24,1,-20,.66')], sfx: [[0, 'tick'], [0.5, 'tick']] });
A('magic', 'Trik sulap', 2200, 'mischief', { ar: '0:-.8 .2:.8 .4:.2 .5:.8 1:.3', ex: 3, by: '0:0 .5:0 .6:-5 .7:0' }, { p: [P('hat', 'G', 26, -4, { r: 3.14159 }), P('wand', 'R', 3, -3, { r: '~.5,2' }), P('duck', 'G', 26, '0:-4 .5:-4 .7:-18 1:-16', { v: '0:0 .5:1!', back: true })], sfx: [[0.5, 'magic'], [0.7, 'quack']] });
A('fishing', 'Memancing', 3000, 'waiting', { lh: 0.1, ar: '0:.2 .7:.2 .78:.7 1:.7', ex: 2, side: 0.8, lx: 1, ly: '0:.6 .75:.6 .85:-.4 1:-.4' }, { p: [P('chair', 'G', -3, -3, { back: true }), P('rod', 'R', 5, -5), P('fish', 'R', 14, '0:14 .75:14 .85:4 1:4', { v: '0:0 .76:1!', r: '~.4,6,1.2' })], sfx: [[0.76, 'splash']], e: 0.5 });
A('mail', 'Menerima surat', 1700, 'gotmail', { al: '0:-.8 .4:.1 1:.1', ar: '0:-.8 .4:.1 1:.1', ex: -2, ly: '0:-1 .4:.7 1:.7' }, { p: [P('envelope', 'G', 0, '0:-70 .4:-13 1:-13', { r: '0:-.6 .2:.5 .4:0' })], sfx: [[0.38, 'message']] });

// ───────────── Sosial
cat = 'sosial';
A('greet', 'Menyapa teman', 1400, 'seefriend', { ar: '~.35,3,.6', ex: 2, side: 0.6, by: '^-3,2', talk: 1 }, { sfx: [[0.05, 'friend']] });
A('highfive', 'Tos', 900, 'cheerful', { ar: '0:-.8 .35:.8 .6:.8 1:-.8', ex: '0:0 .35:5 .6:5 1:0', side: 0.8, bx: '0:0 .35:3 .6:3 1:0', by: '0:0 .2:0 .35:-6 .55:0' }, { sfx: [[0.35, 'highfive']] });
A('hug', 'Berpelukan', 2000, 'loved', { al: 0.05, ar: 0.05, ex: '0:0 .25:5 .8:5 1:0', side: 0.8, rot: '0:0 .25:.12 .8:.12 1:0', lid: '0:0 .3:1 .8:1 1:0' }, { sfx: [[0.25, 'touch']] });
A('chat', 'Mengobrol', 1400, 'chatting', { side: 0.7, lx: 0.7, talk: 1, ar: '~.3,1,-.3', by: '^-1,3' }, { loop: 1 });
A('listen', 'Mendengarkan teman', 1800, 'listening', { side: 0.7, lx: 0.7, by: '^1,1', ar: 0.35, ex: -4 }, { loop: 1 });
A('laugh_together', 'Tertawa bareng', 1300, 'laughing2', { side: 0.4, rot: '~-.1,4,-.06', by: '^-2,6', al: -0.2, ar: -0.2, ex: -2 }, { sfx: [[0.02, 'laugh']] });
A('rps_shake', 'Suit: ancang-ancang', 1200, 'wantplay', { ar: '^.7,3,-.5', ex: 2, side: 0.7 }, { p: [P('rock', 'R', 3, 0)], sfx: [[0.15, 'tick'], [0.5, 'tick'], [0.83, 'tick']] });
A('rps_rock', 'Suit: batu', 1200, 'stubborn', { ar: 0.05, ex: 4, side: 0.7 }, { p: [P('rock', 'R', 4, 0)], sfx: [[0, 'pop']] });
A('rps_paper', 'Suit: kertas', 1200, 'hopeful', { ar: 0.05, ex: 4, side: 0.7 }, { p: [P('paper', 'R', 4, -1)], sfx: [[0, 'pop']] });
A('rps_scissors', 'Suit: gunting', 1200, 'teasing', { ar: 0.05, ex: 4, side: 0.7 }, { p: [P('scissors', 'R', 4, -1)], sfx: [[0, 'pop']] });
A('throw', 'Melempar', 800, 'playing', { ar: '0:-.8 .4:1 .55:0 1:-.8', ex: '0:0 .4:-2 .55:5 1:0', rot: '0:0 .4:-.22 .55:.2 1:0', side: 0.7 }, { sfx: [[0.5, 'throw']] });
A('catch', 'Menangkap', 900, 'amazed', { al: '0:.4 .5:.3 .6:0 1:-.8', ar: '0:.4 .5:.3 .6:0 1:-.8', ex: '0:5 .6:-1 1:0', side: 0.7, by: '0:0 .4:0 .5:-4 .65:0', ly: -0.5 }, { sfx: [[0.55, 'catch']] });
A('give_gift', 'Memberi hadiah', 1700, 'shy', { al: 0, ar: 0.05, ex: '0:0 .3:4 1:4', side: 0.7, rot: 0.08 }, { p: [P('gift', 'R', 5, -4)], sfx: [[0.3, 'gift']] });
A('exchange_book', 'Bertukar buku', 1600, 'grateful', { ar: '0:-.4 .4:.1 .7:.1 1:-.4', ex: '0:0 .4:5 .7:5 1:0', side: 0.8 }, { p: [P('bookClosed', 'R', 3, -3, { v: '0:1 .55:0!' }), P('book', 'R', 5, -3, { v: '0:0 .55:1!' })], sfx: [[0.5, 'page']] });
A('tag', 'Kejar-kejaran: kena!', 800, 'teasing', { ar: '0:-.2 .3:.2 .5:.2 1:-.8', ex: '0:0 .3:6 .5:6 1:0', rot: '0:0 .3:.3 .5:.3 1:0', side: 1 }, { sfx: [[0.3, 'boop']] });
A('whisper', 'Berbisik', 1700, 'whispering', { side: 0.8, rot: 0.16, ar: 0.35, ex: -2, talk: 1 }, { sfx: [[0.1, 'whisper'], [0.5, 'whisper']] });
A('dance_pair', 'Menari berpasangan', 1400, 'laughing2', { bx: '~6,1', side: '~.7,1', rot: '~.12,2', ar: 0.35, ex: 4, al: '~.5,2,.2', by: '^-4,4' }, { loop: 1, sfx: [[0, 'pop'], [0.5, 'pop']] });
A('jump_pair', 'Lompat bersama', 800, 'playing', { by: '^-17,1', al: 0.8, ar: 0.8, ex: 2, sy: '0:.8 .2:1.12 .8:1.05 1:.8', lh: '0:1 .5:.5 1:1' }, { loop: 1, sfx: [[0, 'jump']] });
A('call_friend', 'Memanggil teman', 1500, 'cheering', { al: 0.4, ar: 0.4, ex: -2, sy: '^.12,2,1', side: 0.7, talk: 1 }, { sfx: [[0.05, 'call'], [0.5, 'call']] });
A('wait_friend', 'Menunggu teman', 2600, 'waiting', { ll: '0:0 .1:3 .2:0 .3:3 .4:0 .5:3 .6:0 1:0', lx: '0:.8 .6:.8 .7:-.6 1:.8', al: -0.2, ex: -3, ar: -0.2 }, { loop: 1, sfx: [[0.1, 'tick']] });
A('read_together', 'Membaca bersama', 2800, 'listening', { lh: 0.1, side: 0.6, lx: 0.8, ly: 0.8, ar: 0, ex: 1, rot: '~.03,1' }, { loop: 1, p: [P('book', 'R', 6, 2)], sfx: [[0.7, 'page']] });
A('comfort', 'Menepuk bahu teman', 1600, 'caring', { ar: '^.3,3,.1', ex: 4, side: 0.8 }, { sfx: [[0.2, 'touch']] });

// ───────────── Kursor
cat = 'kursor';
A('chase', 'Mengejar kursor', 420, 'wantplay', { by: '^-5,2', ll: '~5,1', lr: '~5,1,0,.5', side: 1, rot: 0.2, ar: '~.2,2,.4', al: '~.2,2,.4,.5', ex: 4 }, { loop: 1, v: 120, e: -1.5, sfx: [[0, 'step']] });
A('pounce', 'Menerkam kursor', 1100, 'playful', { sy: '0:1 .3:.6 .45:1.2 .75:1 .85:.75 1:1', by: '0:0 .32:0 .6:-24 .85:0 1:0', bx: '0:0 .1:-2 .2:2 .3:-2 .6:8 1:8', al: '0:-.8 .45:.6 .85:-.5 1:-.8', ar: '0:-.8 .45:.6 .85:-.5 1:-.8', ex: 4 }, { sfx: [[0.33, 'jump'], [0.85, 'land']] });
A('flee', 'Kabur dari kursor', 340, 'panic', { by: '^-3,2', ll: '~6,1', lr: '~6,1,0,.5', side: 1, rot: -0.12, al: '~.2,3,.85', ar: '~.2,3,.85,.5', ex: 3 }, { loop: 1, v: 140, e: -1.5, sfx: [[0, 'step']] });
A('point_cursor', 'Menunjuk kursor', 1500, 'amazed', { ar: '0:-.8 .2:.6 .85:.6 1:-.8', ex: '0:0 .2:6 .85:6 1:0', by: '^-3,3', side: 0.6 }, { sfx: [[0.18, 'cursor']] });
A('ignore_cursor', 'Pura-pura tak melihat', 2600, 'pretending', { side: -0.8, al: -0.6, ar: -0.6, ex: -2, ll: '0:0 .5:0 .6:3 .7:0 .8:3 .9:0', rot: '~.04,2' }, { sfx: [[0.1, 'whistle']] });
A('seek_count', 'Menghitung petak umpet', 2600, 'calculating', { turn: 1, al: 0.6, ar: 0.6, ex: -3, by: '^-1,3' }, { sfx: [[0.05, 'tick'], [0.35, 'tick'], [0.65, 'tick']] });
A('startle_jump', 'Lompat karena kursor', 700, 'startled', { by: '0:0 .1:0 .4:-16 .75:0', sy: '0:1 .08:.7 .25:1.25 .8:.8 1:1', al: 1, ar: 1, ex: 3, sw: '~3,3' }, { sfx: [[0.08, 'surprise']] });
A('swat', 'Menepuk kursor', 900, 'teasing', { ar: '~.6,3,.4', ex: '~2,3,4', side: 0.8, rot: '~.08,3' }, { sfx: [[0.1, 'whoosh'], [0.5, 'whoosh']] });
A('found_you', 'Ketemu!', 1200, 'laughing', { al: '0:1 1:.8', ar: '0:1 1:.8', ex: 3, by: '0:8 .2:-12 .5:0 .65:-4 .8:0', sy: '0:.6 .2:1.2 .5:.85 1:1' }, { sfx: [[0.1, 'cursor']] });
A('puff_rest', 'Istirahat ngos-ngosan', 2200, 'exhausted', { lh: 0.1, sy: '~.09,4,.94', sx: '~.05,4,1.02,.5', al: -1, ar: -1 }, { loop: 1, e: 2 });

// ───────────── Ngambek
cat = 'ngambek';
A('sulk_squint', 'Menyipitkan mata', 2200, 'suspicious', { al: -0.15, ar: -0.15, ex: -4, rot: '0:0 .3:.08 1:.08', sy: 0.96 });
A('stomp', 'Menginjak lantai', 1400, 'annoyed', { ll: '0:0 .12:7 .2:0 .45:7 .53:0 .78:7 .86:0', by: '0:0 .12:-1 .2:1 .45:-1 .53:1 .78:-1 .86:1 1:0', al: -0.2, ar: -0.2, ex: -4 }, { sfx: [[0.2, 'stomp'], [0.53, 'stomp'], [0.86, 'stomp']] });
A('tap_watch', 'Mengetuk jam tangan', 1800, 'impatient', { al: 0.05, ex: -2, ar: '0:.3 .2:0 .3:.3 .4:0 .5:.3 .6:0 1:.2', ly: 0.5, lx: -0.6 }, { p: [P('watch', 'L', 1, -1)], sfx: [[0.2, 'tick'], [0.4, 'tick'], [0.6, 'tick']] });
A('sign_still', 'Papan "Masih di situ?"', 3000, 'suspicious', { al: 0.95, ar: 0.95, ex: 2 }, { p: [P('sign:q', 'H', 0, '0:10 .12:-13 1:-13', { text: 'MASIH DI|SITU?' })], sfx: [[0.08, 'pop']] });
A('sign_ignored', 'Papan "Aku dicuekin!"', 3000, 'ignored', { al: 0.95, ar: 0.95, ex: 2, by: '0:0 .4:0 .45:-3 .5:0 .55:-3 .6:0' }, { p: [P('sign:err', 'H', 0, '0:10 .12:-13 1:-13', { text: 'AKU|DICUEKIN!' })], sfx: [[0.08, 'angry']] });
A('laptop_slam', 'Menutup laptop kesal', 1300, 'offended', { lh: 0.15, al: '0:-.3 .3:.4 .42:-.7 1:-.7', ar: '0:-.3 .3:.4 .42:-.7 1:-.7', side: '0:0 .6:-.9 1:-.9', lid: '0:0 .6:1 1:1' }, { p: [LAP('0:3 .4:0!')], sfx: [[0.41, 'laptop_close']] });
A('turn_away', 'Membuang muka', 1600, 'offended', { side: '0:0 .3:-1 1:-1', rot: '0:0 .3:-.12 1:-.12', al: -0.1, ar: -0.1, ex: -4, lid: '0:0 .3:1 1:1' }, { sfx: [[0.25, 'hmph']] });
A('sulk_back', 'Duduk membelakangi layar', 4000, 'sulking', { turn: 1, lh: 0.05, sy: '~.03,1,.93', rot: '0:0 .6:0 .65:.05 .7:-.05 .75:0' }, { loop: 1, e: 0.6 });
A('peek_back', 'Mengintip apa kamu kembali', 2600, 'caught', { turn: '0:1 .3:0! .7:1!', lh: 0.05, side: '0:0 .3:1 .7:1', lx: 1, sy: 0.94 }, { sfx: [[0.3, 'pop']] });
A('kick_pebble', 'Menendang kerikil', 1700, 'lonely', { lr: '0:0 .3:0 .4:6 .5:0', side: 0.6, ly: 0.9, rot: 0.06 }, { p: [P('board:pebble', 'G', '0:12 .4:12 1:48', '0:-1 .4:-1 .55:-6 .7:-1 .8:-3 .9:-1', { k: 1 })], sfx: [[0.4, 'tick']] });
A('embarrassed', 'Malu ketahuan ngambek', 1700, 'shy', { al: 0.4, ar: 0.4, ex: -5, rot: '~.08,2', sy: 0.94, side: '0:.6 .4:-.6 .8:0' }, { sfx: [[0.1, 'boop']] });

export const ANIM = new Map(ANIMATIONS.map((a) => [a.id, a]));
