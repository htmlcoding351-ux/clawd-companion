/** Conversation Engine: memilih dialog dari topik, kepribadian, keakraban, dan konteks; tidak mengulang yang baru dipakai. */
import { pick, weighted, type Rng } from '../behavior/fsm';
import { EXPR } from '../expression/expressions';
import type { Personality } from '../behavior/personality';
import { LINES, SLOTS, TOPICS } from './dialogues';

export interface Line { who: number; expr: string; text: string }
export interface ChatContext { a: { name: string; p: Personality }; b: { name: string; p: Personality }; affinity: number; /** topik yang sedang relevan (mis. coding aktif) */ hot?: string[] }

/** Beberapa ekspresi pada naskah adalah sinonim; dipetakan ke ekspresi yang ada. */
const ALIAS: Record<string, string> = { smirk: 'cool', pout: 'sulking', determined: 'stubborn', stretching: 'relieved', stretch: 'relieved' };
export const exprOf = (e: string | undefined) => { const k = e ? ALIAS[e] ?? e : 'chatting'; return EXPR.has(k) ? k : 'chatting'; };

export function parseDialogue(src: string): { min: number; lines: Line[] } {
  const m = /^(\d+)>/.exec(src), body = m ? src.slice(m[0].length) : src;
  return { min: m ? +m[1] : 0, lines: body.split('|').map((l) => {
    const q = /^([AB])(?:@(\w+))?:(.+)$/.exec(l); if (!q) throw new Error(`Dialog tidak valid: ${l}`);
    return { who: q[1] === 'A' ? 0 : 1, expr: exprOf(q[2]), text: q[3] };
  }) };
}
export class ConversationEngine {
  private recent: string[] = [];
  private lastLine = new Map<string, string>();
  constructor(private r: Rng) {}
  private fill(t: string, bag: Map<string, string[]>) {
    return t.replace(/\{(\w+)\}/g, (_, k: string) => {
      if (!SLOTS[k]) return `{${k}}`;
      let l = bag.get(k); if (!l?.length) bag.set(k, (l = [...SLOTS[k]].sort(() => this.r() - 0.5)));
      return l.length > 1 ? l.shift()! : l[0];
    });
  }
  next(c: ChatContext, topic?: string): { topic: string; lines: Line[] } | undefined {
    const w = (t: string) => 1 + (c.a.p.topics.includes(t) ? 2.5 : 0) + (c.b.p.topics.includes(t) ? 1.5 : 0) + (c.hot?.includes(t) ? 5 : 0);
    for (let tries = 0; tries < 6; tries++) {
      const t = topic && TOPICS[topic] ? topic : weighted(this.r, Object.keys(TOPICS), w)!;
      const pool = TOPICS[t].filter((d) => !this.recent.includes(d) && parseDialogue(d).min <= c.affinity);
      if (!pool.length) { this.recent = this.recent.slice(-3); continue; }
      const src = pick(this.r, pool), bag = new Map<string, string[]>();
      this.recent.push(src); if (this.recent.length > 45) this.recent.shift();
      return { topic: t, lines: parseDialogue(src).lines.map((l) => ({ ...l, text: this.fill(l.text, bag).replace(/\{a\}/g, c.a.name).replace(/\{b\}/g, c.b.name).replace(/^./, (x) => x.toUpperCase()) })) };
    }
    return undefined;
  }
  line(kind: string, name: string): string {
    const pool = LINES[kind] ?? [], last = this.lastLine.get(kind), t = pick(this.r, pool.length > 1 ? pool.filter((x) => x !== last) : pool) ?? '';
    this.lastLine.set(kind, t);
    return t.replace('{n}', name);
  }
}
