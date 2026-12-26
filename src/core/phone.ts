/** Kabar dari ponsel (Android): baterai dan jumlah chat WhatsApp. Tidak pernah memuat isi pesan. */
export const PHONE_EVENTS = ['low', 'wa', 'charging', 'full'] as const;
export type PhoneEvent = (typeof PHONE_EVENTS)[number];
export interface PhoneState { pct: number | null; charging: boolean; wa: number; name: string; events: PhoneEvent[] }

export function parsePhone(raw: string | null | undefined): PhoneState {
  let d: Record<string, unknown> = {}; try { d = JSON.parse(raw || '{}') ?? {}; } catch { /* data rusak: anggap kosong */ }
  const pct = typeof d.pct === 'number' && d.pct >= 0 && d.pct <= 100 ? Math.round(d.pct) : null;
  return { pct, charging: d.charging === true, wa: typeof d.wa === 'number' ? Math.max(0, Math.floor(d.wa)) : 0, name: typeof d.name === 'string' ? d.name.trim().slice(0, 24) : '',
    events: Array.isArray(d.events) ? PHONE_EVENTS.filter((e) => (d.events as unknown[]).includes(e)) : [] };
}
export const waText = (n: number) => (n === 1 ? '1 chat WhatsApp baru' : `${n} chat WhatsApp baru`);
/** Animasi, ekspresi, dan kalimat untuk satu kabar. */
export function phoneLine(e: PhoneEvent, s: PhoneState): [string, string, string] {
  switch (e) {
    case 'low': return (s.pct ?? 100) <= 10 ? ['sign_error', 'panic', `Gawat, sisa ${s.pct}%! Colok charger sekarang.`] : ['wavebig', 'nervous', `Baterai tinggal ${s.pct}%. Cas HP dulu, yuk!`];
    case 'wa': return ['phone', 'surprised', s.name ? `Ada WhatsApp dari ${s.name}.` : s.wa > 1 ? `Ada ${waText(s.wa)}.` : 'Ada WhatsApp baru!'];
    case 'charging': return ['drink', 'happy', `Asyik, lagi ngecas. ${s.pct}%.`];
    case 'full': return ['cheer', 'proud', 'Baterai penuh. Charger boleh dicabut.'];
  }
}
