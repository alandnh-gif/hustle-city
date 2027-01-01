/* Tastatur, Maus und Touch liefern dieselben Aktionen. */
import { G } from './state.js';
import { clamp, hyp } from './util.js';
const K = {}, once = {}, T = { x: 0, y: 0, on: false }, B = {}; let mdx = 0, mdy = 0; export let sens = 1; export const setSens = v => sens = v;
export const wheelVec = { x: 0, y: 0 };
const $ = i => document.getElementById(i);
export const press = k => once[k] = true;
export function lock() { if (G.touch) return; if (G.cine?.on || G.player?.music) return; try { const r = $('view').requestPointerLock?.(); r?.catch?.(() => { G.noLock = true; }); } catch { G.noLock = true; } }
export function initInput() {
  addEventListener('keydown', e => { if (e.repeat) { if (['Space', 'Tab'].includes(e.code)) e.preventDefault(); return; } if (!G.running) return; K[e.code] = true; once[e.code] = true; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code) && !G.menu) e.preventDefault(); if (e.code === 'Escape' || e.code === 'KeyP') G.ui.esc(); if (e.code === 'KeyM') G.ui.toggleMap(); if (e.code === 'KeyT') G.ui.phone(); if (e.code === 'Tab') G.ui.wheel(true); });
  addEventListener('keyup', e => { K[e.code] = false; if (e.code === 'Tab' && G.running) G.ui.wheelUp(); }); addEventListener('blur', () => { for (const k in K) K[k] = false; });
  addEventListener('wheel', e => { if (G.running && !G.menu && !G.ui.wh) once['wh'] = e.deltaY > 0 ? 1 : -1; }, { passive: true }); $('gun').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); once.wpn = true; });
  const v = $('view'); v.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('contextmenu', e => G.running && e.preventDefault());
  v.addEventListener('mousedown', e => { if (G.touch || !G.running || G.menu) return; if (!document.pointerLockElement && !G.noLock) { lock(); return; } K['M' + e.button] = true; once['M' + e.button] = true; }); addEventListener('mouseup', e => K['M' + e.button] = false);
  addEventListener('mousemove', e => { if (G.touch || G.menu || !G.running) return; if (G.ui.wh) { wheelVec.x += e.movementX; wheelVec.y += e.movementY; return; } if (document.pointerLockElement || G.noLock) { mdx += e.movementX; mdy += e.movementY; } });
  document.addEventListener('pointerlockerror', () => G.noLock = true); document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && G.running && !G.menu && !G.noLock && !G.cine.on && !G.player.music && !G.player.gone) G.ui.open('pause'); });
  addEventListener('touchstart', () => { if (!G.touch) { G.touch = true; document.body.classList.add('touch'); } }, { once: true, passive: true });
  // Touch: links Joystick, rechts Kamera
  const st = $('stick'), kn = $('knob'); let sid = null, sx = 0, sy = 0, cid = null, cx = 0, cy = 0;
  v.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !G.running || G.menu) return; e.preventDefault(); if (e.clientX < innerWidth * .42 && sid === null) { sid = e.pointerId; sx = clamp(e.clientX, 72, innerWidth); sy = clamp(e.clientY, 80, innerHeight - 80); st.style.left = sx + 'px'; st.style.top = sy + 'px'; st.classList.add('on'); T.on = true; } else if (cid === null) { cid = e.pointerId; cx = e.clientX; cy = e.clientY; } try { v.setPointerCapture(e.pointerId); } catch { } });
  v.addEventListener('pointermove', e => { if (e.pointerId === sid) { let dx = (e.clientX - sx) / 62, dy = (e.clientY - sy) / 62; const l = hyp(dx, dy); if (l > 1) { dx /= l; dy /= l; } T.x = dx; T.y = dy; kn.style.transform = `translate(${dx * 46}px,${dy * 46}px)`; } else if (e.pointerId === cid) { mdx += (e.clientX - cx) * 2.1; mdy += (e.clientY - cy) * 1.8; cx = e.clientX; cy = e.clientY; } });
  const up = e => { if (e.pointerId === sid) { sid = null; T.x = T.y = 0; T.on = false; kn.style.transform = ''; st.classList.remove('on'); st.style.left = st.style.top = ''; } if (e.pointerId === cid) cid = null; }; v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
  document.querySelectorAll('#pad [data-k]').forEach(b => { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch { } if (k === 'wheel') { G.ui.wheel(!G.ui.wh); return; } if (k === 'sprint') { B.sprint = !B.sprint; b.classList.toggle('on', B.sprint); return; } B[k] = true; once['T' + k] = true; b.classList.add('on'); }); const u = () => { if (k === 'sprint') return; B[k] = false; b.classList.remove('on'); }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('lostpointercapture', u); });
  for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, e => e.preventDefault()); document.addEventListener('touchmove', e => { if (G.running && !G.menu) e.preventDefault(); }, { passive: false });
}
export const clearSprint = () => { B.sprint = false; document.querySelector('#pad [data-k=sprint]')?.classList.remove('on'); };
export function look() { const r = [mdx * sens, mdy * sens]; mdx = mdy = 0; return r; }
export function read() {
  const k = (...c) => c.some(x => K[x]) ? 1 : 0, o = (...c) => c.some(x => once[x]); let mx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), mz = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'); if (T.on) { mx = T.x; mz = -T.y; if (hyp(mx, mz) < .16) mx = mz = 0; } if (G.touch && B.sprint && hyp(mx, mz) < .1) { if ((read.idle = (read.idle || 0) + 1) > 40) clearSprint(); } else read.idle = 0;
  const I = { mx, mz, sprint: k('ShiftLeft', 'ShiftRight') || B.sprint, jumpP: o('Space', 'Tjump'), crouchP: o('KeyC', 'Tcrouch'), crouch: k('KeyC') || B.crouch, up: k('Space') || !!B.jump, dodgeP: o('KeyQ'), punchP: o('M0', 'Tpunch'), block: k('M2') || !!B.block, useP: o('KeyE', 'Tuse'), maskP: o('KeyV', 'Tmask'), gas: Math.max(k('KeyW', 'ArrowUp'), B.gas ? 1 : 0), brakeP: Math.max(k('KeyS', 'ArrowDown'), B.brake ? 1 : 0), steer: T.on ? clamp(T.x * 1.15, -1, 1) : mx, hand: k('Space') || !!B.hand, nos: k('ShiftLeft', 'ShiftRight') || !!B.nitro, hornP: o('KeyH', 'Thorn'), fire: k('M0') || !!B.punch, reloadP: o('KeyR'), wpnP: o('wpn'), wheel: once.wh || 0 }; for (let i = 0; i < 5; i++) I['w' + i] = !!once['Digit' + (i + 1)];
  for (const q in once) delete once[q]; return I;
}
