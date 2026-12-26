/** Android overlay: satu karakter dalam jendela kecil yang digeser lewat WindowManager. */
import '../styles/app.css';
import { Host } from '../app/host';
import { toPresence } from '../core/coding/status';
import { localBus } from '../platform/platform';

document.documentElement.classList.add('overlay');
const root = document.getElementById('app')!, N = window.Native;
void (async () => {
  const host = await Host.create(root, localBus(), { onMenu: () => N?.openApp?.(), onDouble: () => N?.openApp?.() }, (c) => {
    const first = c.companions.find((x) => x.active) ?? c.companions[0]; c.companions = [{ ...first, active: true }]; c.settings.size = Math.min(2.5, c.settings.size); c.settings.fps = Math.min(30, c.settings.fps) as 30 | 15; c.settings.cursorMode = 'off';
  });
  // Area gerak = layar perangkat (dp); jendela kecil mengikuti posisi karakter.
  let sw = 360, sh = 640; const W = innerWidth, H = innerHeight, e = host.engine;
  const area = () => { try { [sw, sh] = JSON.parse(N?.screen?.() ?? '[360,640]'); } catch { /* pakai ukuran terakhir */ } e.setAreas([{ x: 0, y: 0, w: sw, h: sh }]); }; area(); setInterval(area, 3000);
  const a0 = () => e.actors[0]; let lx = -1, ly = -1;
  const draw = host.stage.draw.bind(host.stage);
  // geser seluruh lapisan agar karakter selalu di tengah-bawah jendela kecil
  host.stage.draw = (n?: number, f?: boolean) => { const a = a0(); if (!a) return; const wx = Math.round(a.body.x - W / 2), wy = Math.round(a.body.y - H + 12); if (wx !== lx || wy !== ly) { lx = wx; ly = wy; N?.move?.(wx, wy); } const { x, y } = a.body; a.body.x = W / 2; a.body.y = H - 12; draw(n, f); a.body.x = x; a.body.y = y; };
  window.__clawdPointer = (t, x, y) => { const id = a0()?.cfg.id; if (!id) return; if (t === 'grab') e.grab(id, x, y); else if (t === 'move') e.dragTo(x, y); else if (t === 'drop') e.drop(); else if (t === 'tap') e.tap(id); };
  window.__clawdPresence = (p) => e.setPresence(toPresence(p)); N?.watchClaude?.(host.cfg.settings.detectClaude);
  window.__clawdPause = (p) => host.setHidden(p); window.__clawdReload = () => location.reload(); window.__clawd = host; host.setHidden(document.hidden);
})();
