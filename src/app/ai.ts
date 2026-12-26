/**
 * AI Conversation Layer (opsional, mati secara bawaan). Yang dikirim ke API hanya nama, kepribadian, peran, dan tingkat
 * keakraban dua karakter. Tidak ada isi layar, file, atau aktivitas pengguna.
 */
import { exprOf, type Line } from '../core/conversation/conversation';
import { personality } from '../core/behavior/personality';
import { levelOf } from '../core/social/relations';
import type { CompanionCfg } from '../core/persistence/config';

export const MIN_GAP_MS = 120_000;
export function parseAiDialogue(text: string): Line[] {
  const out: Line[] = [];
  for (const l of text.split('\n')) {
    const m = /^\s*([AB])\s*(?:\(([\w-]+)\))?\s*:\s*(.+)$/.exec(l); if (!m) continue;
    const t = m[3].replace(/[\u0000-\u001f<>*_`]/g, '').trim().slice(0, 90); if (t) out.push({ who: m[1] === 'A' ? 0 : 1, expr: exprOf(m[2]), text: t });
    if (out.length === 6) break;
  }
  return out.length >= 2 ? out : [];
}
export function buildPrompt(a: CompanionCfg, b: CompanionCfg, affinity: number): string {
  const d = (k: string, c: CompanionCfg) => `${k} = ${c.name}, ${personality(c.personality).label} (${personality(c.personality).desc}), peran ${c.role}.`;
  return `Tulis obrolan ringan 3 sampai 5 baris antara dua karakter pixel-art virtual yang hidup di layar seorang programmer.\n${d('A', a)}\n${d('B', b)}\nHubungan: ${levelOf(affinity)}.\n` +
    'Bahasa Indonesia santai, lucu, tiap baris paling banyak 60 karakter, tanpa emoji. Format persis per baris: A (ekspresi): teks. ' +
    'Ekspresi salah satu dari: happy, thinking, laughing, confused, excited, shy, surprised, idea, sleepy, proud. Keluarkan hanya baris dialognya.';
}
export interface AiState { note: string }
export function createAi(getKey: () => string, getModel: () => string, st: AiState) {
  let last = -Infinity;
  return async (a: CompanionCfg, b: CompanionCfg, affinity: number): Promise<Line[] | null> => {
    const key = getKey(); if (!key || !navigator.onLine || Date.now() - last < MIN_GAP_MS) return null;
    last = Date.now();
    try {
      const { default: Anthropic } = await import('@anthropic-ai/sdk');
      // Kunci milik pengguna sendiri dan hanya tersimpan di perangkat ini, sehingga pemanggilan langsung dari WebView memang disengaja.
      const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 1, timeout: 60_000 });
      const res = await client.beta.messages.create({
        model: getModel(), max_tokens: 4000, output_config: { effort: 'low' }, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
        messages: [{ role: 'user', content: buildPrompt(a, b, affinity) }],
      });
      if (res.stop_reason === 'refusal') { st.note = 'AI menolak permintaan ini; memakai dialog offline.'; return null; }
      const lines = parseAiDialogue(res.content.map((c) => (c.type === 'text' ? c.text : '')).join('\n'));
      st.note = lines.length ? 'Obrolan terakhir dibuat oleh AI.' : 'Balasan AI tidak terbaca; memakai dialog offline.';
      return lines.length ? lines : null;
    } catch (e) {
      const s = (e as { status?: number }).status;
      st.note = s === 401 ? 'API key ditolak. Periksa kembali kuncinya.' : s === 404 ? 'Model tidak ditemukan. Periksa nama model.' : s === 429 ? 'Batas pemakaian API tercapai. Dicoba lagi nanti.' : 'API tidak dapat dihubungi; memakai dialog offline.';
      return null;
    }
  };
}
