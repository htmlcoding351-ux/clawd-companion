/** Skema data lokal + validasi. Semua data yang dibaca dari disk/impor melewati sanitize(). */
import { ACCESSORIES, BODY_SHAPES, type Appearance } from '../character/renderer';
import { EYE_STYLES } from '../expression/face';
import { PERSONALITIES, type PersonalityId } from '../behavior/personality';

export const ROLES = ['Programmer', 'Debugger', 'Reviewer', 'Designer', 'Tester', 'DevOps', 'Assistant'] as const;
export type Role = (typeof ROLES)[number];
export const CURSOR_MODES = ['follow', 'chase', 'avoid', 'hide', 'catch', 'roam', 'off'] as const;
export type CursorMode = (typeof CURSOR_MODES)[number];
export const SULK_LEVELS = ['off', 'low', 'normal', 'high', 'dramatic'] as const;
export type SulkLevel = (typeof SULK_LEVELS)[number];
export const TIMBRES = ['tr', 'sq', 'si', 'sa'] as const;

export interface CompanionCfg {
  id: string; name: string; look: Appearance; personality: PersonalityId; role: Role;
  /** 0..1; makin tinggi makin lama sebelum ngambek */ patience: number;
  voice: { pitch: number; timbre: (typeof TIMBRES)[number]; volume: number };
  active: boolean;
}
export interface Settings {
  size: number; opacity: number; onTop: boolean; clickThrough: boolean;
  fps: 60 | 30 | 15; reducedMotion: boolean; batterySaver: boolean; animSpeed: number;
  focusMode: boolean; autoFocusFullscreen: boolean; cursorMode: CursorMode; sulk: SulkLevel; maxActive: number;
  chat: { enabled: boolean; every: number }; social: boolean; collab: boolean;
  sound: { master: number; character: number; animation: number; coding: number; interaction: number; mute: boolean; quiet: boolean; maxPerMin: number };
  claudeCode: boolean; /** kenali saat Claude sedang dibuka (izin eksplisit) */ detectClaude: boolean; ai: { enabled: boolean; model: string };
  /** Android: kabar ponsel */ phone: { battery: boolean; /** persen */ lowAt: number; whatsapp: boolean; waName: boolean; lock: boolean };
  favorites: string[]; onboarded: boolean;
}
export interface Config { v: 1; companions: CompanionCfg[]; settings: Settings }
/** Data yang ditulis engine (terpisah dari Config agar panel & engine tidak saling menimpa). */
export interface Runtime { v: 1; relations: Record<string, { a: number; n: number; likes: Record<string, number> }>; caught: number }

const mk = (id: string, name: string, color: string, accent: string, body: Appearance['body'], eyes: Appearance['eyes'], accessory: Appearance['accessory'],
  personality: PersonalityId, role: Role, pitch: number, timbre: CompanionCfg['voice']['timbre'], active: boolean, patience = 0.5): CompanionCfg =>
  ({ id, name, look: { color, accent, body, eyes, accessory }, personality, role, patience, voice: { pitch, timbre, volume: 1 }, active });
export const DEFAULT_COMPANIONS: CompanionCfg[] = [
  mk('clawd', 'Clawd', '#f08a3c', '#ffd24a', 'box', 'round', 'none', 'programmer', 'Programmer', 1, 'tr', true),
  mk('byte', 'Byte', '#4a8df0', '#6fe0e8', 'monitor', 'square', 'glasses', 'perfectionist', 'Debugger', 0.84, 'sq', true, 0.7),
  mk('pixel', 'Pixel', '#9a6bea', '#ff8fb8', 'round', 'wide', 'beret', 'artist', 'Designer', 1.24, 'tr', false),
  mk('buggy', 'Buggy', '#4fbf67', '#ffd24a', 'wide', 'dot', 'antenna', 'mischievous', 'Tester', 1.4, 'sa', false, 0.3),
  mk('nova', 'Nova', '#dcebff', '#4a8df0', 'drop', 'tall', 'none', 'curious', 'Reviewer', 1.5, 'si', false),
  mk('terminal', 'Terminal', '#1d2723', '#58e07c', 'monitor', 'visor', 'headset', 'robot', 'DevOps', 0.7, 'sq', false, 0.9),
];
export const defaultConfig = (): Config => ({
  v: 1, companions: structuredClone(DEFAULT_COMPANIONS),
  settings: {
    size: 3, opacity: 1, onTop: true, clickThrough: false, fps: 60, reducedMotion: false, batterySaver: false, animSpeed: 1,
    focusMode: false, autoFocusFullscreen: true, cursorMode: 'roam', sulk: 'normal', maxActive: 4, chat: { enabled: true, every: 60 }, social: true, collab: true,
    sound: { master: 0.5, character: 0.8, animation: 0.5, coding: 0.7, interaction: 0.8, mute: false, quiet: false, maxPerMin: 40 },
    claudeCode: false, detectClaude: false, ai: { enabled: false, model: 'claude-opus-5-6' }, phone: { battery: true, lowAt: 20, whatsapp: false, waName: false, lock: false }, favorites: [], onboarded: false,
  },
});
export const defaultRuntime = (): Runtime => ({ v: 1, relations: {}, caught: 0 });

