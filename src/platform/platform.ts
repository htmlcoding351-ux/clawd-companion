/** Platform Layer: satu antarmuka untuk Windows (Tauri), Android (jembatan WebView), dan browser. */
import type { Rect } from '../core/physics/physics';

export type DocName = 'config' | 'runtime' | 'ai';
export interface Monitors { origin: [number, number]; areas: Rect[] }
export interface HookStatus { status: string; ts: number }
export interface Platform {
  kind: 'tauri' | 'android' | 'web';
  load(doc: DocName): Promise<unknown>;
  save(doc: DocName, value: unknown): Promise<void>;
}

/** Jembatan yang disuntikkan MainActivity/OverlayService (lihat android/…/Bridge.kt). */
export interface NativeBridge {
  load(doc: string): string | null; save(doc: string, json: string): void;
  overlayAllowed?(): boolean; overlayRunning?(): boolean; requestOverlay?(): void; startOverlay?(): void; stopOverlay?(): void;
  powerSave?(): boolean; usageAllowed?(): boolean; requestUsage?(): void; /** hanya di overlay */ watchClaude?(on: boolean): void;
  /** keluar dari aplikasi: nyalakan karakter melayang lalu pindah ke layar utama */ popOut?(): void;
  /** jumlah jendela karakter (overlay) */ count?(n: number): void; move?(x: number, y: number): void; screen?(): string; openApp?(): void;
  /** kabar ponsel (JSON, lihat core/phone.ts); kejadian dihapus setelah diambil */ phone?(): string; /** APK ini membawa fitur WhatsApp */ waSupported?(): boolean; notifAllowed?(): boolean; requestNotif?(): void; appInfo?(): void;
  /** hanya di layar kunci */ unlock?(): void; close?(): void;
}
declare global { interface Window { Native?: NativeBridge; __TAURI_INTERNALS__?: unknown; __clawd?: unknown; __clawdReload?: () => void; __clawdResume?: () => void; __clawdPhone?: () => void; __clawdPresence?: (p: string | null) => void; __clawdPause?: (p: boolean) => void; __clawdPointer?: (t: string, x: number, y: number) => void } }

const parse = (s: string | null | undefined): unknown => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const web: Platform = {
  kind: 'web',
  load: async (d) => { try { return parse(localStorage.getItem(`clawd.${d}`)); } catch { return null; } },
  save: async (d, v) => { try { localStorage.setItem(`clawd.${d}`, JSON.stringify(v)); } catch { /* penyimpanan penuh/diblokir: tetap jalan di memori */ } },
};
const android = (n: NativeBridge): Platform => ({ kind: 'android', load: async (d) => parse(n.load(d)), save: async (d, v) => n.save(d, JSON.stringify(v)) });
const tauri: Platform = {
  kind: 'tauri',
  load: async (d) => parse(await (await import('@tauri-apps/api/core')).invoke<string | null>('load_doc', { name: d })),
  save: async (d, v) => { await (await import('@tauri-apps/api/core')).invoke('save_doc', { name: d, json: JSON.stringify(v) }); },
};
export const platform: Platform = window.__TAURI_INTERNALS__ ? tauri : window.Native ? android(window.Native) : web;

/** Bus pesan antara jendela overlay dan panel. */
export interface Bus { send(ch: string, data: unknown): void; on(ch: string, cb: (data: never) => void): void }
export function localBus(): Bus {
  const m = new Map<string, ((d: never) => void)[]>();
  return { send: (c, d) => m.get(c)?.forEach((f) => f(d as never)), on: (c, f) => { m.set(c, [...(m.get(c) ?? []), f]); } };
}
export function windowBus(): Bus {
  if (platform.kind === 'tauri') return {
    send: (c, d) => { void import('@tauri-apps/api/event').then((e) => e.emit(`clawd:${c}`, d)); },
    on: (c, f) => { void import('@tauri-apps/api/event').then((e) => e.listen(`clawd:${c}`, (x) => f(x.payload as never))); },
  };
  const bc = new BroadcastChannel('clawd'), l = localBus();
  bc.onmessage = (e) => l.send(e.data.c, e.data.d);
  return { send: (c, d) => bc.postMessage({ c, d }), on: l.on };
}
