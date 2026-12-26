/** Expression Engine: tiap ekspresi = mata + mulut + gerak badan + efek visual. Data murni. */
export type BodyMod = 'breathe' | 'bounce' | 'shake' | 'tremble' | 'sway' | 'droop' | 'puff' | 'lean' | 'hop' | 'wobble' | 'shrink' | 'stretch' | 'nod' | 'headshake' | 'float' | 'melt' | 'stomp' | 'jolt' | 'tilt' | 'pulse';
export interface Expression {
  id: string; label: string; group: ExprGroup; eyes: string; mouth: string; body: BodyMod; fx: string; blush: boolean; sfx?: string;
}
export type ExprGroup = 'senang' | 'sedih' | 'marah' | 'pikir' | 'kaget' | 'ngantuk' | 'coding' | 'interaksi' | 'sosial' | 'lucu';
export const EXPR_GROUPS: Record<ExprGroup, string> = {
  senang: 'Senang', sedih: 'Sedih', marah: 'Kesal', pikir: 'Berpikir', kaget: 'Kaget', ngantuk: 'Mengantuk', coding: 'Coding', interaksi: 'Interaksi', sosial: 'Sosial', lucu: 'Lucu',
};
// id | label | mata | mulut | badan | efek | sfx (opsional); "*" di depan id = pipi merona
const TABLE: Record<ExprGroup, string> = {
  senang: `
*happy|Senang|happy|smile|bounce|soft|laugh
neutral|Netral|normal|smile|breathe|soft
*laughing|Tertawa|joy|laugh|shake|sparkle|laugh
*excited|Excited|sparkle|open|hop|stars|celebrate
proud|Bangga|closed|proud|puff|sparkle|celebrate
content|Puas|soft|cat|breathe|warm
*shy|Malu|down|tiny|sway|hearts|think
*loved|Disayang|heart|smile|pulse|hearts
starstruck|Terpukau|star|O|jolt|gems
grateful|Berterima kasih|big|smile|nod|petals
relieved|Lega|closed|o|droop|bubbles
cheerful|Ceria|big|grin|bounce|notes|laugh
playful|Usil manis|wink|tongue|tilt|sparkle
hopeful|Penuh harap|up|smile|stretch|gems
triumphant|Menang|joy|teeth|stretch|confetti|celebrate
*cozy|Nyaman|closed|cat|sway|warm
giggle|Cekikikan|happy|cat|tremble|notes|laugh
rich|Merasa kaya|dollar|grin|bounce|coins`,
  sedih: `
sad|Sedih|sad|frown|droop|gloom|cry
disappointed|Kecewa|half|frown|melt|minus
crying|Menangis kartun|T|sob|shake|tears|cry
lonely|Kesepian|down|flat|shrink|leaf
sulking|Merajuk|away|pout|sway|steam
heartbroken|Patah hati|tearful|bigfrown|droop|broken|cry
homesick|Kangen|tearful|tiny|sway|bubbles
guilty|Merasa bersalah|sad|wavy|shrink|sweat
gloomy|Murung|tired|frown|breathe|rain
defeated|Menyerah|line|wavy|melt|smoke
touched|Terharu|tearful|smile|tremble|warm`,
  marah: `
angry|Marah|angry|teeth|shake|vein|angry
annoyed|Kesal|annoyed|flat|tilt|vein|angry
grumpy|Cemberut|half|bigfrown|puff|gloom
furious|Ngamuk kartun|furious|grit|stomp|fire|angry
suspicious|Curiga|suspicious|lop|lean|eyes
jealous|Cemburu|side|pout|lean|steam
offended|Tersinggung|away|frown|puff|exclaim
stubborn|Keras kepala|closed|bigfrown|puff|cross
impatient|Tidak sabar|annoyed|dash|stomp|clock
glare|Melotot|narrow|dash|lean|shock
swearing|Ngomel|angry|zigzag|shake|swear|angry
ignored|Dicuekin|squint|pout|droop|dots`,
  pikir: `
confused|Bingung|odd|wavy|tilt|question|confused
curious|Penasaran|big|tinyo|lean|question
thinking|Berpikir|up|lop|sway|dots|think
analyzing|Menganalisis|scan|dash|breathe|gears|think
idea|Menemukan ide|big|open|jolt|bulb|bug_found
puzzled|Pusing|question|wavy|wobble|questions|confused
doubt|Ragu|side|wavy|headshake|dots
calculating|Menghitung|bits|dash|nod|bits
daydream|Melamun|up|smile|float|bubbles
skeptical|Skeptis|suspicious|smirk|tilt|question
understanding|Paham|normal|proud|nod|check
remembering|Mengingat|closed|lop|tilt|clock
inspired|Terinspirasi|gem|smile|stretch|gems`,
  kaget: `
surprised|Kaget|wide|O|jolt|exclaim|surprise
scared|Takut kartun|tinyp|wavy|tremble|sweats|surprise
panic|Panik|dart|zigzag|shake|bangs|surprise
speechless|Terdiam|blank|flat|breathe|dots
gaping|Melongo|wide|bigO|melt|dots
shocked|Syok|shock|gasp|jolt|bolts|surprise
startled|Terperanjat|shock|tinyo|hop|bangs|surprise
nervous|Gugup|dart|nervous|tremble|sweat
frozen|Membeku|hollow|stitch|tremble|snow
spooked|Merinding|hollow|wavy|shrink|smoke
amazed|Takjub|sparkle|o|stretch|sparkle`,
  ngantuk: `
sleepy|Mengantuk|sleepy|tiny|sway|bubbles|sleepy
yawning|Menguap|closed|yawn|stretch|zzz|yawn
sleeping|Tertidur|closed|drool|breathe|zzz
waking|Baru bangun|tired|wavy|stretch|soft
exhausted|Kelelahan|spiral|drool|melt|sweat
bored|Bosan|half|dash|droop|dots
lazy|Mager|sleepy|cat|melt|leaf
dreaming|Bermimpi|closed|smile|float|bubbles
nodoff|Terkantuk-kantuk|tired|tinyo|nod|zzz`,
  coding: `
focused|Fokus|focus|dash|breathe|code
debugging|Debugging|squint|grit|lean|bugs|think
bugfound|Menemukan bug|big|teeth|jolt|bugs|bug_found
compileok|Compile berhasil|check|grin|hop|check|compile_ok
compilefail|Compile gagal|x|bigfrown|shake|cross|compile_fail
deployok|Deploy berhasil|star|laugh|hop|confetti|deploy_ok
deployfail|Deploy gagal|x|sob|melt|smoke|deploy_fail
gitconflict|Git conflict|cross|zigzag|headshake|fork|confused
loading|Loading|loading|dash|breathe|percent|loading
cpuhot|CPU overload kartun|flame|grit|tremble|smoke
aithinking|AI thinking|bars|dash|pulse|gears|think
hacker|Mode ngebut|lt|smirk|shake|bits
reviewing|Review kode|scan|lop|nod|eyes
testing|Menguji|focus|tinyo|lean|plus
merging|Merge|gt|smile|sway|fork
syntaxerror|Syntax error|brace|wavy|jolt|warn|compile_fail
uploading|Mengunggah|up|o|float|upload
allgreen|Semua hijau|plus|smile|bounce|plus|compile_ok
nullpointer|Null pointer|hollow|flat|wobble|warn
secure|Aman terkunci|normal|proud|puff|lock
paused|Dijeda|pause|flat|breathe|soft`,
  interaksi: `
*touched_|Disentuh|happy|tinyo|jolt|hearts|touch
lifted|Diangkat|shock|open|wobble|exclaim|pickup
dragged|Diseret|wide|wavy|sway|sweats
released|Dilepaskan|tinyp|gasp|stretch|shock|release
falling|Jatuh kartun|x|gasp|shake|dust
dizzy|Pusing berputar|spiral|wavy|wobble|dizzy|confused
*tickled|Digelitik|joy|open|tremble|notes|laugh
greeting|Menyapa|big|open|bounce|high|greet
following|Mengikuti kursor|big|cat|lean|eyes
caught|Ketahuan|dart|tiny|shrink|sweat|surprise
hidden|Sembunyi|peek|none|shrink|eyes
pretending|Pura-pura tak lihat|away|whistle|sway|notes
teasing|Menggoda|wink|blep|lean|exclaim|laugh
wantplay|Mengajak main|sparkle|cat|hop|exclaim`,
  sosial: `
seefriend|Melihat teman|sparkle|smile|jolt|hearts|friend
chatting|Mengobrol|normal|talk|breathe|soft
playing|Bermain bersama|joy|grin|hop|stars|play
listening|Mendengarkan|soft|dash|nod|notes
whispering|Berbisik|side|mumble|lean|dots
laughing2|Tertawa bareng|happy|laugh|bounce|notes|laugh
caring|Peduli|soft|smile|lean|hearts
cheering|Menyemangati|star|open|hop|plus|celebrate
waiting|Menunggu|side|dash|sway|clock
gossip|Kepo|dart|tinyo|lean|exclaim
gotmail|Dapat pesan|big|o|jolt|mail|message
receive|Dapat hadiah|heart|O|hop|gems|gift`,
  lucu: `
silly|Konyol|cross|tongue|wobble|dizzy|laugh
cool|Keren|line|smirk|lean|sparkle
hungry|Lapar|down|drool|sway|bubbles
eating|Mengunyah|happy|munch|nod|crumbs
yummy|Enak|closed|tongue|bounce|hearts
singing|Bernyanyi|closed|sing|sway|melody
kissy|Muah|happy|kiss|lean|hearts
robotic|Mode robot|bars|robot|jolt|bolts
mischief|Punya rencana|narrow|fang|lean|bolts|laugh
eyeroll|Memutar mata|roll|flat|tilt|dots
glitch|Glitch|slash|stitch|shake|bolts
sneezy|Mau bersin|arcs|wavy|stretch|exclaim
bubblegum|Permen karet|soft|bubble|bounce|bubbles
zen|Zen|closed|flat|float|petals
wavyface|Mabuk laut|wave|wavy|wobble|bubbles`,
};
export const EXPRESSIONS: Expression[] = (Object.keys(TABLE) as ExprGroup[]).flatMap((group) =>
  TABLE[group].trim().split('\n').map((l) => {
    const [id0, label, eyes, mouth, body, fx, sfx] = l.split('|');
    return { id: id0.replace('*', ''), blush: id0[0] === '*', label, group, eyes, mouth, body: body as BodyMod, fx, sfx };
  }));