type Any = Record<string, unknown>;
const obj = (v: unknown): Any => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Any) : {});
const num = (v: unknown, d: number, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const one = <T>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
const hex = (v: unknown, d: string) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
export const cleanName = (v: unknown, d = 'Teman') => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>|@]/g, '').trim().slice(0, 16) : '') || d;

export function sanitize(raw: unknown): Config {
  const r = obj(raw), d = defaultConfig(), s = obj(r.settings), D = d.settings, seen = new Set<string>();
  const list = Array.isArray(r.companions) ? r.companions : d.companions;
  const companions = list.slice(0, 24).map((x, i): CompanionCfg => {
    const c = obj(x), l = obj(c.look), v = obj(c.voice), b = d.companions.find((q) => q.id === c.id) ?? d.companions[0];
    let id = typeof c.id === 'string' && /^[\w-]{1,40}$/.test(c.id) ? c.id : `c${i}`;
    while (seen.has(id)) id += '_'; seen.add(id);
    return {
      id, name: cleanName(c.name, b.name), personality: one(c.personality, Object.keys(PERSONALITIES) as PersonalityId[], b.personality), role: one(c.role, ROLES, b.role),
      look: { color: hex(l.color, b.look.color), accent: hex(l.accent, b.look.accent), body: one(l.body, BODY_SHAPES, b.look.body), eyes: one(l.eyes, EYE_STYLES, b.look.eyes), accessory: one(l.accessory, ACCESSORIES, b.look.accessory) },
      patience: num(c.patience, b.patience, 0, 1), voice: { pitch: num(v.pitch, b.voice.pitch, 0.5, 2), timbre: one(v.timbre, TIMBRES, b.voice.timbre), volume: num(v.volume, 1, 0, 1) }, active: bool(c.active, false),
    };
  });
  const so = obj(s.sound), ch = obj(s.chat), ai = obj(s.ai), ph = obj(s.phone), S = D.sound;
  const settings: Settings = {
    size: num(s.size, D.size, 1, 6), opacity: num(s.opacity, D.opacity, 0.2, 1), onTop: bool(s.onTop, D.onTop), clickThrough: bool(s.clickThrough, D.clickThrough),
    fps: one(s.fps, [60, 30, 15] as const, D.fps), reducedMotion: bool(s.reducedMotion, D.reducedMotion), batterySaver: bool(s.batterySaver, D.batterySaver), animSpeed: num(s.animSpeed, 1, 0.5, 2),
    focusMode: bool(s.focusMode, D.focusMode), autoFocusFullscreen: bool(s.autoFocusFullscreen, D.autoFocusFullscreen), cursorMode: one(s.cursorMode, CURSOR_MODES, D.cursorMode), sulk: one(s.sulk, SULK_LEVELS, D.sulk),
    maxActive: Math.round(num(s.maxActive, D.maxActive, 1, 6)), chat: { enabled: bool(ch.enabled, true), every: num(ch.every, D.chat.every, 15, 600) }, social: bool(s.social, true), collab: bool(s.collab, true),
    sound: { master: num(so.master, S.master, 0, 1), character: num(so.character, S.character, 0, 1), animation: num(so.animation, S.animation, 0, 1), coding: num(so.coding, S.coding, 0, 1), interaction: num(so.interaction, S.interaction, 0, 1), mute: bool(so.mute, false), quiet: bool(so.quiet, false), maxPerMin: Math.round(num(so.maxPerMin, S.maxPerMin, 0, 240)) },
    claudeCode: bool(s.claudeCode, false), detectClaude: bool(s.detectClaude, false), ai: { enabled: bool(ai.enabled, false), model: typeof ai.model === 'string' && /^[\w.@:-]{1,80}$/.test(ai.model) ? ai.model : D.ai.model },
    phone: { battery: bool(ph.battery, true), lowAt: Math.round(num(ph.lowAt, 20, 10, 50)), whatsapp: bool(ph.whatsapp, false), waName: bool(ph.waName, false), lock: bool(ph.lock, false) },
    favorites: Array.isArray(s.favorites) ? s.favorites.filter((f): f is string => typeof f === 'string' && f.length < 60).slice(0, 300) : [], onboarded: bool(s.onboarded, false),
  };
  return { v: 1, companions, settings };
}
export function sanitizeRuntime(raw: unknown): Runtime {
  const r = obj(raw), out = defaultRuntime();
  for (const [k, v] of Object.entries(obj(r.relations)).slice(0, 400)) {
    if (!/^[\w-]+\|[\w-]+$/.test(k)) continue;
    const q = obj(v), likes: Record<string, number> = {};
    for (const [a, n] of Object.entries(obj(q.likes)).slice(0, 40)) if (/^[\w-]+$/.test(a)) likes[a] = num(n, 0, 0, 1e6);
    out.relations[k] = { a: num(q.a, 20, 0, 100), n: num(q.n, 0, 0, 1e9), likes };
  }
  out.caught = num(r.caught, 0, 0, 1e9);
  return out;
}
/** Karakter yang tampil, dibatasi maxActive. */
export const activeCompanions = (c: Config) => c.companions.filter((x) => x.active).slice(0, c.settings.maxActive);
