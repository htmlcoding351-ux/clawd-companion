/** Kerangka panel: navigasi 13 menu + penyimpanan konfigurasi. Dipakai jendela panel (Windows) dan lembar di Android/web. */
import { sanitize, type Config } from '../core/persistence/config';
import { platform, type Bus } from '../platform/platform';
import { AudioPlayer } from '../stage/audio';
import type { HostState } from '../app/protocol';
import type { Ctx, ViewFn } from './context';
import { h } from './dom';
import { companions, personalityView } from './views-characters';
import { animations, expressions } from './views-gallery';
import { about, activities, coding, conversations, cursor, dashboard, performanceView, settings, sound } from './views-control';

export const VIEWS: [string, string, ViewFn][] = [
  ['dashboard', 'Dashboard', dashboard], ['companions', 'Companions', companions], ['expressions', 'Expressions', expressions], ['animations', 'Animations', animations], ['activities', 'Activities', activities], ['conversations', 'Conversations', conversations],
  ['coding', 'Coding Mode', coding], ['cursor', 'Cursor Interaction', cursor], ['sound', 'Sound', sound], ['personality', 'Personality', personalityView], ['performance', 'Performance', performanceView], ['settings', 'Settings', settings], ['about', 'About', about],
];
export function mountPanel(root: HTMLElement, bus: Bus, initial: Config, onClose?: () => void) {
  let sel = initial.companions[0].id, subs: ((s: HostState) => void)[] = [], saveT = 0, toastT = 0;
  const main = h('main', { tabIndex: -1 }), title = h('h2', null), toast = h('div', { class: 'toast', role: 'status' }), nav = h('nav', { 'aria-label': 'Menu' }, VIEWS.map(([id, l]) => h('button', { type: 'button', 'data-v': id, onclick: () => x.go(id) }, l)));
  const save = () => { clearTimeout(saveT); saveT = 0; void platform.save('config', x.cfg); };
  const x: Ctx = {
    cfg: initial, state: null, audio: new AudioPlayer(() => x.cfg.settings.sound), view: 'dashboard',
    edit(f, re) { const c = structuredClone(x.cfg); f(c); x.cfg = sanitize(c); bus.send('config', x.cfg); clearTimeout(saveT); saveT = window.setTimeout(save, 300); if (re) x.rerender(); },
    send: (c) => bus.send('cmd', c), go(v) { x.view = v; render(); main.scrollTop = 0; }, rerender() { const y = main.scrollTop, id = (document.activeElement as HTMLElement | null)?.id; render(); main.scrollTop = y; if (id) document.getElementById(id)?.focus(); },
    toast(t) { toast.textContent = t; toast.classList.add('on'); clearTimeout(toastT); toastT = window.setTimeout(() => toast.classList.remove('on'), 2600); },
    onState(f) { subs.push(f); if (x.state) f(x.state); }, who: () => x.cfg.companions.find((c) => c.id === sel) ?? x.cfg.companions[0], pick(id) { sel = id; x.rerender(); },
  };
  function render() {
    const [, l, f] = VIEWS.find(([id]) => id === x.view) ?? VIEWS[0]; subs = []; title.textContent = l;
    main.replaceChildren(h('div', { class: 'view', 'data-view': x.view }, title, ...f(x))); nav.querySelectorAll('button').forEach((b) => { const on = b.dataset.v === x.view; b.toggleAttribute('aria-current', on); if (on && b.offsetParent) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  }
  root.classList.add('panel'); root.append(nav, main, toast);
  if (onClose) root.append(h('button', { type: 'button', class: 'close', onclick: onClose }, 'Tutup'));
  bus.on('state', (s: HostState) => { x.state = s; if (root.offsetParent !== null || root === document.body) subs.forEach((f) => f(s)); });
  bus.on('config', (c: Config) => { const n = sanitize(c); if (JSON.stringify(n) !== JSON.stringify(x.cfg)) { x.cfg = n; if (!root.contains(document.activeElement) || !/INPUT|TEXTAREA/.test(document.activeElement!.tagName)) x.rerender(); } });
  const hello = () => { if (!document.hidden && !root.hidden) bus.send('cmd', { t: 'hello' }); }; setInterval(hello, 2000); hello();
  window.addEventListener('pagehide', () => { if (saveT) save(); });
  render(); return Object.assign(x, { hello });
}
