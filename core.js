"use strict";
/* النواة: ثوابت، أدوات، صوت، إدخال (لوحة مفاتيح + عصا سحب + أزرار + يد تحكم) */
const $ = id => document.getElementById(id);
const C = $('c'), g = C.getContext('2d');
const PW = 560, PH = 270, W = 1120, H = 540, GROUND = 430, LANE_OFF = 34, GP = GROUND / 2, LOP = LANE_OFF / 2;
C.width = PW; C.height = PH; g.imageSmoothingEnabled = false;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

/* تكبير بدقة صحيحة قدر الإمكان */
function fit() {
  let s = Math.min(innerWidth / PW, innerHeight / PH);
  if (s >= 2) s = Math.floor(s);
  $('stage').style.width = Math.floor(PW * s) + 'px';
  $('stage').style.height = Math.floor(PH * s) + 'px';
  document.documentElement.style.setProperty('--u', s + 'px');
}
addEventListener('resize', fit); fit();

/* ====================== الصوت ====================== */
let AC = null, muted = false, musicCfg = null, mstep = 0, gameState = 'title';
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); musicLoop(); } catch (e) { AC = null; }
}
function sfx(f, d = .1, type = 'square', v = .04, slide = 0, delay = 0) {
  if (!AC || muted) return;
  try {
    const o = AC.createOscillator(), gn = AC.createGain(), n = AC.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f, n);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), n + d);
    gn.gain.setValueAtTime(v, n); gn.gain.exponentialRampToValueAtTime(.0001, n + d);
    o.connect(gn); gn.connect(AC.destination); o.start(n); o.stop(n + d + .02);
  } catch (e) {}
}
function jingle(notes, step = .09, type = 'triangle', v = .05) { notes.forEach((f, i) => sfx(f, .16, type, v, 0, i * step)); }
function musicLoop() {
  const tick = () => {
    const cfg = musicCfg;
    if (AC && !muted && cfg && gameState !== 'title') {
      const n = cfg.scale[mstep % cfg.scale.length]; mstep++;
      sfx(cfg.root * Math.pow(2, n / 12), cfg.len, cfg.wave, cfg.vol);
      if (mstep % 4 === 1) sfx(cfg.root / 2, cfg.len * 1.6, 'sine', cfg.vol * 1.6);
      if (cfg.boss && mstep % 2 === 0) sfx(cfg.root / 4, .08, 'square', .02);
    }
    setTimeout(tick, musicCfg ? musicCfg.step : 300);
  };
  tick();
}

/* ====================== الإدخال ====================== */
const keys = {}, Q = {}; let pq = {}, axisX = null;
function kd(k) { if (!keys[k]) Q[k] = true; keys[k] = true; }
function ku(k) { keys[k] = false; }
const press = k => !!pq[k];
const KMAP = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', Space: 'J', KeyZ: 'J', KeyX: 'A', KeyJ: 'A', KeyE: 'A', Enter: 'A', ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D', KeyC: 'F', KeyK: 'F', KeyF: 'F', KeyQ: 'Q', KeyV: 'Q', Escape: 'P', KeyP: 'P' };
const CMAP = { arrowleft: 'L', a: 'L', arrowright: 'R', d: 'R', ' ': 'J', z: 'J', x: 'A', j: 'A', e: 'A', enter: 'A', arrowup: 'U', w: 'U', arrowdown: 'D', s: 'D', c: 'F', k: 'F', f: 'F', q: 'Q', v: 'Q', escape: 'P', p: 'P' };
const keyOf = e => KMAP[e.code] || CMAP[(e.key || '').toLowerCase()];
addEventListener('keydown', e => {
  if (e.code === 'KeyM') { if (!e.repeat) { muted = !muted; toast(muted ? 'الصوت: مغلق' : 'الصوت: مفتوح', 1200); } return; }
  if (e.code === 'KeyT') { if (!e.repeat) toggleTouch(); return; }
  const k = keyOf(e); if (!k) return;
  e.preventDefault(); initAudio(); if (!e.repeat) kd(k);
});
addEventListener('keyup', e => { const k = keyOf(e); if (k) { e.preventDefault(); ku(k); } });
function releaseAll() { for (const k in keys) keys[k] = false; axisX = null; }
addEventListener('blur', releaseAll);
document.addEventListener('visibilitychange', () => { if (document.hidden) { releaseAll(); if (typeof pauseGame === 'function') pauseGame(); } });
addEventListener('pointerdown', () => { try { window.focus(); $('wrap').focus({ preventScroll: true }); } catch (e) {} initAudio(); });

