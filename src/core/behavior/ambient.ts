/** Perilaku spontan: daftar berbobot dengan tag yang dicocokkan ke kepribadian. */
import { pick, type Rng, type State } from './fsm';
export interface Step { a: string; e?: string; ms?: number; say?: string; to?: number | (() => number); near?: number; gait?: string; face?: () => number; done?: () => boolean; on?: () => void; sfx?: string }
export interface Behavior { id: string; tag: string; w: number; cd: number; state: State; calm?: boolean; steps: (r: Rng) => Step[] }
const TAG_STATE: Record<string, State> = { move: 'WALK', play: 'PLAY', gaming: 'PLAY', read: 'READING', rest: 'RESTING', coding: 'CODING', debug: 'DEBUGGING', eat: 'RESTING', hide: 'PLAY', prank: 'PLAY', music: 'PLAY', art: 'PLAY', clean: 'WALK', look: 'IDLE' };
const CALM = new Set(['read', 'rest', 'look']);
const one = (tag: string, w: number, cd: number, list: string): Behavior[] => list.split(' ').map((s) => { const [a, e] = s.split('@'); return { id: a, tag, w, cd, state: TAG_STATE[tag], calm: CALM.has(tag), steps: () => [{ a, e }] }; });

const codeLoop = (r: Rng): Step => pick<Step>(r, [{ a: 'type_slow' }, { a: 'type_fast' }, { a: 'read_code' }, { a: 'terminal' }, { a: 'coffee_code' }, { a: 'scratch' }]);
export const BEHAVIORS: Behavior[] = [
  ...one('move', 0.7, 25, 'run skate moonwalk hop roll crawl'), ...one('move', 0.45, 40, 'jump doublejump spin flip pushup dumbbell'),
  ...one('look', 1, 14, 'lookaround blink nod@content idle@daydream idle@curious'), ...one('look', 0.6, 60, 'stargaze photo phone mail'),
  ...one('rest', 0.8, 30, 'sit stretch yawn idle@content idle@lazy'), ...one('rest', 0.35, 120, 'nap fishing sleepside'),
  ...one('eat', 0.6, 70, 'drink noodle cookie icecream'), ...one('read', 0.8, 60, 'read_book note@remembering'),
  ...one('art', 0.5, 80, 'draw paint'), ...one('music', 0.5, 70, 'music dance shuffle disco guitar sing headbob'),
  ...one('play', 0.5, 70, 'ball yoyo paper_plane kite cube bubblegum juggle balloon'), ...one('gaming', 0.4, 90, 'gaming'),
  ...one('clean', 0.35, 100, 'sweep water_plant'), ...one('prank', 0.3, 90, 'tiptoe magic pose@cool'), ...one('hide', 0.3, 80, 'peek hide'),
  ...one('look', 0.12, 400, 'umbrella open_gift birthday sneeze shiver'), ...one('look', 0.35, 50, 'pose hero wavebig clap@happy'),
  { id: 'stroll', tag: 'move', w: 2.4, cd: 8, state: 'WALK', steps: (r) => [{ a: 'walk', to: NaN }, { a: pick(r, ['idle', 'lookaround', 'stretch']) }] },
  { id: 'slipup', tag: 'move', w: 0.15, cd: 240, state: 'WALK', steps: () => [{ a: 'run', ms: 900 }, { a: 'slip' }, { a: 'getup' }, { a: 'embarrassed', e: 'shy' }] },
  { id: 'situp', tag: 'rest', w: 0.6, cd: 60, state: 'RESTING', calm: true, steps: () => [{ a: 'sit', ms: 5000 }, { a: 'stand' }] },
  { id: 'solo_code', tag: 'coding', w: 1.1, cd: 60, state: 'CODING', calm: true, steps: (r) => {
    const s: Step[] = [{ a: 'laptop_take' }, { a: 'laptop_open' }, { a: 'laptop_on' }];
    for (let i = 0; i < 2 + r() * 3; i++) s.push(codeLoop(r));
    if (r() < 0.5) s.push({ a: 'debug' }, { a: 'bug_found' }, { a: 'bug_fix' });
    s.push({ a: 'press_enter' }, { a: 'compile_wait' }, ...(r() < 0.7 ? [{ a: 'compile_ok' }, { a: 'sign_success' }] : [{ a: 'compile_fail' }, { a: 'facepalm' }]), { a: 'laptop_close' });
    return s;
  } },
  { id: 'think_code', tag: 'coding', w: 0.6, cd: 80, state: 'THINKING', steps: (r) => pick<Step[]>(r, [[{ a: 'pseudocode' }, { a: 'nod', e: 'understanding' }], [{ a: 'diagram' }, { a: 'showcode' }], [{ a: 'ai_think' }, { a: 'point', e: 'idea' }], [{ a: 'docs' }, { a: 'type_slow' }]]) },
  { id: 'git_day', tag: 'coding', w: 0.4, cd: 140, state: 'CODING', steps: (r) => [{ a: 'commit' }, { a: 'git_push' }, ...(r() < 0.4 ? [{ a: 'conflict' }, { a: 'shrug' }, { a: 'merge' }] : [{ a: 'cheer', e: 'happy' }])] },
  { id: 'debug_day', tag: 'debug', w: 0.4, cd: 110, state: 'DEBUGGING', steps: () => [{ a: 'debug' }, { a: 'rubberduck' }, { a: 'bug_found' }, { a: 'bug_fix' }, { a: 'test_run' }] },
  { id: 'carry', tag: 'coding', w: 0.4, cd: 90, state: 'WALK', steps: () => [{ a: 'laptop_carry', ms: 2500 }, { a: 'server_fix' }] },
  { id: 'refactor_day', tag: 'clean', w: 0.4, cd: 120, state: 'CODING', steps: () => [{ a: 'refactor' }, { a: 'clap', e: 'proud' }] },
];
/** Aksi ngambek per tahap (1 bosan … 4 membuang muka). */
export const SULK: Record<number, { base: string; acts: (Step & { line?: string })[] }> = {
  1: { base: 'bored', acts: [{ a: 'lookaround', e: 'bored' }, { a: 'kick_pebble', e: 'bored', line: 'bored' }, { a: 'yawn', e: 'bored' }, { a: 'shrug', e: 'bored' }] },
  2: { base: 'grumpy', acts: [{ a: 'sulk_squint', e: 'grumpy' }, { a: 'tap_watch' }, { a: 'sign_still' }, { a: 'shakehead', e: 'grumpy', line: 'pout' }] },
  3: { base: 'sulking', acts: [{ a: 'stomp' }, { a: 'sign_ignored' }, { a: 'laptop_slam' }, { a: 'turn_away', line: 'sulk' }, { a: 'tap_watch' }] },
  4: { base: 'sulking', acts: [{ a: 'sulk_back', ms: 14000 }, { a: 'peek_back' }] },
};
