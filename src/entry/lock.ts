/** Layar kunci Android: jam, baterai, jumlah chat, dan karakter di atas wallpaper. Kunci HP tetap milik sistem; halaman ini hanya meminta sistem membukanya. */
import '../styles/app.css';
import { Host } from '../app/host';
import { battery, waBadge, watchPhone } from '../app/phone';
import { localBus } from '../platform/platform';
import { h } from '../ui/dom';

document.documentElement.classList.add('overlay');
const root = document.getElementById('app')!, N = window.Native, time = h('div', { class: 'time' }), date = h('div', { class: 'date' }), b = battery(), w = waBadge();
const layer = h('div', { class: 'layer' }), unlock = () => N?.unlock?.();
root.classList.add('lock');
root.append(layer, h('div', { class: 'clock' }, time, date, h('div', { class: 'facts' }, b.el, w.el)),
  h('div', { class: 'lockbar' }, h('button', { type: 'button', class: 'btn', onclick: () => N?.close?.() }, 'Layar kunci biasa'), h('button', { type: 'button', class: 'btn main', onclick: unlock }, 'Buka kunci')));
void (async () => {
  const host = await Host.create(layer, localBus(), { onMenu: () => {}, onDouble: () => {} }, (c) => {
    if (!c.companions.some((x) => x.active)) c.companions[0].active = true;
    const S = c.settings; S.maxActive = Math.min(3, S.maxActive); S.fps = Math.min(30, S.fps) as 30 | 15; S.cursorMode = 'off'; S.sound.mute = true;
  });
  const P = () => host.cfg.settings.phone, area = () => { const W = layer.clientWidth, H = layer.clientHeight; if (W && H) host.engine.setAreas([{ x: 0, y: 0, w: W, h: H - 104 }]); };
  new ResizeObserver(area).observe(layer); area();
  const tick = () => { const d = new Date(), t = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }).replace('.', ':'); if (time.textContent !== t) { time.textContent = t; date.textContent = d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }); } }; tick(); setInterval(tick, 1000);
  // Geser ke atas di luar karakter = buka kunci
  let y0: number | null = null; layer.addEventListener('pointerdown', (e) => { y0 = host.stage.dragging ? null : e.clientY; }); layer.addEventListener('pointerup', (e) => { if (y0 !== null && y0 - e.clientY > 90) unlock(); y0 = null; });
  window.__clawd = host; host.setHidden(document.hidden); watchPhone(host, (s) => { tick(); b.set(s, P().battery, P().lowAt); w.set(s); })();
})();
