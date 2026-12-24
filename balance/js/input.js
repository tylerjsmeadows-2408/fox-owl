// Fingers. Every touch ends up as down / move / up / tap / pinch on the scene that is showing.
import { canvas } from './gl.js';
export const input = { target: null, last: 0, on: true };
/** somebody is there: called on every touch and whenever something new begins */
export const here = () => { input.last = performance.now(); };
/** nobody has touched the glass for a while, or a grown-up is reading the panel: no spoken reminders */
export const away = () => performance.now() - input.last > 80000 || !document.querySelector('#grown').hidden;
addEventListener('pointerdown', here, true);
const P = new Map();
const call = (n, ...a) => { if (input.on) input.target?.[n]?.(...a); };
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button) return;
  input.last = performance.now(); try { canvas.setPointerCapture(e.pointerId); } catch {}
  const p = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, px: e.clientX, py: e.clientY, t: performance.now(), far: 0, dx: 0, dy: 0, vx: 0, vy: 0 };
  P.set(e.pointerId, p); if (P.size === 2) pinch0(); call('down', p, P.size);
});
let pd = 0, pcx = 0, pcy = 0, pinched = 0;
const two = () => [...P.values()].slice(0, 2);
function pinch0() { const [a, b] = two(); pd = Math.hypot(a.x - b.x, a.y - b.y); pcx = (a.x + b.x) / 2; pcy = (a.y + b.y) / 2; }
canvas.addEventListener('pointermove', e => {
  const p = P.get(e.pointerId); if (!p) return; input.last = performance.now();
  p.dx = e.clientX - p.x; p.dy = e.clientY - p.y; const dt = Math.max(1, performance.now() - (p.lt || p.t)); p.lt = performance.now();
  p.vx = p.vx * .6 + p.dx / dt * 400; p.vy = p.vy * .6 + p.dy / dt * 400;
  p.x = e.clientX; p.y = e.clientY; p.far = Math.max(p.far, Math.hypot(p.x - p.sx, p.y - p.sy));
  if (P.size === 2 && !input.target?.multi) {
    const [a, b] = two(), d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    if (a.far + b.far > 14) { pinched = performance.now(); call('pinch', d / Math.max(pd, 1), cx - pcx, cy - pcy); }
    pd = d; pcx = cx; pcy = cy; return;
  }
  if (performance.now() - pinched < 160 && !input.target?.multi) return;
  call('move', p, P.size);
});
const end = e => {
  const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); if (P.size === 2) pinch0();
  const still = performance.now() - (p.lt || p.t) > 90; if (still) p.vx = p.vy = 0;
  call('up', p, P.size);
  if (e.type === 'pointerup' && p.far < 16 && performance.now() - p.t < 600 && performance.now() - pinched > 200) (input.target?.tapAt ? call('tapAt', p) : call('tap', p));
};
canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
canvas.addEventListener('wheel', e => { e.preventDefault(); input.last = performance.now(); call('pinch', Math.exp(-e.deltaY * .0014), 0, 0); }, { passive: false });
addEventListener('contextmenu', e => e.preventDefault());
export const touches = P;
