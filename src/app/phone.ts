/** Mengambil kabar ponsel dari sisi native. Kejadian hanya keluar sekali, jadi hanya jendela yang sedang tampil yang boleh mengambil. */
import { parsePhone, waText, type PhoneState } from '../core/phone';
import { h } from '../ui/dom';
import type { Host } from './host';

export function watchPhone(host: Host, show: (s: PhoneState) => void) {
  const N = window.Native; if (!N?.phone) return () => {};
  const pull = () => { if (host.isHidden) return; const s = parsePhone(N.phone!()); show(s); s.events.forEach((e, i) => setTimeout(() => host.engine.phone(e, s), 1200 + i * 6000)); };
  window.__clawdPhone = pull; window.__clawdPause = (p) => { host.setHidden(p); if (!p) pull(); }; return pull;
}
/** Penunjuk baterai bergaya piksel. */
export function battery() {
  const bar = h('i', null), num = h('span', null), el = h('div', { class: 'batt', hidden: true }, h('b', { 'aria-hidden': 'true' }, bar), num);
  return { el, set(s: PhoneState, on: boolean, low: number) { el.hidden = !on || s.pct === null; if (s.pct === null) return; bar.style.width = `${s.pct}%`; num.textContent = `${s.pct}%`; el.setAttribute('aria-label', `Baterai ${s.pct}%${s.charging ? ', sedang mengisi' : ''}`); el.dataset.s = s.charging ? 'cas' : s.pct <= low ? 'low' : ''; } };
}
export function waBadge() { const el = h('div', { class: 'batt wa', hidden: true, role: 'status' }); return { el, set(s: PhoneState) { el.hidden = !s.wa; if (s.wa) el.textContent = waText(s.wa); } }; }
