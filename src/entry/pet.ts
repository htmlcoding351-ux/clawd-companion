/** Android overlay: tiap karakter punya jendela kecil sendiri yang digeser WindowManager. Jendela 0 menjalankan engine; yang lain hanya menggambar. */
import '../styles/app.css';
import { ANIM } from '../core/animation/animations';
import { EXPR } from '../core/expression/expressions';
import { Host } from '../app/host';
import { battery, watchPhone } from '../app/phone';
import { toPresence } from '../core/coding/status';
import { localBus } from '../platform/platform';

const MAX = 3;
interface Pose { x: number; y: number; d: 1 | -1; a: string; at: number; e: string; et: number; g: [number, number]; b: string; k: boolean; air: boolean }
type Msg = { t: 'pose'; l: Pose[] } | { t: 'ptr'; i: number; k: string; x: number; y: number };
document.documentElement.classList.add('overlay');
const root = document.getElementById('app')!, N = window.Native, me = Math.min(MAX - 1, Math.max(0, Number(new URLSearchParams(location.search).get('i')) || 0));
void (async () => {
  const host = await Host.create(root, localBus(), { onMenu: () => N?.openApp?.(), onDouble: () => N?.openApp?.() }, (c) => {
    if (!c.companions.some((x) => x.active)) c.companions[0].active = true;
    const S = c.settings; S.maxActive = Math.min(MAX, S.maxActive); S.size = Math.min(2, S.size); S.fps = Math.min(30, S.fps) as 30 | 15; S.cursorMode = 'off';
  });
  const e = host.engine, bc = new BroadcastChannel('clawd-pets'), send = (m: Msg) => bc.postMessage(m); let lx = NaN, ly = NaN;
  const raw = host.stage.draw.bind(host.stage);
  /** Gambar hanya karakter milik jendela ini, selalu di tengah-bawah; jendelanya yang berpindah. */
  const draw = (n?: number, f?: boolean) => {
    const all = e.actors, items = e.items, a = all[me]; if (!a) return;
    // jendela yang belum tampil melaporkan ukuran 0
    const W = innerWidth || 170, H = innerHeight || 170, { x, y } = a.body, wx = Math.round(x - W / 2), wy = Math.round(y - H + 12); if (wx !== lx || wy !== ly) { lx = wx; ly = wy; N?.move?.(wx, wy); }
    a.body.x = W / 2; a.body.y = H - 12; e.actors = [a]; e.items = [];
    try { raw(n, f); } finally { a.body.x = x; a.body.y = y; e.actors = all; e.items = items; }
  };
  const pointer = (i: number, k: string, x: number, y: number) => { const id = e.actors[i]?.cfg.id; if (!id) return; if (k === 'grab') e.grab(id, x, y); else if (k === 'move') e.dragTo(x, y); else if (k === 'drop') e.drop(); else if (k === 'tap') e.tap(id); };
  window.__clawdReload = () => location.reload(); window.__clawd = host;
  if (me > 0) {
    host.setPaused(true); host.stage.draw = draw; window.__clawdPause = () => {}; window.__clawdPresence = () => {};
    window.__clawdPointer = (k, x, y) => send({ t: 'ptr', i: me, k, x, y });
    bc.onmessage = (v: MessageEvent<Msg>) => {
      const p = v.data.t === 'pose' ? v.data.l[me] : null, a = e.actors[me], an = p && ANIM.get(p.a), ex = p && EXPR.get(p.e); if (!p || !a || !an || !ex) return;
      Object.assign(a.body, { x: p.x, y: p.y, air: p.air }); a.dir = p.d; a.anim = an; a.animT = p.at; a.expr = ex; a.exprT = p.et; a.gaze = p.g; a.bubble = p.b ? { text: p.b, until: Infinity, talkUntil: p.k ? Infinity : 0 } : null; draw();
    };
    return;
  }
  // Area gerak = layar perangkat (dp)
  let sw = 360, sh = 640, tag = () => {};
  const area = () => { try { [sw, sh] = JSON.parse(N?.screen?.() ?? '[360,640]'); } catch { /* pakai ukuran terakhir */ } e.setAreas([{ x: 0, y: 0, w: sw, h: sh }]); }; area(); setInterval(area, 3000);
  host.stage.draw = (n, f) => {
    draw(n, f); tag();
    if (e.actors.length > 1) send({ t: 'pose', l: e.actors.map((a) => ({ x: a.body.x, y: a.body.y, d: a.dir, a: a.anim.id, at: a.animT, e: a.expr.id, et: a.exprT, g: a.gaze, b: a.bubble?.text ?? '', k: !!a.bubble && e.time < a.bubble.talkUntil, air: a.body.air })) });
  };
  bc.onmessage = (v: MessageEvent<Msg>) => { const m = v.data; if (m.t === 'ptr') pointer(m.i, m.k, m.x, m.y); };
  window.__clawdPointer = (k, x, y) => pointer(0, k, x, y);
  window.__clawdPresence = (p) => e.setPresence(toPresence(p)); N?.watchClaude?.(host.cfg.settings.detectClaude); N?.count?.(e.actors.length);
  const bt = battery(), P = host.cfg.settings.phone; bt.el.classList.add('pettag'); root.append(bt.el); tag = () => { const a = e.actors[0]; bt.el.style.top = `${(innerHeight || 170) - 12 - 40 * e.size - 22}px`; bt.el.style.visibility = !a || a.bubble ? 'hidden' : 'visible'; };
  const pull = watchPhone(host, (s) => bt.set(s, P.battery, P.lowAt)); host.setHidden(document.hidden); pull();
})();
