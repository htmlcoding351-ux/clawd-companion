/**
 * Aset sprite orisinal, ditulis sebagai peta piksel. Setiap huruf = satu warna palet.
 * Sprite dipanggang sekali menjadi PixBuf (dengan garis luar otomatis) lalu dipakai ulang oleh semua animasi.
 */
import { PixBuf, type RGB } from './pixels';

export const PAL: Record<string, RGB> = {
  k: 0x2b2233, w: 0xffffff, g: 0xb8bccb, G: 0x6e7288, r: 0xe5484d, R: 0xa32a3a, o: 0xf08a3c, y: 0xffd24a, Y: 0xd99a1c,
  e: 0x4fbf67, E: 0x2c7a45, b: 0x4a8df0, B: 0x2a4fa8, p: 0xff8fb8, P: 0xd4507f, v: 0x9a6bea, V: 0x5f3bb0, n: 0xa56a3a,
  N: 0x6b4024, t: 0xe8c9a0, c: 0x6fe0e8, s: 0xfff1dc,
};
export const INK: RGB = PAL.k;

/** Beberapa frame dipisah dengan "|" pada satu baris tersendiri. */
const RAW: Record<string, string> = {
  laptop: `
gggggggggggggggggg
GGGGGGGGGGGGGGGGGG
|
..GGGGGGGGGGGGGG..
.GggggggggggggggG.
gggggggggggggggggg
GGGGGGGGGGGGGGGGGG
|
GGGGGGGGGGGGGGGGGG
GggggggggggggggggG
GggggggggggggggggG
GgggggggGGgggggggG
GgggggggGGgggggggG
GgggggggGGgggggggG
GggggggggggggggggG
GggggggggggggggggG
gggggggggggggggggg
GGGGGGGGGGGGGGGGGG
|
cccccccccccccccccc
cggggggggggggggggc
cggggggggggggggggc
cgggggggoogggggggc
cgggggggoogggggggc
cgggggggoogggggggc
cggggggggggggggggc
cggggggggggggggggc
gggggggggggggggggg
GGGGGGGGGGGGGGGGGG`,
  laptopSide: `
.........GG
........Gc.
.......Gc..
......Gc...
.....Gc....
ggggggggg..
GGGGGGGGG..`,
  book: `
.bbbbbb.bbbbbb.
bwwwwwwbwwwwwwb
bwGGGGwbwGGGGwb
bwwwwwwbwwwwwwb
bwGGGwwbwGGGGwb
bwwwwwwbwwwwwwb
bbbbbbbbbbbbbbb
|
.bbbbbb.bbbbbb.
bwwwwwwwwwwwwwb
bwGGGGwwwGGGGwb
bwwwwwwwwwwwwwb
bwGGGwwwGGGGwwb
bwwwwwwbwwwwwwb
bbbbbbbbbbbbbbb`,
  bookClosed: `
rrrrrrr
ryyyyyr
rrrrrrr
rrrrrrr
rrrrrrr
wwwwwww
RRRRRRR`,
  doc: `
wwwwwww..
wbbbbwww.
wwwwwwwww
wGGGGGGww
wwwwwwwww
wGGGGwwww
wwwwwwwww
wGGGGGGww
wwwwwwwww`,
  pencil: `
......pp
.....yyp
....yyy.
...yyy..
..yyy...
.tyy....
.kt.....`,
  notepad: `
G.G.G.G.G
yyyyyyyyy
ywwwwwwwy
ywGGGGGwy
ywwwwwwwy
ywGGGwwwy
ywwwwwwwy
yyyyyyyyy`,
  glass: `
g.....g
gbbbbbg
gbbbbbg
gbbbbbg
gbbbbbg
.ggggg.`,
  mug: `
wwwwww..
wNNNNwww
wwwwww.w
wrrrrwww
wwwwww..
.wwww...`,
  gamepad: `
..GGGGGGGGG..
.GGgGGGGGrGG.
GGgggGGGbGyGG
GGGgGGGGGeGGG
GGG.......GGG
.G.........G.`,
  ball: `
..rrrr..
.rrwwrr.
rrwwrrrr
rrwrrrrr
wwwwwwww
bbbbbbbb
.bbbbbb.
..bbbb..`,
  yoyo: `
.rrr.
rrwrr
rwYwr
rrwrr
.rrr.`,
  balloon: `
..rrrrr..
.rrwwrrr.
rrwrrrrrr
rrwrrrrrr
rrrrrrrrr
.rrrrrrr.
..rrrrr..
...rrr...
....R....`,
  umbrella: `
.......G.......
....bbbwbbb....
..bbbbbwwbbbb..
.bbbbbwwwwbbbb.
bbbbbbwwwwbbbbb
b.bb.bwwwwb.bb.
.......G.......
.......G.......
.......G.......
.......G.......
.......G.......
.......G.......
.......G.G.....
.......GGG.....`,
  camera: `
..GGG.....
kkkkkkkkkk
kkkgggkkrk
kkgbbbgkkk
kkgbcbgkkk
kkkgggkkkk
kkkkkkkkkk
|
..www.y.y.
kkkkkkkkkk
kkkgggkkyk
kkgcwcgkkk
kkgwwwgkkk
kkkgggkkkk
kkkkkkkkkk`,
  skateboard: `
vv..................vv
.vvvvvvvvvvvvvvvvvvvv.
...GG............GG...
..GwwG..........GwwG..
...GG............GG...`,
  gift: `
...yy.yy...
....yyy....
ppppyyypppp
ppppyyypppp
.PPPyyyPPP.
.pppyyyppp.
.pppyyyppp.
.pppyyyppp.
|
.ppp.......
...pppyy...
......ppyyp
...........
.PPPyyyPPP.
.pppyyyppp.
.pppyyyppp.
.pppyyyppp.`,
  cake: `
.....y.....
.....o.....
.....w.....
..wwwwwww..
.wppwpppwp.
ppppppppppp
wwwwwwwwwww
ttttttttttt
ttrttrttrtt
ttttttttttt
|
....y......
.....y.....
.....w.....
..wwwwwww..
.wppwpppwp.
ppppppppppp
wwwwwwwwwww
ttttttttttt
ttrttrttrtt
ttttttttttt`,
  watch: `
..NNN..
.yyyyy.
ywwkwwy
ywwkkwy
ywwwwwy
.yyyyy.
..NNN..`,
  magnifier: `
.GGGG....
GccwcG...
GcwccG...
GccccG...
.GGGG....
....nn...
.....nn..
......nn.`,
  wrench: `
.g..g...
gg..gg..
gggggg..
.gggg...
..ggg...
...ggg..
....ggg.
.....gg.`,
  hammer: `
GGGGGG.
GGGGGGG
..nn...
..nn...
..nn...
..nn...`,
  rocket: `
...r...
..rrr..
..www..
.wwbww.
.wwbww.
.wwwww.
rrwwwrr
r.www.r
..yoy..
...o...
|
...r...
..rrr..
..www..
.wwbww.
.wwbww.
.wwwww.
rrwwwrr
r.www.r
..oyo..
..oyo..`,
  bug: `
k.....k
.k.k.k.
..eee..
keEeEek
.eeeee.
keEeEek
..eee..
.k...k.
|
.k...k.
..k.k..
..eee..
.eEeEe.
keeeeek
.eEeEe.
k.eee.k
..k.k..`,
  duck: `
...yyy...
..yykyy..
..yyyooo.
y..yyy...
yyyyyyyy.
yyyYYyyy.
.yyyyyy..`,
  server: `
GGGGGGGGGGG
GkkkkkkkkeG
GGGGGGGGGGG
GkkkkkkkkeG
GGGGGGGGGGG
GkkkkkkkkrG
GGGGGGGGGGG
GkkkkkkkkeG
GGGGGGGGGGG
|
GGGGGGGGGGG
GkkkkkkkkyG
GGGGGGGGGGG
GkkkkkkkkeG
GGGGGGGGGGG
GkkkkkkkkeG
GGGGGGGGGGG
GkkkkkkkkbG
GGGGGGGGGGG`,
  noodle: `
..n.......
...n..n...
.yyyyyyyy.
rrrrrrrrrr
rwwrrwwrrr
.rrrrrrrr.
..rrrrrr..`,
  cookie: `
.nnnn.
nnNnnn
nnnnNn
nNnnnn
nnnNnn
.nnnn.
|
.nn...
nnNn..
nnnnn.
nNnnnn
nnnNnn
.nnnn.`,
  icecream: `
..ppp..
.ppwpp.
.ppppp.
sssssss
.ttttt.
.tntnt.
..ttt..
..tnt..
...t...`,
  plant: `
..e...e..
.eee.eee.
..eEeEe..
...eEe...
....E....
..nnnnn..
..nnnnn..
...nnn...
|
..y...p..
.yryeprp.
..yEeEp..
..eeEee..
....E....
..nnnnn..
..nnnnn..
...nnn...`,
  can: `
...bbbb...
b..b..b...
bbbbbbbb..
..bbbbbb..
..bbbbbb..
..bbbbbb..`,
  plane: `
w........
wwww.....
.wwwwww..
.gwwwwwww
.ggww....
..g......`,
  kite: `
...r...
..rry..
.rrryy.
rrrryyy
.bbbee.
..bbe..
...b...
...v...
..v....
...v...`,
  dumbbell: `
GG........GG
GGG......GGG
GGGggggggGGG
GGG......GGG
GG........GG`,
  broom: `
....n....
....n....
....n....
....n....
....n....
....n....
....n....
..yyyyy..
.yyyyyyy.
yyYyYyYyy
yyYyYyYyy`,
  telescope: `
.........BB
......bbbBB
...bbbbbbB.
yybbbbb....
yyb.G......
...G.G.....
..G...G....
.G.....G...`,
  easel: `
......n......
.nnnnnnnnnnn.
.nwwwwwwwwwn.
.nwwwwwwwwwn.
.nwwwwwwwwwn.
.nwwwwwwwwwn.
.nnnnnnnnnnn.
..n...n...n..
.n....n....n.
n.....n.....n
|
......n......
.nnnnnnnnnnn.
.nwwwwwwyywn.
.nwwwwwwyywn.
.nwweewwwwwn.
.neeeeeeeeen.
.nnnnnnnnnnn.
..n...n...n..
.n....n....n.
n.....n.....n`,
  cube: `
rrGbbGyy
rrGbbGyy
GGGGGGGG
eeGrrGbb
eeGrrGbb
GGGGGGGG
yyGeeGrr
yyGeeGrr
|
yyGrrGee
yyGrrGee
GGGGGGGG
bbGyyGrr
bbGyyGrr
GGGGGGGG
eeGbbGyy
eeGbbGyy`,
  phone: `
kkkkk
kccck
kcwck
kccck
kwcck
kccck
kkgkk`,
  guitar: `
...........GG
..........nn.
.........nn..
..NNN...nn...
.NNNNNNnn....
NNNkkNNN.....
NNNkkNNN.....
.NNNNNNN.....
..NNNNN......`,
  mic: `
.GGG.
GgggG
GgggG
.GGG.
..k..
..k..
..k..`,
  trophy: `
y.yyyyy.y
yyyywyyyy
y.yywyy.y
.yyyyyyy.
...yyy...
....y....
...YYY...
..NNNNN..`,
  pillow: `
.wwwwwwwwwwwwwwwwwwwwwwww.
wwccwwwwwwwwccwwwwwwwwccww
wwwwwwwccwwwwwwwwccwwwwwww
.gggggggggggggggggggggggg.`,
  box: `
tttttttttttttttttttttttttttttttt
tnnnnnnnnnnnnnttttnnnnnnnnnnnnnt
nnnnnnnnnnnnnnttttnnnnnnnnnnnnnn
nnnnnnnnnnnnnnttttnnnnnnnnnnnnnn
nnnnnnnnnnnnnnttttnnnnnnnnnnnnnn
nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn
nnnkknknnkknnnnnnnnnnnnnnnkknnnn
nnnknnknnknknnnnnnnnnnnnnkkkknnn
nnnkknknnkknnnnnnnnnnnnnnnkknnnn
nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn
nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn
nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn
nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn
nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn
nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn
NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN`,
  bush: `
........eeee......eee.......
.....eeeeeeeee..eeeeeee.....
...eeeEeeeeeeeeeeeeEeeeee...
..eeeeeeeeEeeeeeeeeeeeeeee..
.eeEeeeeeeeeeeEeeeeeeeEeeee.
.eeeeeeeeeeeeeeeeeEeeeeeeee.
eeeeeeEeeeEeeeeeeeeeeeeEeeee
eeEeeeeeeeeeeeEeeeeEeeeeeeee
eeeeeeeeeeeeeeeeeeeeeeeeeEee
eeeeEeeeeEeeeeEeeeeeEeeeeeee
EeeeeeeeeeeeeeeeEeeeeeeeeeeE
EEeEeeeEeeEEeeeeeeEeeeEeeEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEE`,
  hat: `
...kkkkkk...
...kkkkkk...
...kkkkkk...
...rrrrrr...
kkkkkkkkkkkk`,
  wand: `
yy......
yykk....
..kkk...
....kkk.
.....kww
......ww`,
  rod: `
...........n
..........n.
.........n..
........n...
......nn....
....nn......
..NN........
.NN.........`,
  fish: `
b..bbbb..
bbbbbbwb.
bbbbbbkbb
bbcbbbbb.
b..bbbb..`,
  chair: `
nn.........
nn.........
nn.........
nnnnnnnnnnn
nn.......nn
nn.......nn`,
  disc: `
..bbb..
.bbbbb.
bbbwbbb
.bbbbb.
..bbb..`,
  envelope: `
wwwwwwwwwww
wGwwwwwwwGw
wwGwwrwwGww
wwwGrrrGwww
wwwwwrwwwww
wwwwwwwwwww`,
  stamp: `
eeeeeee
eeeeewe
eeeewee
ewewwee
eewweee
eeeeeee`,
  rock: `
.sss..
sssss.
ssssss
ssssss
.ssss.`,
  paper: `
s.s.s.
s.s.s.
s.s.ss
ssssss
ssssss
.ssss.`,
  scissors: `
s...s.
ss.ss.
.sss..
.sssss
.sssss
..sss.`,
  // --- aksesori ---
  acc_glasses: `
kkkkkkk..kkkkkkk
k.....kkkk.....k
k.....k..k.....k
k.....k..k.....k
k.....k..k.....k
kkkkkkk..kkkkkkk`,
  acc_cap: `
......bbbbbbbb......
....bbbbbbbbbbbb....
...bbbbbwwbbbbbbb...
...bbbbbwwbbbbbbb...
...BBBBBBBBBBBBBBBBB`,
  acc_beanie: `
.........ww.........
.......rrrrrr.......
.....rrrrrrrrrr.....
....rrwrrwrrwrrr....
...RRRRRRRRRRRRRR...`,
  acc_headphones: `
.......GGGGGGGGGGGG.......
....GGGG..........GGGG....
..GGG................GGG..
.GG....................GG.
GG......................GG
vv......................vv
vvv....................vvv
vvv....................vvv
vvv....................vvv
vv......................vv`,
  acc_bow: `
pp...pp
pppPppp
pppPppp
pp...pp`,
  acc_scarf: `
rrrrrrrrrrrrrrrrrrrrrrrr
rRrrRrrRrrRrrRrrRrrRrrRr
................rrrr....
................rRrr....
................wwww....`,
  acc_crown: `
y...y...y
yy.yyy.yy
yyyyyyyyy
yryybyyry
YYYYYYYYY`,
  acc_wizard: `
.........v......
........vv......
.......vvv......
......vyvv......
.....vvvvvv.....
....vvvvvyvv....
...VVVVVVVVVV...
.vvvvvvvvvvvvvv.`,
  acc_tie: `
.bbb.
..b..
.bBb.
.bBb.
.bbb.
..b..`,
  acc_flower: `
.p.p.
ppypp
.ypy.
ppypp
.p.p.`,
  acc_beret: `
..........P.........
.....pppppppppp.....
...ppppppppppppppp..
..pppppppppppppppp..
....PPPPPPPPPPPP....`,
  acc_antenna: `
...y....
...yy...
...G....
...G....
..GGG...`,
  acc_goggles: `
NNNNNNNNNNNNNNNNNNNNNNNN
...GGGGGGG....GGGGGGG...
...GcccccG....GcccccG...
...GGGGGGG....GGGGGGG...`,
  acc_bandana: `
eeeeeeeeeeeeeeeeeeeeeeeeee
eewweeeewweeeewweeeewweeee
........................EE
.........................E`,
  acc_headset: `
....GGGGGGGGGGGGGGGG....
..GG................GG..
.G....................G.
G......................G
ee....................ee
ee....................ee
ee....................ee
G.......................
.GGGk...................`,
};

const cache = new Map<string, PixBuf[]>();
export const SPRITE_IDS = Object.keys(RAW);

/** Ambil semua frame sebuah sprite (dipanggang sekali, lalu di-cache). */
export function sprite(id: string): PixBuf[] {
  let f = cache.get(id);
  if (f) return f;
  const raw = RAW[id];
  if (!raw) throw new Error(`Sprite tidak dikenal: ${id}`);
  f = raw.trim().split(/\n\|\n/).map((fr) => {
    const rows = fr.split('\n');
    const w = Math.max(...rows.map((r) => r.length));
    const b = new PixBuf(w + 2, rows.length + 2);
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') b.px(x + 1, y + 1, PAL[ch]); }));
    if (!id.startsWith('acc_')) b.outline(INK);
    return b;
  });
  cache.set(id, f);
  return f;
}
