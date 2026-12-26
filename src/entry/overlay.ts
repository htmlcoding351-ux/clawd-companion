/** Windows: jendela transparan sepanjang desktop. Klik menembus ke aplikasi di belakang kecuali tepat di atas karakter. */
import '../styles/app.css';
import type { Monitors, HookStatus } from '../platform/platform';
import { platform, windowBus } from '../platform/platform';
import { Host } from '../app/host';
import { isStatus, toPresence } from '../core/coding/status';
import { PetMenu } from '../ui/menu';

document.documentElement.classList.add('overlay');
const root = document.getElementById('app')!;
void (async () => {
  const native = platform.kind === 'tauri', core = native ? await import('@tauri-apps/api/core') : null, ev = native ? await import('@tauri-apps/api/event') : null;
  const call = <T>(c: string, a?: Record<string, unknown>) => (core ? core.invoke<T>(c, a) : Promise.resolve(null as T));
  let menu: PetMenu;
  const openPanel = () => { if (native) void call('open_panel'); else window.open('panel.html', 'panel', 'width=980,height=720'); };
  const host = await Host.create(root, windowBus(), { onMenu: (a, x, y) => { if (a) menu.show(a, x, y); }, onDouble: openPanel });
  const setHidden = (on: boolean) => { menu.close(); host.setHidden(on); void call('set_visible', { on: !on }); };
  menu = new PetMenu(root, host, { panel: openPanel, hide: () => setHidden(true), quit: () => { host.flush(); setTimeout(() => void call('quit'), 150); } });
  const areas = async () => { const m = await call<Monitors | null>('get_monitors'), k = window.devicePixelRatio || 1; host.engine.setAreas(m?.areas.length ? m.areas.map((r) => ({ x: r.x / k, y: r.y / k, w: r.w / k, h: r.h / k })) : [{ x: 0, y: 0, w: innerWidth, h: innerHeight }]); };
  await areas(); window.addEventListener('resize', () => void areas());
  let pass: boolean | null = null, outside = 0; const S = () => host.cfg.settings;
  const setPass = (p: boolean) => { if (p !== pass) { pass = p; void call('set_passthrough', { on: p }); } };
  const pointer = (x: number, y: number) => {
    host.stage.pointer(x, y); const r = menu.rect;
    const inMenu = !!r && x > r.left - 6 && x < r.right + 6 && y > r.top - 6 && y < r.bottom + 6;
    if (r && !inMenu) { if (!outside) outside = performance.now(); else if (performance.now() - outside > 900) { menu.close(); outside = 0; } } else outside = 0;
    setPass(!(host.stage.dragging || inMenu || (!S().clickThrough && !!host.stage.hit(x, y, 2))));
  };
  let applied = ''; const opts = () => { const k = `${S().onTop}${S().detectClaude}`; if (k !== applied) { applied = k; void call('set_on_top', { on: S().onTop }); void call('set_detect', { on: S().detectClaude }); } if (S().clickThrough) setPass(true); }; host.onConfig = opts; opts(); setPass(true);
  if (ev) {
    await ev.listen<[number, number]>('clawd:cursor', (e) => { const k = window.devicePixelRatio || 1; pointer(e.payload[0] / k, e.payload[1] / k); });
    await ev.listen('clawd:areas', () => void areas()); await ev.listen<boolean>('clawd:fullscreen', (e) => { host.engine.fullscreen = e.payload; });
    await ev.listen<string | null>('clawd:claude', (e) => host.engine.setPresence(toPresence(e.payload)));
    await ev.listen<string>('clawd:tray', (e) => { const a = e.payload; if (a === 'pause') host.setPaused(!host.paused); else if (a === 'show') setHidden(false); else if (a === 'hide') setHidden(true); else if (a === 'quit') { host.flush(); setTimeout(() => void call('quit'), 200); } else if (a === 'clickthrough') host.edit((c) => { c.settings.clickThrough = !c.settings.clickThrough; }); else if (a === 'focus') host.edit((c) => { c.settings.focusMode = !c.settings.focusMode; }); });
    let seen = 0; setInterval(() => { if (!S().claudeCode || host.paused) return; void call<HookStatus | null>('hook_status').then((h) => { if (h && h.ts > seen) { const first = seen === 0; seen = h.ts; if ((!first || Date.now() - h.ts < 10_000) && isStatus(h.status)) host.engine.setStatus(h.status); } }); }, 500);
  }
  host.onState = (p) => { void call('set_paused', { on: p }); };
  window.__clawd = host; host.start(); void call('ready');
})();
