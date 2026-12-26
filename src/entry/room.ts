/** Android & web: ruang virtual + panel dalam satu halaman. */
import '../styles/app.css';
import { Host } from '../app/host';
import { battery, watchPhone } from '../app/phone';
import { localBus, platform } from '../platform/platform';
import { Room } from '../stage/room';
import { h } from '../ui/dom';
import { PetMenu } from '../ui/menu';
import { mountPanel } from '../ui/panel';

const root = document.getElementById('app')!, stage = h('div', { id: 'stage' }), sheet = h('div', { id: 'sheet', hidden: true, role: 'dialog', 'aria-label': 'Menu Clawd Companion' }); root.append(stage);
const pauseB = h('button', { type: 'button', class: 'btn' }, 'Jeda'), outB = h('button', { type: 'button', class: 'btn' }, 'Keluarkan'), menuB = h('button', { type: 'button', class: 'btn main' }, 'Menu'), dock = h('div', { class: 'dock' }, window.Native?.popOut ? outB : null, pauseB, menuB); root.append(dock, sheet);
const bus = localBus(), room = new Room(stage);
void (async () => {
  const layer = h('div', { class: 'layer' }); stage.append(layer); let menu: PetMenu;
  const host = await Host.create(layer, bus, { onMenu: (a, x, y) => menu.show(a, x, y), onDouble: (a) => { panel.pick(a.cfg.id); panel.go('companions'); open(true); } });
  const panel = mountPanel(sheet, bus, host.cfg, () => close());
  menu = new PetMenu(stage, host, { panel: () => open(true) });
  const open = (on: boolean) => { if (on === !sheet.hidden) return; sheet.hidden = !on; root.classList.toggle('open', on); if (on) { panel.hello(); panel.rerender(); if (platform.kind === 'android') history.pushState({ panel: 1 }, ''); } else menuB.focus(); layout(); };
  // tombol kembali Android menutup panel lebih dulu
  window.addEventListener('popstate', () => open(false)); document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  function close() { if (!sheet.hidden && (history.state as { panel?: number } | null)?.panel) history.back(); else open(false); }
  const layout = () => { const w = stage.clientWidth, H = stage.clientHeight; if (!w || !H) return; const floor = H - Math.max(64, Math.round(H * 0.14)); room.paint(w, H, floor, w < 500 ? 3 : 4); host.engine.setAreas([{ x: 0, y: 0, w, h: floor + 8 }]); if (!host.stage.running) host.stage.draw(undefined, true); };
  new ResizeObserver(layout).observe(stage); setInterval(layout, 60_000); layout();
  // hemat baterai sistem dibaca tanpa mengubah pengaturan pengguna
  const power = () => { const p = window.Native?.powerSave?.(); if (p && !host.cfg.settings.batterySaver) host.edit((c) => { c.settings.batterySaver = true; }); }; power();
  // Keluarkan: karakter pindah ke atas aplikasi lain; bila izin belum ada, lanjut otomatis setelah izin diberikan
  let wantOut = false; const out = () => { const N = window.Native; if (N?.overlayAllowed?.()) { wantOut = false; N.popOut?.(); } else { wantOut = true; N?.requestOverlay?.(); } }; outB.onclick = out;
  menuB.onclick = () => open(!!sheet.hidden); pauseB.onclick = () => host.setPaused(!host.paused); host.onState = (p) => { pauseB.textContent = p ? 'Lanjutkan' : 'Jeda'; };
  window.__clawdPause = (p) => host.setHidden(p); const bt = battery(); root.append(bt.el); const pull = watchPhone(host, (s) => bt.set(s, host.cfg.settings.phone.battery, host.cfg.settings.phone.lowAt)); host.onConfig = () => pull(); window.__clawdResume = () => { if (wantOut) { if (window.Native?.overlayAllowed?.()) out(); wantOut = false; } if (!sheet.hidden) panel.rerender(); power(); }; window.__clawd = host; host.start(); pull();
  if (!host.cfg.settings.onboarded) { const tip = h('div', { class: 'tip', role: 'status' }, h('p', null, 'Ketuk untuk menyapa, geser untuk mengangkat, tekan lama untuk menu.'), h('button', { type: 'button', class: 'btn', onclick: () => { tip.remove(); host.edit((c) => { c.settings.onboarded = true; }); } }, 'Mengerti')); root.append(tip); }
})();