let touchOn = true;
function toggleTouch(v) { touchOn = v === undefined ? !touchOn : v; $('touch').style.display = touchOn ? 'block' : 'none'; $('joyZone').style.display = touchOn ? 'block' : 'none'; try { localStorage.setItem('rua_touch', touchOn ? '1' : '0'); } catch (e) {} }
try { const s = localStorage.getItem('rua_touch'); if (s !== null) touchOn = s === '1'; } catch (e) {}
toggleTouch(touchOn);
$('tgl').addEventListener('click', () => toggleTouch());

/* الأزرار */
document.querySelectorAll('#touch .b').forEach(b => {
  const k = b.dataset.k;
  const on = e => { e.preventDefault(); initAudio(); kd(k); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) {} };
  const off = e => { e.preventDefault(); ku(k); b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
});

/* عصا السحب العائمة: تظهر حيث تلمس، اسحب يمينًا/يسارًا للمشي، واسحب لأعلى/لأسفل لتبديل المسار */
(() => {
  const zone = $('joyZone'), base = $('joyBase'), knob = $('joyKnob');
  let pid = null, ox = 0, oy = 0, latch = 0;
  const R = () => Math.max(34, Math.min(innerWidth, innerHeight) * .1);
  const set = (el, x, y) => { el.style.left = x + 'px'; el.style.top = y + 'px'; };
  zone.addEventListener('pointerdown', e => {
    if (pid !== null) return; e.preventDefault(); initAudio(); pid = e.pointerId; ox = e.clientX; oy = e.clientY; latch = 0;
    try { zone.setPointerCapture(pid); } catch (x) {}
    base.style.display = knob.style.display = 'block'; set(base, ox, oy); set(knob, ox, oy); zone.classList.add('active');
  });
  zone.addEventListener('pointermove', e => {
    if (e.pointerId !== pid) return; e.preventDefault();
    const r = R(); let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy);
    // السحب الطويل يحرّك القاعدة فلا تضيع العصا
    if (d > r * 1.6) { const k = (d - r * 1.6) / d; ox += dx * k; oy += dy * k; set(base, ox, oy); dx = e.clientX - ox; dy = e.clientY - oy; }
    const m = Math.min(1, Math.hypot(dx, dy) / r), ang = Math.atan2(dy, dx);
    set(knob, ox + Math.cos(ang) * m * r, oy + Math.sin(ang) * m * r);
    const ax = clamp(dx / r, -1, 1); axisX = Math.abs(ax) < .2 ? 0 : Math.sign(ax) * Math.min(1, (Math.abs(ax) - .2) / .45);
    const ny = dy / r;
  });
  const end = e => { if (e.pointerId !== pid) return; pid = null; axisX = null; base.style.display = knob.style.display = 'none'; zone.classList.remove('active'); };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); zone.addEventListener('lostpointercapture', end);
})();

/* يد التحكم */
const gpPrev = {};
function pollGamepad() {
  let gp = null; try { gp = (navigator.getGamepads && navigator.getGamepads()[0]) || null; } catch (e) {}
  if (!gp) return;
  const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), set = (k, v) => { if (v && !gpPrev[k]) kd(k); if (!v && gpPrev[k]) ku(k); gpPrev[k] = v; };
  const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
  if (Math.abs(ax) > .3 || b(14) || b(15)) axisX = b(14) ? -1 : b(15) ? 1 : ax; else if (gpPrev.ax) axisX = null;
  gpPrev.ax = Math.abs(ax) > .3 || b(14) || b(15);
  set('J', b(0)); set('A', b(2)); set('F', b(1)); set('Q', b(3)); set('P', b(9)); set('U', ay < -.6 || b(12)); set('D', ay > .6 || b(13));
}
