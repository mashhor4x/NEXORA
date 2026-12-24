'use strict';

/**
 * NEXORA — camOverlay.js
 * نافذة الكاميرا العائمة أثناء التسجيل (فوق كل النوافذ، شفافة وبشكل الكاميرا المختار).
 * - تعرض الكاميرا الحية بالشكل والإطار المختارين (نفس محرك fx.js).
 * - أزرار تحكم: إيقاف مؤقت/استئناف، لقطة، كتم الميكروفون، إظهار التطبيق، إنهاء التسجيل.
 * - سحب النافذة من أي مكان + مقبض لتغيير الحجم مع الحفاظ على نسبة الشكل.
 */

const api = window.nexora;
const $ = (sel) => document.querySelector(sel);

const canvas = $('#camCanvas');
const ctx = canvas.getContext('2d');
const timerEl = $('#timer');
const pausedTag = $('#pausedTag');
const mutedTag = $('#mutedTag');
const msgEl = $('#msg');
const btnPause = $('#btnPause');
const btnStop = $('#btnStop');
const btnSnap = $('#btnSnap');
const btnMic = $('#btnMic');
const btnShow = $('#btnShow');
const grip = $('#resizeGrip');

const video = document.createElement('video');
video.muted = true;
video.playsInline = true;
video.autoplay = true;

let config = { lang: 'ar', shape: 'circle', frame: 'neon-red', thickness: 6, glow: 70, opacity: 100, mirror: false };
let state = null;
let aspect = 1;
let camReady = false;
let lastTimerText = '';
let lastCanvasW = 0;
let lastCanvasH = 0;
let msgKey = 'starting'; // starting | disconnected | error | ''

/* ---- اللغة (عربي / English) ---- */
function isEn() { return config.lang === 'en'; }
function tr(ar, en) { return isEn() ? en : ar; }

function setMsg(key) {
  msgKey = key;
  if (!key) { msgEl.hidden = true; return; }
  msgEl.hidden = false;
  if (key === 'starting') msgEl.textContent = tr('جاري تشغيل الكاميرا…', 'Starting camera…');
  else if (key === 'disconnected') msgEl.textContent = tr('انقطعت الكاميرا', 'Camera disconnected');
  else if (key === 'error') msgEl.textContent = tr('تعذر تشغيل الكاميرا — قد تكون مستخدمة في نافذة أخرى', 'Could not start the camera — it may be in use by another window');
}

function applyLang() {
  const en = isEn();
  document.documentElement.lang = en ? 'en' : 'ar';
  document.documentElement.dir = en ? 'ltr' : 'rtl';
  document.title = tr('NEXORA — كاميرا عائمة', 'NEXORA — Floating Camera');
  pausedTag.textContent = tr('موقوف مؤقتاً', 'Paused');
  mutedTag.textContent = tr('الميكروفون مكتوم', 'Microphone muted');
  btnSnap.title = tr('لقطة (Screenshot)', 'Screenshot');
  btnSnap.setAttribute('aria-label', tr('لقطة', 'Screenshot'));
  btnMic.title = tr('كتم / تشغيل الميكروفون', 'Mute / unmute microphone');
  btnMic.setAttribute('aria-label', tr('الميكروفون', 'Microphone'));
  btnShow.title = tr('إظهار نافذة التطبيق', 'Show app window');
  btnShow.setAttribute('aria-label', tr('إظهار النافذة', 'Show window'));
  btnStop.title = tr('إنهاء التسجيل', 'End recording');
  btnStop.setAttribute('aria-label', tr('إنهاء التسجيل', 'End recording'));
  grip.title = tr('اسحب لتغيير الحجم', 'Drag to resize');
  if (msgKey) setMsg(msgKey);
  updateUI();
}

function fmtClock(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function applyConfig(cfg) {
  config = Object.assign(
    { lang: 'ar', shape: 'circle', frame: 'neon-red', thickness: 6, glow: 70, opacity: 100, mirror: false },
    cfg || {}
  );
  let info = { aspect: 1 };
  try {
    if (typeof nxShapeInfo === 'function') info = nxShapeInfo(config.shape) || info;
  } catch { /* ignore */ }
  aspect = Number(info.aspect) || 1;
  try { applyLang(); } catch { /* ignore */ }
}

function updateUI() {
  const st = state || {};
  const paused = !!st.paused;
  document.body.classList.toggle('paused', paused);
  document.body.classList.toggle('mic-muted', !!(st.hasMic && st.muted));
  pausedTag.hidden = !paused;
  mutedTag.hidden = !(st.hasMic && st.muted);
  btnMic.disabled = !st.hasMic;
  btnPause.title = paused ? tr('استئناف التسجيل', 'Resume recording') : tr('إيقاف مؤقت', 'Pause');
  btnPause.setAttribute('aria-label', btnPause.title);
}

function updateTimer() {
  const st = state;
  if (!st) return;
  let ms = Number(st.elapsedMs) || 0;
  if (!st.paused && st.at) ms += Math.max(0, Date.now() - st.at);
  const text = fmtClock(ms);
  if (text !== lastTimerText) {
    lastTimerText = text;
    timerEl.textContent = text;
  }
}

function ensureCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(2, Math.round(window.innerWidth * dpr));
  const h = Math.max(2, Math.round(window.innerHeight * dpr));
  if (w !== lastCanvasW || h !== lastCanvasH) {
    lastCanvasW = w;
    lastCanvasH = h;
    canvas.width = w;
    canvas.height = h;
  }
}