export const EXPR = new Map(EXPRESSIONS.map((e) => [e.id, e]));

export interface BodyOffset { x: number; y: number; sx: number; sy: number; rot: number; arms: number }
/** Gerak badan tambahan dari emosi; digabung aditif dengan pose animasi. */
export function bodyMod(m: BodyMod, t: number, amount = 1): BodyOffset {
  const o: BodyOffset = { x: 0, y: 0, sx: 0, sy: 0, rot: 0, arms: 0 };
  const s = Math.sin;
  switch (m) {
    case 'breathe': o.sy = 0.03 * s(t * 2.4); break;
    case 'bounce': o.y = -2 * Math.abs(s(t * 5)); o.arms = 0.25; break;
    case 'shake': o.x = 1.2 * s(t * 34); break;
    case 'tremble': o.x = 0.8 * s(t * 50); o.sy = -0.05; break;
    case 'sway': o.rot = 0.06 * s(t * 2.2); break;
    case 'droop': o.sy = -0.1 + 0.02 * s(t * 1.6); o.sx = 0.05; o.arms = -0.2; break;
    case 'puff': o.sx = 0.1 + 0.03 * s(t * 2); o.sy = 0.07; break;
    case 'lean': o.rot = 0.08 + 0.02 * s(t * 2); break;
    case 'hop': o.y = -5 * Math.abs(s(t * 6)); o.arms = 0.5; break;
    case 'wobble': o.rot = 0.13 * s(t * 5); break;
    case 'shrink': o.sx = -0.08; o.sy = -0.12 + 0.01 * s(t * 8); break;
    case 'stretch': o.sy = 0.12 + 0.03 * s(t * 3); o.sx = -0.05; break;
    case 'nod': o.y = s(t * 5) > 0.3 ? 1 : 0; o.sy = s(t * 5) > 0.3 ? -0.05 : 0; break;
    case 'headshake': o.x = 1.6 * s(t * 8); break;
    case 'float': o.y = -3 + 1.6 * s(t * 2); break;
    case 'melt': o.sy = -0.18 + 0.03 * s(t * 1.4); o.sx = 0.14; break;
    case 'stomp': o.y = -3 * Math.max(0, s(t * 9)); break;
    case 'jolt': { const k = (t * 1.1) % 2; o.y = k < 0.3 ? -5 * s((k / 0.3) * Math.PI) : 0; break; }
    case 'tilt': o.rot = -0.1 + 0.03 * s(t * 1.7); break;
    case 'pulse': o.sx = 0.05 * s(t * 5); o.sy = 0.05 * s(t * 5); break;
  }
  for (const k of Object.keys(o) as (keyof BodyOffset)[]) o[k] *= amount;
  return o;
}