async function startCamera() {
  const q = config.quality || 'auto';
  const dims = q === '720p'
    ? { width: { ideal: 1280 }, height: { ideal: 720 } }
    : { width: { ideal: 1920 }, height: { ideal: 1080 } };
  const first = { video: { ...dims, frameRate: { ideal: 30 } }, audio: false };
  if (config.deviceId) first.video.deviceId = { exact: config.deviceId };
  const tries = [
    first,
    { video: { ...dims, frameRate: { ideal: 30 } }, audio: false },
    { video: true, audio: false }
  ];
  for (let i = 0; i < tries.length; i++) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(tries[i]);
      video.srcObject = stream;
      try { await video.play(); } catch { /* ignore */ }
      camReady = true;
      setMsg('');
      const vt = stream.getVideoTracks()[0];
      if (vt) {
        vt.addEventListener('ended', () => {
          camReady = false;
          setMsg('disconnected');
        });
      }
      return;
    } catch (err) {
      if (i === tries.length - 1) {
        camReady = false;
        setMsg('error');
      }
    }
  }
}

function loop(ts) {
  requestAnimationFrame(loop);
  ensureCanvas();
  const W = canvas.width;
  const H = canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (camReady && video.readyState >= 2 && video.videoWidth) {
    try { nxDrawOverlayCam(ctx, W, H, video, config, ts || performance.now()); } catch { /* ignore */ }
  }
  updateTimer();
}

/* ---- أزرار التحكم ---- */
btnPause.addEventListener('click', () => api.camOverlay.action('pause'));
btnStop.addEventListener('click', () => api.camOverlay.action('stop'));
btnSnap.addEventListener('click', () => api.camOverlay.action('snapshot'));
btnMic.addEventListener('click', () => api.camOverlay.action('mic'));
btnShow.addEventListener('click', () => api.camOverlay.action('showMain'));

/* ---- مقبض تغيير الحجم (مع الحفاظ على نسبة الشكل) ---- */
let drag = null;
grip.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  try { grip.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  drag = { sx: e.screenX, sy: e.screenY, sw: window.innerWidth, sh: window.innerHeight };
});
grip.addEventListener('pointermove', (e) => {
  if (!drag) return;
  let w = drag.sw + (e.screenX - drag.sx);
  w = Math.max(150, Math.min(1000, w));
  let h = w / aspect;
  if (h < 150) { h = 150; w = h * aspect; }
  if (h > 1000) { h = 1000; w = h * aspect; }
  api.camOverlay.setSize(Math.round(w), Math.round(h), 'tl');
});
const endDrag = () => { drag = null; };
grip.addEventListener('pointerup', endDrag);
grip.addEventListener('pointercancel', endDrag);

/* ---- الضبط الأولي ---- */
function fitInitial() {
  const cfg = config || {};
  const sw = (window.screen && window.screen.availWidth) ? window.screen.availWidth : 1920;
  let base = Math.round(sw * (Math.min(60, Math.max(5, Number(cfg.size) || 18)) / 100));
  base = Math.max(170, Math.min(760, base));
  let h = Math.round(base / aspect);
  h = Math.max(160, Math.min(720, h));
  const w = Math.round(h * aspect);
  api.camOverlay.setSize(w, h, cfg.position === 'free' ? 'center' : 'br');
}

async function boot() {
  try {
    const res = await api.camOverlay.getConfig();
    applyConfig(res && res.config);
    if (res && res.state) state = res.state;
  } catch { /* ignore */ }
  applyLang();
  updateUI();
  updateTimer();
  try { fitInitial(); } catch { /* ignore */ }
  startCamera();
  api.camOverlay.onState((st) => {
    state = st;
    updateUI();
  });
  requestAnimationFrame(loop);
}

window.addEventListener('contextmenu', (e) => e.preventDefault());
boot();
