'use strict';

/**
 * NEXORA — مسجّل الشاشة
 * العملية الرئيسية (Main Process):
 *  - إنشاء النافذة الرئيسية (بدون إطار، مع تحكم مخصص بالنافذة).
 *  - قراءة مصادر الالتقاط الحقيقية عبر desktopCapturer (شاشات + نوافذ).
 *  - حفظ التسجيلات واللقطات وقائمة «التسجيلات» والإعدادات عبر IPC.
 *  - بروتوكول وسائط محلي آمن (nexora-media://) لتشغيل المقاطع والصور المصغّرة.
 */

const {
  app, BrowserWindow, Menu, ipcMain, dialog, desktopCapturer, screen,
  session, shell, protocol, powerSaveBlocker, nativeImage, globalShortcut, Tray
} = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const { Readable } = require('node:stream');
const { spawn } = require('node:child_process');

const SMOKE = process.env.NEXORA_SMOKE === '1';
const APP_TITLE = 'NEXORA';

if (SMOKE) {
  // وضع الاختبار الآلي: ملف تعريف مؤقت حتى لا تتأثر بيانات المستخدم الحقيقية
  try { app.setPath('userData', path.join(os.tmpdir(), 'nexora-smoke-profile')); } catch { /* ignore */ }
}

// تطبيق إعدادات الأداء/الترميز المبكرة (يجب أن تسبق تشغيل Chromium)
(function applyEarlyGraphicsSettings() {
  try {
    const sf = path.join(app.getPath('userData'), 'settings.json');
    let raw = {};
    try { raw = JSON.parse(fs.readFileSync(sf, 'utf8')); } catch { raw = {}; }
    if (raw && raw.compatMode === true) {
      // وضع التوافق للأجهزة الضعيفة: تعطيل تسريع الرسومات بالكامل
      try { app.disableHardwareAcceleration(); } catch { /* ignore */ }
    }
    if (raw && raw.encoderMode === 'cpu') {
      // الترميز على المعالج (CPU)
      try { app.commandLine.appendSwitch('disable-accelerated-video-encode'); } catch { /* ignore */ }
    } else if (raw && raw.encoderMode === 'gpu') {
      // الترميز على كرت الشاشة (GPU)
      try { app.commandLine.appendSwitch('enable-accelerated-video-encode'); } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
})();

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'nexora-media',
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true }
  }
]);

const gotLock = SMOKE ? true : app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

let mainWindow = null;
let pendingCapture = null;       // آخر طلب التقاط: { sourceId, systemAudio }
let powerBlockerId = null;
let smokeOutputDir = null;

const DEFAULT_SETTINGS = {
  theme: 'light',
  language: 'ar',                // ar | en — لغة واجهة التطبيق
  themePreset: '',               // ثيم من الـ 1000 (فارغ = الافتراضي)
  saveDir: '',
  resolution: '1080p',
  fps: 30,
  systemAudio: true,
  mic: true,
  webcamOverlay: true,
  webcamPosition: 'br',          // (قديم - للتوافق)
  webcamShape: 'circle',         // (قديم - للتوافق)
  webcamSize: 20,                // (قديم - للتوافق)
  sourceId: '',
  region: { x: 0.15, y: 0.15, w: 0.7, h: 0.7 },

  // ===== تحديث 4.3: قسم التسجيل =====
  countdown: 0,                  // 0 | 3 | 5 | 10 ثوانٍ
  bitrate: 16,                   // 2..50 ميغابت
  autoStop: 0,                   // دقائق (0 = إيقاف)
  saveFormat: 'auto',            // auto | mp4 | webm

  // ===== الكاميرا / الفيس كام =====
  camShape: 'circle',            // أحد الأشكال الاثنين والثلاثين
  camFrame: 'neon-red',          // أحد الإطارات الثلاثة والتسعين
  camThickness: 6,               // سماكة الإطار 1..20
  camGlow: 70,                   // شدة التوهج 0..100
  camMirror: false,              // عكس أفقي
  camSize: 22,                   // 5..60 % من عرض الشاشة
  camOpacity: 100,               // 20..100 %
  camPosition: 'br',             // tl | tr | bl | br | free
  camFreeX: 0.82,                // مركز أفقي (0..1) عند الموضع الحر
  camFreeY: 0.8,                 // مركز رأسي (0..1)
  camDeviceId: '',               // جهاز الكاميرا المختار (فارغ = الافتراضي)
  camQuality: 'auto',            // auto | 720p | 1080p
  camFrameColor1: '#f5c241',     // لون الإطارات الخاصة بالشكل — أساسي
  camFrameColor2: '#f4a261',     // لون الإطارات الخاصة بالشكل — ثانوي

  // ===== الأداء والترميز (جديد) =====
  encoderMode: 'auto',           // auto | gpu | cpu — يُطبَّق بعد إعادة التشغيل
  compatMode: false,             // وضع التوافق: تعطيل تسريع الرسومات (كرت شاشة ضعيف)

  // ===== الصوت =====
  micDeviceId: '',
  micGain: 100,                  // 0..200 %
  sysGain: 100,                  // 0..200 %
  noiseSuppression: true,
  showAudioMeters: true,
  audioBitrate: 192,             // 96..320 kbps
  audioSeparate: false,          // حفظ ملف صوتي منفصل بجانب الفيديو

  // ===== الشاشة =====
  showCursor: true,
  clickHighlight: true,
  clickColor: '#f5c241',
  clickSize: 1,                  // 0.5..2 مضاعف حجم أثر النقر
  clickDuration: 520,            // 200..1500 ملي ثانية مدة أثر النقر
  cursorHighlight: false,        // توهج خفيف حول المؤشر
  defaultMode: 'screen',         // screen | region | webcam | audio

  // ===== الإشعارات =====
  toastDuration: 4.2,            // 2..8 ثوانٍ مدة ظهور الإشعارات
  notifyStart: true,             // إشعار عند بدء التسجيل
  notifyPause: true,             // إشعار عند الإيقاف المؤقت / الاستئناف

  // ===== الأداء =====
  previewQuality: 'normal',      // low | normal | high جودة المعاينة
  previewFps: 60,                // 15 | 30 | 60 معدل تحديث المعاينة

  // ===== الاختصارات =====
  shortcutToggle: 'F9',
  shortcutPause: 'F10',
  shortcutSnapshot: 'F11',

  // ===== الحفظ =====
  fileNameMode: 'datetime',      // datetime | custom
  fileNameCustom: 'NEXORA',
  openFolderAfterSave: false,
  diskAlert: true,

  // ===== عام =====
  trayWhileRecording: false,
  floatCamOnRecord: true,        // إخفاء التطبيق في الخلفية + نافذة كاميرا عائمة أثناء التسجيل
  autoLaunch: false
};

let settings = { ...DEFAULT_SETTINGS };

/** ترجمة نص حسب لغة الإعدادات الحالية (عربي / English). */
const L = (ar, en) => (settings.language === 'en' ? en : ar);

let recordings = [];
const recSessions = new Map();   // tempId -> { stream, filePath, ext, mime, bytes, finished }
const allowedMedia = new Set();  // مسارات مسموح بقراءتها عبر nexora-media://
let tempCounter = 0;

// حالة إضافية (4.3)
let tray = null;
let camOverlayWindow = null;   // نافذة الكاميرا العائمة أثناء التسجيل
let camOverlayConfig = null;   // إعدادات الشكل/الإطار للنافذة العائمة
let camOverlayState = null;    // حالة التسجيل الحية (وقت/إيقاف مؤقت/ميكروفون...)
let mouseProc = null;
let mouseFallbackTimer = null;
let shortcutFailures = [];

// ---------------------------------------------------------------------------
// أدوات مساعدة
// ---------------------------------------------------------------------------

const delay = (ms) => new Promise((res) => setTimeout(res, ms));
const pad2 = (n) => String(n).padStart(2, '0');

function userDataFile(name) { return path.join(app.getPath('userData'), name); }
function tempDir() { return path.join(app.getPath('userData'), 'temp'); }
function thumbsDir() { return path.join(app.getPath('userData'), 'thumbs'); }
function settingsFile() { return userDataFile('settings.json'); }
function recordingsFile() { return userDataFile('recordings.json'); }

function fmtStamp(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}_${pad2(d.getHours())}-${pad2(d.getMinutes())}-${pad2(d.getSeconds())}`;
}

function loadJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

function saveJson(file, data) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('[nexora] saveJson:', err);
  }
}

function smokeDir() {
  if (!smokeOutputDir) {
    smokeOutputDir = process.env.NEXORA_SMOKE_DIR || path.join(os.tmpdir(), 'nexora-smoke');
    try { fs.mkdirSync(smokeOutputDir, { recursive: true }); } catch { /* ignore */ }
  }
  return smokeOutputDir;
}

async function uniquePath(target) {
  if (!fs.existsSync(target)) return target;
  const dir = path.dirname(target);
  const ext = path.extname(target);
  const base = path.basename(target, ext);
  for (let i = 2; i < 9999; i++) {
    const candidate = path.join(dir, `${base} (${i})${ext}`);
    if (!fs.existsSync(candidate)) return candidate;
  }
  return path.join(dir, `${base}_${Date.now()}${ext}`);
}

// ---------------------------------------------------------------------------
// الإعدادات
// ---------------------------------------------------------------------------

function sanitizeSettings(patch) {
  const out = {};
  if (!patch || typeof patch !== 'object') return out;
  if (patch.theme === 'light' || patch.theme === 'dark') out.theme = patch.theme;
  if (patch.language === 'ar' || patch.language === 'en') out.language = patch.language;
  if (typeof patch.themePreset === 'string') out.themePreset = patch.themePreset.slice(0, 40);
  if (typeof patch.saveDir === 'string') out.saveDir = patch.saveDir.trim();
  if (['720p', '1080p', '1440p', '4k'].includes(patch.resolution)) out.resolution = patch.resolution;
  if (patch.fps === 30 || patch.fps === 60) out.fps = patch.fps;
  for (const key of ['systemAudio', 'mic', 'webcamOverlay']) {
    if (typeof patch[key] === 'boolean') out[key] = patch[key];
  }
  if (['tl', 'tr', 'bl', 'br'].includes(patch.webcamPosition)) out.webcamPosition = patch.webcamPosition;
  if (patch.webcamShape === 'circle' || patch.webcamShape === 'rect') out.webcamShape = patch.webcamShape;
  if (typeof patch.webcamSize === 'number' && Number.isFinite(patch.webcamSize)) {
    out.webcamSize = Math.min(36, Math.max(12, Math.round(patch.webcamSize)));
  }
  if (typeof patch.sourceId === 'string') out.sourceId = patch.sourceId;
  if (patch.region && typeof patch.region === 'object') {
    const r = patch.region;
    const nums = ['x', 'y', 'w', 'h'].map((k) => Number(r[k]));
    if (nums.every((n) => Number.isFinite(n))) {
      let [x, y, w, h] = nums;
      w = Math.min(1, Math.max(0.05, w));
      h = Math.min(1, Math.max(0.05, h));
      x = Math.min(1 - w, Math.max(0, x));
      y = Math.min(1 - h, Math.max(0, y));
      out.region = { x, y, w, h };
    }
  }

  // ===== تحديث 4.3 =====
  const clampNum = (v, lo, hi, round) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return undefined;
    const c = Math.min(hi, Math.max(lo, n));
    return round ? Math.round(c) : c;
  };
  if ([0, 3, 5, 10].includes(patch.countdown)) out.countdown = patch.countdown;
  let n;
  if ((n = clampNum(patch.bitrate, 2, 50, true)) !== undefined) out.bitrate = n;
  if ((n = clampNum(patch.autoStop, 0, 1440, true)) !== undefined) out.autoStop = n;
  if (['auto', 'mp4', 'webm'].includes(patch.saveFormat)) out.saveFormat = patch.saveFormat;

  if (typeof patch.camShape === 'string' && patch.camShape) out.camShape = patch.camShape.slice(0, 24);
  if (typeof patch.camFrame === 'string' && patch.camFrame) out.camFrame = patch.camFrame.slice(0, 64);
  if ((n = clampNum(patch.camThickness, 1, 20, true)) !== undefined) out.camThickness = n;
  if ((n = clampNum(patch.camGlow, 0, 100, true)) !== undefined) out.camGlow = n;
  if (typeof patch.camMirror === 'boolean') out.camMirror = patch.camMirror;
  if ((n = clampNum(patch.camSize, 5, 60, true)) !== undefined) out.camSize = n;
  if ((n = clampNum(patch.camOpacity, 20, 100, true)) !== undefined) out.camOpacity = n;
  if (['tl', 'tr', 'bl', 'br', 'free'].includes(patch.camPosition)) out.camPosition = patch.camPosition;
  if ((n = clampNum(patch.camFreeX, 0, 1, false)) !== undefined) out.camFreeX = n;
  if ((n = clampNum(patch.camFreeY, 0, 1, false)) !== undefined) out.camFreeY = n;

  if (typeof patch.micDeviceId === 'string') out.micDeviceId = patch.micDeviceId.slice(0, 200);
  if ((n = clampNum(patch.micGain, 0, 200, true)) !== undefined) out.micGain = n;
  if ((n = clampNum(patch.sysGain, 0, 200, true)) !== undefined) out.sysGain = n;
  if (typeof patch.noiseSuppression === 'boolean') out.noiseSuppression = patch.noiseSuppression;
  if (typeof patch.showAudioMeters === 'boolean') out.showAudioMeters = patch.showAudioMeters;

  if (typeof patch.showCursor === 'boolean') out.showCursor = patch.showCursor;
  if (typeof patch.clickHighlight === 'boolean') out.clickHighlight = patch.clickHighlight;
  if (typeof patch.clickColor === 'string' && /^#[0-9a-f]{6}$/i.test(patch.clickColor)) out.clickColor = patch.clickColor.toLowerCase();
  if (['screen', 'region', 'webcam', 'audio'].includes(patch.defaultMode)) out.defaultMode = patch.defaultMode;
  if ((n = clampNum(patch.clickSize, 0.5, 2, false)) !== undefined) out.clickSize = Math.round(n * 100) / 100;
  if ((n = clampNum(patch.clickDuration, 200, 1500, true)) !== undefined) out.clickDuration = n;
  if (typeof patch.cursorHighlight === 'boolean') out.cursorHighlight = patch.cursorHighlight;
  if ((n = clampNum(patch.toastDuration, 2, 8, false)) !== undefined) out.toastDuration = Math.round(n * 10) / 10;
  if (typeof patch.notifyStart === 'boolean') out.notifyStart = patch.notifyStart;
  if (typeof patch.notifyPause === 'boolean') out.notifyPause = patch.notifyPause;
  if (['low', 'normal', 'high'].includes(patch.previewQuality)) out.previewQuality = patch.previewQuality;
  if ([15, 30, 60].includes(patch.previewFps)) out.previewFps = patch.previewFps;

  for (const key of ['shortcutToggle', 'shortcutPause', 'shortcutSnapshot']) {
    if (typeof patch[key] === 'string') out[key] = patch[key].trim().slice(0, 40);
  }

  if (['datetime', 'custom'].includes(patch.fileNameMode)) out.fileNameMode = patch.fileNameMode;
  if (typeof patch.fileNameCustom === 'string') {
    const clean = patch.fileNameCustom.replace(/[\\/:*?"<>|\r\n\t]/g, ' ').trim().slice(0, 40);
    out.fileNameCustom = clean || 'NEXORA';
  }
  if (typeof patch.openFolderAfterSave === 'boolean') out.openFolderAfterSave = patch.openFolderAfterSave;
  if (typeof patch.diskAlert === 'boolean') out.diskAlert = patch.diskAlert;
  if (typeof patch.trayWhileRecording === 'boolean') out.trayWhileRecording = patch.trayWhileRecording;
  if (typeof patch.floatCamOnRecord === 'boolean') out.floatCamOnRecord = patch.floatCamOnRecord;
  if (typeof patch.autoLaunch === 'boolean') out.autoLaunch = patch.autoLaunch;

  // إعدادات الأداء والترميز (جديدة)
  if (['auto', 'gpu', 'cpu'].includes(patch.encoderMode)) out.encoderMode = patch.encoderMode;
  if (typeof patch.compatMode === 'boolean') out.compatMode = patch.compatMode;
  if (typeof patch.camDeviceId === 'string') out.camDeviceId = patch.camDeviceId.slice(0, 128);
  if (['auto', '720p', '1080p'].includes(patch.camQuality)) out.camQuality = patch.camQuality;
  if (typeof patch.camFrameColor1 === 'string' && /#[0-9a-f]{6}/i.test(patch.camFrameColor1)) out.camFrameColor1 = patch.camFrameColor1.slice(0, 7).toLowerCase();
  if (typeof patch.camFrameColor2 === 'string' && /#[0-9a-f]{6}/i.test(patch.camFrameColor2)) out.camFrameColor2 = patch.camFrameColor2.slice(0, 7).toLowerCase();
  if (typeof patch.audioSeparate === 'boolean') out.audioSeparate = patch.audioSeparate;
  if ((n = clampNum(patch.audioBitrate, 96, 320, true)) !== undefined) out.audioBitrate = n;

  // توافق مع الإصدارات السابقة
  if (patch.camShape === undefined && typeof patch.webcamShape === 'string' && patch.webcamShape) {
    out.camShape = patch.webcamShape === 'rect' ? 'rectangle' : 'circle';
  }
  if (patch.camPosition === undefined && ['tl', 'tr', 'bl', 'br'].includes(patch.webcamPosition)) {
    out.camPosition = patch.webcamPosition;
  }
  if (patch.camSize === undefined && (n = clampNum(patch.webcamSize, 5, 60, true)) !== undefined) {
    out.camSize = n;
  }
  return out;
}

function defaultSaveDir() { return path.join(app.getPath('videos'), 'NEXORA'); }

function getSaveDir() {
  let dir = settings.saveDir || defaultSaveDir();
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch {
    dir = defaultSaveDir();
    try { fs.mkdirSync(dir, { recursive: true }); } catch { /* ignore */ }
  }
  return dir;
}

function settingsPayload() {
  return {
    ...settings,
    version: app.getVersion(),
    saveDirResolved: getSaveDir(),
    defaultDir: defaultSaveDir(),
    shortcutFailed: shortcutFailures.slice()
  };
}

// ---------------------------------------------------------------------------
// الاختصارات العامة (globalShortcut) + التتبع + الدرج + بدء التشغيل (4.3)
// ---------------------------------------------------------------------------

function registerShortcuts() {
  try { globalShortcut.unregisterAll(); } catch { /* ignore */ }
  shortcutFailures = [];
  const items = [
    [settings.shortcutToggle, 'toggle'],
    [settings.shortcutPause, 'pause'],
    [settings.shortcutSnapshot, 'snapshot']
  ];
  const seen = new Set();
  for (const [acc, action] of items) {
    if (!acc) continue;
    const key = String(acc).toLowerCase();
    if (seen.has(key)) { shortcutFailures.push(acc); continue; }
    seen.add(key);
    try {
      const ok = globalShortcut.register(acc, () => {
        if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('hotkey', action);
      });
      if (!ok) shortcutFailures.push(acc);
    } catch {
      shortcutFailures.push(acc);
    }
  }
  return shortcutFailures.slice();
}

function applyAutoLaunch() {
  try {
    app.setLoginItemSettings({
      openAtLogin: !!settings.autoLaunch,
      path: process.execPath,
      args: app.isPackaged ? [] : [path.resolve(__dirname)]
    });
  } catch { /* ignore */ }
}

function mouseHelperPath() {
  const base = app.isPackaged ? path.join(process.resourcesPath, 'bin') : path.join(__dirname, 'assets', 'bin');
  return path.join(base, 'nexora-mouse.exe');
}

function startMouseFallback() {
  if (mouseFallbackTimer) return;
  mouseFallbackTimer = setInterval(() => {
    try {
      const pt = screen.getCursorScreenPoint();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('mouse:tick', { x: pt.x, y: pt.y, l: 0, r: 0 });
      }
    } catch { /* ignore */ }
  }, 16);
}

function startMouseTracking() {
  if (mouseProc || mouseFallbackTimer) return;
  const exe = mouseHelperPath();
  if (fs.existsSync(exe)) {
    try {
      mouseProc = spawn(exe, [], { windowsHide: true });
      mouseProc.stdout.setEncoding('utf8');
      let buf = '';
      mouseProc.stdout.on('data', (chunk) => {
        buf += chunk;
        let idx;
        while ((idx = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, idx).trim();
          buf = buf.slice(idx + 1);
          const parts = line.split(/\s+/);
          if (parts.length >= 4) {
            const x = Number(parts[0]);
            const y = Number(parts[1]);
            const l = Number(parts[2]) ? 1 : 0;
            const r = Number(parts[3]) ? 1 : 0;
            if (Number.isFinite(x) && Number.isFinite(y) && mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send('mouse:tick', { x, y, l, r });
            }
          }
        }
      });
      mouseProc.on('error', () => { mouseProc = null; startMouseFallback(); });
      mouseProc.on('exit', () => { mouseProc = null; });
      return;
    } catch { mouseProc = null; }
  }
  startMouseFallback();
}

function stopMouseTracking() {
  if (mouseProc) { try { mouseProc.kill(); } catch { /* ignore */ } mouseProc = null; }
  if (mouseFallbackTimer) { clearInterval(mouseFallbackTimer); mouseFallbackTimer = null; }
}

function syncMouseTracking() {
  if (settings.showCursor || settings.clickHighlight) startMouseTracking();
  else stopMouseTracking();
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  if (!mainWindow.isVisible()) mainWindow.show();
  mainWindow.focus();
}

function createTray() {
  if (tray) return;
  try {
    let img = nativeImage.createFromPath(path.join(__dirname, 'assets', 'icon.png'));
    if (!img.isEmpty()) img = img.resize({ width: 16, height: 16 });
    tray = new Tray(img);
    tray.setToolTip(L('NEXORA — جاري التسجيل', 'NEXORA — Recording'));
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: L('عرض نافذة NEXORA', 'Show NEXORA window'), click: () => showMainWindow() },
      { label: L('إيقاف التسجيل', 'Stop Recording'), click: () => { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('hotkey', 'toggle'); } },
      { type: 'separator' },
      { label: L('خروج', 'Quit'), click: () => { destroyTray(); app.quit(); } }
    ]));
    tray.on('click', () => showMainWindow());
  } catch (err) {
    console.error('[nexora] tray:', err);
    tray = null;
  }
}

function destroyTray() {
  if (!tray) return;
  try { tray.destroy(); } catch { /* ignore */ }
  tray = null;
}

// ---------------------------------------------------------------------------
// نافذة الكاميرا العائمة أثناء التسجيل (شبيهة بـ EaseUS RecExperts)
// ---------------------------------------------------------------------------

function destroyCamOverlay() {
  if (camOverlayWindow && !camOverlayWindow.isDestroyed()) {
    try { camOverlayWindow.destroy(); } catch { /* ignore */ }
  }
  camOverlayWindow = null;
}

function sendCamOverlayConfig() {
  if (!camOverlayWindow || camOverlayWindow.isDestroyed()) return;
  try {
    camOverlayWindow.webContents.send('overlay:config', {
      config: camOverlayConfig || {},
      state: camOverlayState || null
    });
  } catch { /* ignore */ }
}

function createCamOverlayWindow() {
  if (camOverlayWindow && !camOverlayWindow.isDestroyed()) return camOverlayWindow;
  let wa;
  try { wa = screen.getPrimaryDisplay().workArea; } catch { wa = { x: 0, y: 0, width: 1280, height: 720 }; }
  const cfg = camOverlayConfig || {};
  let W = 300, H = 300, x, y;
  const margin = 24;
  if (cfg.position === 'free' && Number.isFinite(Number(cfg.freeX)) && Number.isFinite(Number(cfg.freeY))) {
    // فتح النافذة العائمة عند آخر موضع/حجم محفوظين (نفس مكان الفيس كام في الفيديو)
    W = Math.min(900, Math.max(150, Math.round(wa.width * (Math.min(60, Math.max(5, Number(cfg.size) || 18)) / 100))));
    H = Math.round(W * 0.85);
    x = Math.round(wa.x + Number(cfg.freeX) * wa.width - W / 2);
    y = Math.round(wa.y + Number(cfg.freeY) * wa.height - H / 2);
    x = Math.min(wa.x + wa.width - W + 40, Math.max(wa.x - W + 40, x));
    y = Math.min(wa.y + wa.height - H + 40, Math.max(wa.y - H + 40, y));
  } else {
    x = Math.round(wa.x + wa.width - W - margin);
    y = Math.round(wa.y + wa.height - H - margin);
  }
  camOverlayWindow = new BrowserWindow({
    x, y, width: W, height: H,
    minWidth: 130, minHeight: 130,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: true,
    movable: true,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    show: false,
    title: L('NEXORA — كاميرا عائمة', 'NEXORA — Floating Camera'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false
    }
  });
  try { camOverlayWindow.setAlwaysOnTop(true, 'screen-saver'); } catch { /* ignore */ }
  try { camOverlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true }); } catch { /* ignore */ }
  // استبعاد النافذة العائمة من التقاط الشاشة كي لا تظهر مكررة داخل التسجيل
  try { camOverlayWindow.setContentProtection(true); } catch { /* ignore */ }
  camOverlayWindow.loadFile(path.join(__dirname, 'src', 'camOverlay.html'));
  camOverlayWindow.once('ready-to-show', () => {
    if (!camOverlayWindow || camOverlayWindow.isDestroyed()) return;
    camOverlayWindow.show();
    sendCamOverlayConfig();
  });
  camOverlayWindow.webContents.on('will-navigate', (e) => e.preventDefault());
  camOverlayWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  // إرسال حدود النافذة العائمة إلى الواجهة لمزامنة مكان/حجم الفيس كام داخل الفيديو المسجَّل
  const sendOverlayBounds = () => {
    if (!camOverlayWindow || camOverlayWindow.isDestroyed()) return;
    if (!mainWindow || mainWindow.isDestroyed()) return;
    try {
      const b = camOverlayWindow.getBounds();
      let disp;
      try { disp = screen.getDisplayMatching(b); } catch { disp = null; }
      const d = (disp && disp.bounds) ? disp.bounds : { x: wa.x, y: wa.y, width: wa.width, height: wa.height };
      mainWindow.webContents.send('camOverlay:bounds', {
        x: b.x, y: b.y, w: b.width, h: b.height,
        dx: d.x, dy: d.y, dw: d.width, dh: d.height
      });
    } catch { /* ignore */ }
  };
  let boundsTimer = null;
  const scheduleBounds = () => {
    if (boundsTimer) clearTimeout(boundsTimer);
    boundsTimer = setTimeout(() => { boundsTimer = null; sendOverlayBounds(); }, 90);
  };
  camOverlayWindow.on('move', scheduleBounds);
  camOverlayWindow.on('moved', scheduleBounds);
  camOverlayWindow.on('resize', scheduleBounds);
  camOverlayWindow.on('resized', scheduleBounds);
  camOverlayWindow.webContents.on('did-finish-load', () => setTimeout(sendOverlayBounds, 400));
  camOverlayWindow.on('closed', () => { camOverlayWindow = null; });
  return camOverlayWindow;
}

function showCamOverlay(cfg) {
  if (SMOKE) return true;
  const payload = (cfg && cfg.config) ? cfg : { config: cfg || {} };
  camOverlayConfig = payload.config || {};
  if (cfg && cfg.state) camOverlayState = cfg.state;
  createCamOverlayWindow();
  sendCamOverlayConfig();
  return true;
}

// ---------------------------------------------------------------------------
// وسائط التسجيلات (nexora-media://)
// ---------------------------------------------------------------------------

function mediaUrl(p) { return `nexora-media://media/?path=${encodeURIComponent(p)}`; }

function rebuildAllowedMedia() {
  allowedMedia.clear();
  for (const e of recordings) {
    if (e.filePath) allowedMedia.add(path.resolve(e.filePath));
    if (e.thumb) allowedMedia.add(path.resolve(e.thumb));
  }
}

function publicEntry(e) {
  const exists = !!e.filePath && fs.existsSync(e.filePath);
  const hasThumb = !!e.thumb && fs.existsSync(e.thumb);
  return {
    id: e.id,
    name: e.name,
    filePath: e.filePath,
    size: e.size || 0,
    duration: e.duration || 0,
    createdAt: e.createdAt || new Date().toISOString(),
    format: e.format || '',
    width: e.width || 0,
    height: e.height || 0,
    fps: e.fps || 0,
    mode: e.mode || 'screen',
    exists,
    url: exists ? mediaUrl(e.filePath) : '',
    thumbUrl: hasThumb ? mediaUrl(e.thumb) : ''
  };
}

function persistRecordings() {
  saveJson(recordingsFile(), recordings);
  rebuildAllowedMedia();
}

const MIME_BY_EXT = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mkv': 'video/x-matroska',
  '.mov': 'video/quicktime',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/ogg',
  '.wav': 'audio/wav',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg'
};

/** تقديم الملفات المسموح بها فقط مع دعم Range لتمكين التنقل داخل الفيديو. */
async function handleMediaRequest(request) {
  try {
    const u = new URL(request.url);
    const p = u.searchParams.get('path');
    if (!p || !allowedMedia.has(path.resolve(p))) {
      return new Response('Forbidden', { status: 403 });
    }
    let stat;
    try { stat = await fsp.stat(p); } catch { return new Response('Not Found', { status: 404 }); }
    if (!stat.isFile()) return new Response('Not Found', { status: 404 });

    const type = MIME_BY_EXT[path.extname(p).toLowerCase()] || 'application/octet-stream';
    const size = stat.size;
    const range = request.headers.get('Range') || request.headers.get('range');

    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      if (m && (m[1] !== '' || m[2] !== '')) {
        let start = m[1] === '' ? null : parseInt(m[1], 10);
        let end = m[2] === '' ? null : parseInt(m[2], 10);
        if (start === null) {
          start = Math.max(0, size - end);
          end = size - 1;
        } else if (end === null || end >= size) {
          end = size - 1;
        }
        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= size) {
          return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
        }
        const len = end - start + 1;
        const stream = fs.createReadStream(p, { start, end });
        return new Response(Readable.toWeb(stream), {
          status: 206,
          headers: {
            'Content-Type': type,
            'Accept-Ranges': 'bytes',
            'Content-Range': `bytes ${start}-${end}/${size}`,
            'Content-Length': String(len),
            'Cache-Control': 'no-store'
          }
        });
      }
    }

    const stream = fs.createReadStream(p);
    return new Response(Readable.toWeb(stream), {
      status: 200,
      headers: {
        'Content-Type': type,
        'Accept-Ranges': 'bytes',
        'Content-Length': String(size),
        'Cache-Control': 'no-store'
      }
    });
  } catch (err) {
    return new Response('Error: ' + (err && err.message ? err.message : err), { status: 500 });
  }
}

// ---------------------------------------------------------------------------
// جلسات التسجيل المؤقتة (كتابة تدريجية على القرص أثناء التسجيل)
// ---------------------------------------------------------------------------

function writeChunk(stream, buf) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const done = (err) => {
      if (settled) return;
      settled = true;
      stream.off('error', onError);
      if (err) reject(err); else resolve();
    };
    const onError = (err) => done(err);
    stream.once('error', onError);
    try {
      stream.write(buf, (err) => done(err || null));
    } catch (err) {
      done(err);
    }
  });
}

function endStream(stream) {
  return new Promise((resolve) => {
    if (!stream || stream.writableEnded || stream.destroyed) { resolve(); return; }
    try {
      stream.once('error', () => resolve());
      stream.end(() => resolve());
    } catch { resolve(); }
  });
}

async function destroySession(tempId) {
  const s = recSessions.get(tempId);
  if (!s) return;
  recSessions.delete(tempId);
  try { if (s.stream && !s.stream.destroyed) s.stream.destroy(); } catch { /* ignore */ }
  try { await fsp.unlink(s.filePath); } catch { /* ignore */ }
}

async function cleanupAllSessions() {
  for (const [id, s] of [...recSessions.entries()]) {
    try { if (s.stream && !s.stream.writableEnded) s.stream.end(); } catch { /* ignore */ }
    try { if (s.stream) s.stream.destroy(); } catch { /* ignore */ }
    try { await fsp.unlink(s.filePath); } catch { /* ignore */ }
    recSessions.delete(id);
  }
}

/** يحدد مسار الحفظ النهائي: نافذة حفظ للمستخدم، أو مجلد افتراضي عند الإلغاء. */
async function askSaveTarget(win, dir, defaultName, ext) {
  if (SMOKE) {
    return { target: await uniquePath(path.join(smokeDir(), defaultName)), discard: false };
  }
  const saveRes = await dialog.showSaveDialog(win, {
    title: L('حفظ التسجيل', 'Save Recording'),
    buttonLabel: L('حفظ', 'Save'),
    defaultPath: path.join(dir, defaultName),
    filters: [
      { name: L(`ملف ${ext.toUpperCase()}`, `${ext.toUpperCase()} file`), extensions: [ext] },
      { name: L('كل الملفات', 'All files'), extensions: ['*'] }
    ]
  });
  let target = saveRes.filePath;
  if (saveRes.canceled || !target) {
    const box = await dialog.showMessageBox(win, {
      type: 'question',
      buttons: [L('حفظ في المجلد الافتراضي', 'Save to the default folder'), L('تجاهل التسجيل', 'Discard recording')],
      defaultId: 0,
      cancelId: 1,
      noLink: true,
      title: L('NEXORA — حفظ التسجيل', 'NEXORA — Save Recording'),
      message: L('لم يتم اختيار مكان الحفظ', 'No save location selected'),
      detail: L(`سيُحفظ التسجيل تلقائياً باسم:\n${defaultName}\nداخل: ${dir}`, `The recording will be saved automatically as:\n${defaultName}\nin: ${dir}`)
    });
    if (box.response !== 0) return { target: '', discard: true };
    target = await uniquePath(path.join(dir, defaultName));
  } else if (!path.extname(target)) {
    target += `.${ext}`;
  }
  return { target, discard: false };
}

// ---------------------------------------------------------------------------
// الجلسة (الأذونات + التقاط الشاشة الحديث)
// ---------------------------------------------------------------------------

function allowedPermissions() {
  return [
    'media', 'display-capture', 'audioCapture', 'videoCapture',
    'clipboard-read', 'clipboard-sanitized-write', 'fullscreen', 'notifications'
  ];
}

function setupSession() {
  const ses = session.defaultSession;

  ses.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(allowedPermissions().includes(permission));
  });

  ses.setPermissionCheckHandler((_wc, permission) => {
    return allowedPermissions().includes(permission);
  });

  // يُستدعى عند navigator.mediaDevices.getDisplayMedia() من الواجهة
  ses.setDisplayMediaRequestHandler(async (request, callback) => {
    const wanted = pendingCapture;
    pendingCapture = null;
    try {
      if (!wanted) { callback({}); return; }
      const sources = await desktopCapturer.getSources({
        types: ['screen', 'window'],
        thumbnailSize: { width: 1, height: 1 },
        fetchWindowIcons: false
      });
      let src = null;
      if (wanted.sourceId) src = sources.find((s) => s.id === wanted.sourceId) || null;
      if (!src) src = sources.find((s) => s.id.startsWith('screen:')) || sources[0] || null;
      if (!src) { callback({}); return; }
      const response = { video: src };
      if (wanted.systemAudio && request.audioRequested) response.audio = 'loopback';
      callback(response);
    } catch (err) {
      console.error('[nexora] display-media handler:', err);
      callback({});
    }
  });
}

// ---------------------------------------------------------------------------
// النافذة الرئيسية
// ---------------------------------------------------------------------------

function sendWindowState() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('win:state', mainWindow.isMaximized());
  }
}

function createWindow() {
  const workArea = screen.getPrimaryDisplay().workAreaSize;
  const width = Math.min(1200, Math.max(1000, workArea.width - 40));
  const height = Math.min(920, Math.max(700, workArea.height - 40));

  mainWindow = new BrowserWindow({
    width,
    height,
    minWidth: 1000,
    minHeight: 700,
    show: false,
    frame: false,
    center: true,
    title: APP_TITLE,
    backgroundColor: settings.theme === 'dark' ? '#0f141d' : '#eef1f6',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.show();
  });

  mainWindow.on('maximize', sendWindowState);
  mainWindow.on('unmaximize', sendWindowState);
  mainWindow.on('restore', sendWindowState);

  mainWindow.on('closed', () => {
    mainWindow = null;
    destroyCamOverlay();
    cleanupAllSessions();
    if (powerBlockerId !== null) {
      try { powerSaveBlocker.stop(powerBlockerId); } catch { /* ignore */ }
      powerBlockerId = null;
    }
  });

  // منع أي تنقّل أو نوافذ خارجية غير متوقعة
  mainWindow.webContents.on('will-navigate', (e) => e.preventDefault());
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  if (SMOKE) {
    mainWindow.webContents.on('render-process-gone', (_e, details) => {
      console.error('[smoke] renderer gone:', JSON.stringify(details));
    });
    mainWindow.webContents.on('console-message', (...args) => {
      try {
        const details = args.find((a) => a && typeof a === 'object' && 'message' in a);
        const text = details ? details.message : args.filter((a) => typeof a === 'string').join(' | ');
        console.log('[smoke][renderer]', text);
      } catch { /* ignore */ }
    });
  }
}

// ---------------------------------------------------------------------------
// IPC
// ---------------------------------------------------------------------------

function registerIpc() {
  // ---- مصادر الالتقاط ----
  ipcMain.handle('sources:list', async () => {
    try {
      const sources = await desktopCapturer.getSources({
        types: ['screen', 'window'],
        thumbnailSize: { width: 400, height: 225 },
        fetchWindowIcons: true
      });
      const primary = screen.getPrimaryDisplay();
      const allDisplays = screen.getAllDisplays();
      const displays = allDisplays.map((d, index) => {
        const nameAr = d.id === primary.id ? 'الشاشة الرئيسية' : `الشاشة ${index + 1}`;
        const nameEn = d.id === primary.id ? 'Primary display' : `Display ${index + 1}`;
        const dims = ` \u2066(${d.size.width}×${d.size.height})\u2069`;
        return {
          id: String(d.id),
          label: (settings.language === 'en' ? nameEn : nameAr) + dims,
          labelAr: nameAr + dims,
          labelEn: nameEn + dims,
          width: d.size.width,
          height: d.size.height,
          primary: d.id === primary.id,
          bounds: { x: d.bounds.x, y: d.bounds.y, width: d.bounds.width, height: d.bounds.height },
          scaleFactor: d.scaleFactor || 1
        };
      });
      return {
        primaryDisplayId: String(primary.id),
        displays,
        sources: sources
          .filter((s) => s && s.id)
          .map((s) => {
            let thumbnail = '';
            try {
              if (!s.thumbnail.isEmpty()) {
                thumbnail = `data:image/jpeg;base64,${s.thumbnail.toJPEG(78).toString('base64')}`;
              }
            } catch { thumbnail = ''; }
            let appIcon = '';
            try {
              if (s.appIcon && !s.appIcon.isEmpty()) {
                appIcon = `data:image/png;base64,${s.appIcon.toPNG().toString('base64')}`;
              }
            } catch { appIcon = ''; }
            return {
              id: s.id,
              name: s.name || L('بدون عنوان', 'Untitled'),
              type: s.id.startsWith('screen:') ? 'screen' : 'window',
              displayId: s.display_id || '',
              thumbnail,
              appIcon
            };
          })
      };
    } catch (err) {
      console.error('[nexora] sources:list:', err);
      return { primaryDisplayId: '', displays: [], sources: [], error: String(err && err.message ? err.message : err) };
    }
  });

  ipcMain.handle('capture:prepare', (_e, payload) => {
    pendingCapture = {
      sourceId: payload && payload.sourceId ? String(payload.sourceId) : '',
      systemAudio: !!(payload && payload.systemAudio)
    };
    return true;
  });

  // ---- الإعدادات ----
  ipcMain.handle('settings:get', () => settingsPayload());

  ipcMain.handle('settings:set', (_e, patch) => {
    const clean = sanitizeSettings(patch);
    const prevLanguage = settings.language;
    settings = { ...settings, ...clean };
    saveJson(settingsFile(), settings);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setBackgroundColor(settings.theme === 'dark' ? '#0f141d' : '#eef1f6');
    }
    // تحديث قائمة الدرج فوراً عند تغيير اللغة
    if (clean.language && clean.language !== prevLanguage && tray) {
      destroyTray();
      createTray();
    }
    registerShortcuts();
    applyAutoLaunch();
    syncMouseTracking();
    if (SMOKE) console.log('[smoke] settings:set keys', Object.keys(clean).join(','));
    return settingsPayload();
  });

  ipcMain.handle('tray:set', (_e, on) => {
    if (on && settings.trayWhileRecording) {
      createTray();
      if (mainWindow && !mainWindow.isDestroyed() && !SMOKE) {
        try { mainWindow.hide(); } catch { /* ignore */ }
      }
    } else {
      destroyTray();
      if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible() && !SMOKE) showMainWindow();
    }
    return true;
  });

  ipcMain.handle('dialog:chooseDir', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
    const res = await dialog.showOpenDialog(win, {
      title: L('اختر مجلد حفظ التسجيلات', 'Choose the recordings save folder'),
      properties: ['openDirectory', 'createDirectory'],
      defaultPath: getSaveDir()
    });
    if (res.canceled || !res.filePaths || !res.filePaths.length) {
      return { canceled: true, info: settingsPayload() };
    }
    settings.saveDir = res.filePaths[0];
    saveJson(settingsFile(), settings);
    return { canceled: false, info: settingsPayload() };
  });

  ipcMain.handle('disk:info', async () => {
    const dir = getSaveDir();
    try {
      const st = await fsp.statfs(dir);
      const total = Number(st.blocks) * Number(st.bsize);
      const free = Number(st.bavail) * Number(st.bsize);
      if (Number.isFinite(total) && Number.isFinite(free) && total > 0) return { total, free, dir };
    } catch { /* ignore */ }
    try {
      const st = await fsp.statfs(path.parse(dir).root);
      const total = Number(st.blocks) * Number(st.bsize);
      const free = Number(st.bavail) * Number(st.bsize);
      if (Number.isFinite(total) && Number.isFinite(free) && total > 0) return { total, free, dir };
    } catch { /* ignore */ }
    return { total: 0, free: 0, dir };
  });

  // ---- التسجيل المؤقت ----
  ipcMain.handle('rec:begin', async (_e, meta) => {
    await fsp.mkdir(tempDir(), { recursive: true });
    const ext = meta && typeof meta.ext === 'string' && /^[a-z0-9]{2,5}$/i.test(meta.ext) ? meta.ext.toLowerCase() : 'webm';
    const tempId = `rec_${Date.now()}_${++tempCounter}`;
    const filePath = path.join(tempDir(), `${tempId}.${ext}`);
    const stream = fs.createWriteStream(filePath);
    await new Promise((resolve, reject) => {
      stream.once('open', resolve);
      stream.once('error', reject);
    });
    recSessions.set(tempId, {
      stream,
      filePath,
      ext,
      mime: meta && typeof meta.mime === 'string' ? meta.mime : '',
      bytes: 0,
      finished: false
    });
    if (SMOKE) console.log('[smoke] rec:begin', tempId, ext, meta && meta.mime);
    return tempId;
  });

  ipcMain.handle('rec:chunk', async (_e, tempId, chunk) => {
    const s = recSessions.get(tempId);
    if (!s) throw new Error(L('جلسة التسجيل غير موجودة', 'Recording session not found'));
    if (s.finished) throw new Error(L('انتهت جلسة التسجيل', 'Recording session has ended'));
    let buf;
    if (typeof chunk === 'string') buf = Buffer.from(chunk, 'base64');
    else if (Buffer.isBuffer(chunk)) buf = chunk;
    else if (chunk instanceof ArrayBuffer) buf = Buffer.from(chunk);
    else if (ArrayBuffer.isView(chunk)) buf = Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength);
    else if (chunk && typeof chunk === 'object' && chunk.type === 'Buffer' && Array.isArray(chunk.data)) buf = Buffer.from(chunk.data);
    else throw new Error(L('بيانات غير صالحة', 'Invalid data'));
    s.bytes += buf.length;
    await writeChunk(s.stream, buf);
    if (SMOKE) console.log('[smoke] rec:chunk', tempId, buf.length, 'total', s.bytes);
    return s.bytes;
  });

  ipcMain.handle('rec:finish', async (_e, tempId) => {
    const s = recSessions.get(tempId);
    if (!s) throw new Error(L('جلسة التسجيل غير موجودة', 'Recording session not found'));
    s.finished = true;
    await endStream(s.stream);
    if (SMOKE) console.log('[smoke] rec:finish', tempId, 'bytes', s.bytes);
    return { tempId, bytes: s.bytes, ext: s.ext, mime: s.mime };
  });

  ipcMain.handle('rec:discard', async (_e, tempId) => {
    if (SMOKE) console.log('[smoke] rec:discard', tempId);
    await destroySession(tempId);
    return true;
  });

  ipcMain.handle('rec:save', async (event, payload) => {
    const tempId = payload && payload.tempId;
    const s = recSessions.get(tempId);
    if (!s) throw new Error(L('ملف التسجيل المؤقت غير موجود', 'Temporary recording file not found'));
    const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
    const dir = getSaveDir();
    const ext = s.ext || 'webm';
    let defaultName;
    if (settings.fileNameMode === 'custom') {
      const base = (settings.fileNameCustom || 'NEXORA').replace(/[\\/:*?"<>|\r\n\t]/g, ' ').trim() || 'NEXORA';
      let seq = 1;
      while (seq < 100000 && fs.existsSync(path.join(dir, `${base}_${seq}.${ext}`))) seq++;
      defaultName = `${base}_${seq}.${ext}`;
    } else {
      defaultName = `NEXORA_${fmtStamp(new Date())}.${ext}`;
    }

    const choice = await askSaveTarget(win, dir, defaultName, ext);
    if (choice.discard || !choice.target) {
      await destroySession(tempId);
      return { saved: false };
    }
    const target = choice.target;

    await fsp.mkdir(path.dirname(target), { recursive: true });
    try {
      await fsp.copyFile(s.filePath, target);
      try { await fsp.unlink(s.filePath); } catch { /* ignore */ }
      recSessions.delete(tempId);
    } catch (err) {
      // محاولة إعادة تسمية كخطة بديلة (عند فشل النسخ على نفس القرص)
      try {
        await fsp.rename(s.filePath, target);
        recSessions.delete(tempId);
      } catch {
        throw err;
      }
    }
    try { if (s.stream && !s.stream.destroyed) s.stream.destroy(); } catch { /* ignore */ }

    const id = `r_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    let thumbPath = '';
    if (payload.thumbDataUrl && typeof payload.thumbDataUrl === 'string' && payload.thumbDataUrl.startsWith('data:image/')) {
      try {
        await fsp.mkdir(thumbsDir(), { recursive: true });
        const b64 = payload.thumbDataUrl.slice(payload.thumbDataUrl.indexOf(',') + 1);
        thumbPath = path.join(thumbsDir(), `${id}.jpg`);
        await fsp.writeFile(thumbPath, Buffer.from(b64, 'base64'));
      } catch { thumbPath = ''; }
    }

    let size = 0;
    try { size = (await fsp.stat(target)).size; } catch { size = s.bytes || 0; }

    const entry = {
      id,
      name: path.basename(target),
      filePath: target,
      size,
      duration: Math.max(0, Math.round(Number(payload.duration) || 0)),
      createdAt: new Date().toISOString(),
      format: ext.toUpperCase(),
      width: Math.round(Number(payload.width) || 0),
      height: Math.round(Number(payload.height) || 0),
      fps: Math.round(Number(payload.fps) || 0),
      mode: typeof payload.mode === 'string' ? payload.mode : 'screen',
      thumb: thumbPath
    };
    recordings.unshift(entry);
    persistRecordings();
    if (SMOKE) console.log('[smoke] rec:save OK', target, entry.size);
    return { saved: true, entry: publicEntry(entry) };
  });

  // حفظ ملف صوتي منفصل (Companion Audio) بجانب الفيديو بنفس الاسم + _audio
  ipcMain.handle('rec:saveCompanion', async (_e, payload) => {
    const tempId = payload && payload.tempId;
    const videoPath = payload && typeof payload.videoPath === 'string' ? payload.videoPath : '';
    const s = tempId ? recSessions.get(tempId) : null;
    if (!s || !videoPath) return { saved: false };
    try {
      const dir = path.dirname(videoPath);
      const base = path.basename(videoPath).replace(/\.[^.]+$/, '');
      const ext = s.ext || 'webm';
      let target = path.join(dir, `${base}_audio.${ext}`);
      let seq = 1;
      while (fs.existsSync(target)) target = path.join(dir, `${base}_audio_${seq++}.${ext}`);
      await fsp.mkdir(dir, { recursive: true });
      try {
        await fsp.copyFile(s.filePath, target);
        try { await fsp.unlink(s.filePath); } catch { /* ignore */ }
        recSessions.delete(tempId);
      } catch (err) {
        try { await fsp.rename(s.filePath, target); recSessions.delete(tempId); } catch { throw err; }
      }
      try { if (s.stream && !s.stream.destroyed) s.stream.destroy(); } catch { /* ignore */ }
      if (SMOKE) console.log('[smoke] rec:saveCompanion OK', target);
      return { saved: true, path: target, name: path.basename(target) };
    } catch (err) {
      return { saved: false, error: err && err.message ? err.message : String(err) };
    }
  });

  // ---- قائمة التسجيلات ----
  ipcMain.handle('recordings:list', () => {
    rebuildAllowedMedia();
    return recordings.map(publicEntry);
  });

  ipcMain.handle('recordings:delete', async (_e, id) => {
    const idx = recordings.findIndex((r) => r.id === id);
    if (idx < 0) throw new Error(L('التسجيل غير موجود', 'Recording not found'));
    const entry = recordings[idx];
    if (entry.filePath) {
      try {
        await fsp.unlink(entry.filePath);
      } catch (err) {
        if (err && err.code !== 'ENOENT') throw new Error(L('تعذر حذف الملف — قد يكون قيد التشغيل', 'Could not delete the file — it may be in use'));
      }
    }
    if (entry.thumb) {
      try { await fsp.unlink(entry.thumb); } catch { /* ignore */ }
    }
    recordings.splice(idx, 1);
    persistRecordings();
    return recordings.map(publicEntry);
  });

  ipcMain.handle('recordings:reveal', (_e, id) => {
    const entry = recordings.find((r) => r.id === id);
    if (entry && entry.filePath && fs.existsSync(entry.filePath)) {
      shell.showItemInFolder(entry.filePath);
      return true;
    }
    return false;
  });

  ipcMain.handle('recordings:open', async (_e, id) => {
    const entry = recordings.find((r) => r.id === id);
    if (!entry || !entry.filePath || !fs.existsSync(entry.filePath)) return { ok: false, error: L('الملف غير موجود', 'File not found') };
    const err = await shell.openPath(entry.filePath);
    return { ok: !err, error: err || '' };
  });

  // ---- اللقطات ----
  ipcMain.handle('snapshot:save', async (_e, payload) => {
    const dataUrl = payload && payload.dataUrl;
    const prefix = 'data:image/png;base64,';
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith(prefix)) throw new Error(L('صورة غير صالحة', 'Invalid image'));
    const buf = Buffer.from(dataUrl.slice(prefix.length), 'base64');
    const dir = SMOKE ? smokeDir() : path.join(app.getPath('pictures'), 'NEXORA');
    await fsp.mkdir(dir, { recursive: true });
    const filePath = await uniquePath(path.join(dir, `NEXORA_Shot_${fmtStamp(new Date())}.png`));
    await fsp.writeFile(filePath, buf);
    return { path: filePath, name: path.basename(filePath) };
  });

  // ---- شل / نظام ----
  ipcMain.handle('shell:openDir', async () => {
    const dir = getSaveDir();
    const err = await shell.openPath(dir);
    return { ok: !err, error: err || '', dir };
  });

  ipcMain.handle('shell:revealPath', (_e, p) => {
    if (typeof p === 'string' && p && fs.existsSync(p)) {
      shell.showItemInFolder(p);
      return true;
    }
    return false;
  });

  ipcMain.handle('power:block', (_e, on) => {
    try {
      if (on) {
        if (powerBlockerId === null || !powerSaveBlocker.isStarted(powerBlockerId)) {
          powerBlockerId = powerSaveBlocker.start('prevent-display-sleep');
        }
      } else if (powerBlockerId !== null) {
        if (powerSaveBlocker.isStarted(powerBlockerId)) powerSaveBlocker.stop(powerBlockerId);
        powerBlockerId = null;
      }
    } catch { /* ignore */ }
    return true;
  });

  // ---- نافذة الكاميرا العائمة ----
  ipcMain.handle('overlay:show', (_e, cfg) => showCamOverlay(cfg));
  ipcMain.handle('overlay:hide', () => {
    destroyCamOverlay();
    camOverlayConfig = null;
    camOverlayState = null;
    return true;
  });
  ipcMain.handle('overlay:getConfig', () => ({ config: camOverlayConfig || {}, state: camOverlayState || null }));
  ipcMain.on('overlay:state', (_e, st) => {
    camOverlayState = st || null;
    if (camOverlayWindow && !camOverlayWindow.isDestroyed()) {
      try { camOverlayWindow.webContents.send('overlay:state', st); } catch { /* ignore */ }
    }
  });
  ipcMain.on('overlay:action', (_e, action) => {
    const a = String(action || '');
    if (a === 'showMain') { showMainWindow(); return; }
    if (mainWindow && !mainWindow.isDestroyed()) {
      try { mainWindow.webContents.send('camOverlay:action', a); } catch { /* ignore */ }
    }
  });
  ipcMain.on('overlay:setSize', (_e, payload) => {
    if (!camOverlayWindow || camOverlayWindow.isDestroyed()) return;
    const p = payload || {};
    const w = Math.round(Math.min(1100, Math.max(130, Number(p.w) || 300)));
    const h = Math.round(Math.min(1100, Math.max(130, Number(p.h) || 300)));
    try {
      const b = camOverlayWindow.getBounds();
      let x = b.x, y = b.y;
      if (p.anchor === 'br') { x = b.x + b.width - w; y = b.y + b.height - h; }
      else if (p.anchor === 'center') { x = Math.round(b.x + b.width / 2 - w / 2); y = Math.round(b.y + b.height / 2 - h / 2); }
      camOverlayWindow.setBounds({ x, y, width: w, height: h });
    } catch { /* ignore */ }
  });

  // ---- التحكم بالنافذة ----
  ipcMain.on('win:minimize', () => { if (mainWindow) mainWindow.minimize(); });
  ipcMain.on('win:close', () => { if (mainWindow) mainWindow.close(); });
  ipcMain.on('win:showMain', () => showMainWindow());
  ipcMain.on('win:hideToBackground', () => {
    if (SMOKE) return;
    if (!mainWindow || mainWindow.isDestroyed()) return;
    try { mainWindow.hide(); } catch { /* ignore */ }
    createTray();
  });
  ipcMain.handle('win:toggleMaximize', () => {
    if (!mainWindow) return false;
    if (mainWindow.isMaximized()) mainWindow.unmaximize(); else mainWindow.maximize();
    sendWindowState();
    return mainWindow.isMaximized();
  });
  ipcMain.handle('win:isMaximized', () => !!(mainWindow && mainWindow.isMaximized()));
}

// ---------------------------------------------------------------------------
// وضع الاختبار الآلي (NEXORA_SMOKE=1) — للتحقق من الواجهة والمصادر والتسجيل
// ---------------------------------------------------------------------------

async function runSmoke() {
  const dir = smokeDir();
  const wc = mainWindow.webContents;
  const log = (...args) => console.log('[smoke]', ...args);
  const snap = async (name) => {
    try {
      const img = await wc.capturePage();
      await fsp.writeFile(path.join(dir, name), img.toPNG());
      log('saved', name);
    } catch (err) { log('capture failed', name, err && err.message); }
  };
  const js = (code) => wc.executeJavaScript(code).catch(() => null);

  try {
    await delay(5500);
    await snap('01-idle.png');

    const idleInfo = await js(`JSON.stringify({
      sources: (window.__nexoraDebug && window.__nexoraDebug.sourcesCount) || 0,
      sourceName: (document.getElementById('sourceName') || {}).textContent || '',
      errors: (window.__nexoraErrors || []).slice(-8)
    })`);
    log('idle:', idleInfo);

    // ---- قسم الإعدادات (4.3) ----
    await js(`document.getElementById('btnSettings').click(); true;`);
    await delay(1200);
    await snap('02-settings-recording.png');
    const setInfo1 = await js(`JSON.stringify({
      tabs: document.querySelectorAll('#setTabs .set-tab').length,
      open: !!(document.getElementById('settingsModal') || {}).classList && document.getElementById('settingsModal').classList.contains('open')
    })`);
    log('settings modal:', setInfo1);

    // تبويب الكاميرا (الأشكال + الإطارات)
    await js(`document.querySelector('#setTabs [data-tab="camera"]').click(); true;`);
    await delay(1000);
    await snap('03-settings-camera.png');
    const camInfo = await js(`JSON.stringify({
      shapes: document.querySelectorAll('.shape-item').length,
      frames: document.querySelectorAll('.frame-item').length,
      frameCountText: (document.getElementById('frameCount') || {}).textContent || '',
      fx: {
        shapes: typeof SHAPES !== 'undefined' ? SHAPES.length : -1,
        frames: typeof FRAMES !== 'undefined' ? FRAMES.length : -1,
        drawers: typeof NX_FRAME_DRAWERS !== 'undefined' ? Object.keys(NX_FRAME_DRAWERS).length : -1,
        missing: typeof FRAMES !== 'undefined' ? FRAMES.filter((f) => !NX_FRAME_DRAWERS[f.id]).map((f) => f.id) : []
      }
    })`);
    log('camera tab:', camInfo);

    // بحث الإطارات
    const searchInfo = await js(`(function(){
      var inp = document.getElementById('frameSearch');
      inp.value = 'polaroid';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      return 'search-set';
    })()`);
    await delay(400);
    const afterSearch = await js(`JSON.stringify({
      visible: document.querySelectorAll('.frame-item').length,
      first: (document.querySelector('.frame-item') || {}).dataset ? document.querySelector('.frame-item').dataset.frame : ''
    })`);
    log('frame search polaroid:', afterSearch);
    await js(`(function(){ var inp = document.getElementById('frameSearch'); inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    await delay(300);

    // اختيار شكل القلب + إطار نيون سماوي
    await js(`(function(){
      var sh = document.querySelector('.shape-item[data-shape="heart"]'); if (sh) sh.click();
      var fr = document.querySelector('.frame-item[data-frame="neon-cyan"]'); if (fr) fr.click();
      return true;
    })()`);
    await delay(700);
    await snap('04-settings-camera-select.png');

    // حفظ الإعدادات
    await js(`document.getElementById('btnSettingsSave').click(); true;`);
    await delay(1100);
    await snap('05-after-settings.png');
    const savedInfo = await js(`JSON.stringify({
      open: document.getElementById('settingsModal').classList.contains('open'),
      camShape: state.settings.camShape,
      camFrame: state.settings.camFrame
    })`);
    log('settings saved:', savedInfo);

    // فتح قائمة المصادر
    await js(`document.getElementById('sourceBtn').click(); true;`);
    await delay(1400);
    await snap('06-sources.png');
    const srcInfo = await js(`JSON.stringify({
      cards: document.querySelectorAll('.source-card').length,
      screens: document.querySelectorAll('.source-card[data-type="screen"]').length,
      windows: document.querySelectorAll('.source-card[data-type="window"]').length
    })`);
    log('source popover:', srcInfo);
    await js(`document.getElementById('sourceBtn').click(); true;`);
    await delay(400);

    // بدء التسجيل
    await js(`document.getElementById('recBtn').click(); true;`);
    await delay(5000);
    await snap('07-recording.png');

    // لقطة شاشة أثناء الجلسة
    await js(`document.getElementById('btnSnap').click(); true;`);
    await delay(900);

    // إيقاف مؤقت ثم استئناف
    await js(`document.getElementById('btnFloatPause').click(); true;`);
    await delay(1300);
    await snap('08-paused.png');
    await js(`document.getElementById('btnFloatPause').click(); true;`);
    await delay(1500);

    // إنهاء التسجيل (في وضع smoke يُحفظ تلقائياً بدون نافذة حوار)
    await js(`document.getElementById('recBtn').click(); true;`);
    await delay(5000);
    await snap('09-saved.png');

    const result = await js(`JSON.stringify({
      recItems: document.querySelectorAll('.rec-item').length,
      recName: (document.querySelector('.rec-name') || {}).textContent || '',
      recMeta: (document.querySelector('.rec-meta') || {}).textContent || '',
      camShape: state.settings.camShape,
      camFrame: state.settings.camFrame,
      errors: (window.__nexoraErrors || []).slice(-8),
      debug: window.__nexoraDebug || {}
    })`);
    log('result:', result);

    // ---- فحوصات إضافية (4.3): العدّاد التنازلي + الدرج + الاختصارات ----
    await js(`(function(){ state.settings.countdown = 3; document.getElementById('recBtn').click(); return true; })()`);
    await delay(1400);
    const cdInfo = await js(`JSON.stringify({
      overlay: !document.getElementById('countdownOverlay').hidden,
      num: document.getElementById('countdownNum').textContent,
      counting: state.counting
    })`);
    log('countdown:', cdInfo);
    await js(`document.getElementById('countdownOverlay').click(); true;`);
    await delay(400);
    const cdAfter = await js(`JSON.stringify({
      overlayHidden: document.getElementById('countdownOverlay').hidden,
      counting: state.counting,
      recording: state.recording
    })`);
    log('countdown cancel:', cdAfter);
    await js(`(function(){ state.settings.countdown = 0; return true; })()`);
    log('shortcutFailures:', JSON.stringify(shortcutFailures));
    try {
      const prevTray = settings.trayWhileRecording;
      settings.trayWhileRecording = true;
      createTray();
      const trayOk = !!tray;
      await delay(250);
      destroyTray();
      settings.trayWhileRecording = prevTray;
      log('tray created:', trayOk);
    } catch (err) {
      log('tray error:', err && err.message);
    }

    // ---- فحص اللغة الإنجليزية (English UI) + لقطات ----
    await js(`document.getElementById('btnSettings').click(); true;`);
    await delay(700);
    await js(`(function(){
      var s = document.getElementById('selLang');
      s.value = 'en';
      s.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    await delay(800);
    await snap('10-en-settings-recording.png');
    const enInfo1 = await js(`JSON.stringify({
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
      tabTitle: (document.querySelector('.set-pane.active .set-pane-title') || {}).textContent || '',
      saveBtn: (document.querySelector('#btnSettingsSave span') || {}).textContent || '',
      hasArabicLeft: (function(){
        // نستثني بيانات النظام/المستخدم: أسماء النوافذ من ويندوز، مسار المجلد، اسم اللغة العربية
        var skipSel = '#sourcePop, #sourceBtn, #sourceName, #setSaveDir, #recList, #recMenu, #playerName, #confirmName';
        var bad = [];
        var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
        var n;
        while ((n = walker.nextNode())) {
          var t = (n.nodeValue || '').trim();
          if (!t || !/[\\u0600-\\u06FF]/.test(t)) continue;
          var p = n.parentElement;
          if (p && (p.tagName === 'SCRIPT' || p.tagName === 'STYLE')) continue;
          if (p && p.closest && p.closest(skipSel)) continue;
          if (t === 'العربية (RTL)') continue; // native language name in the selector
          bad.push(t.slice(0, 50));
        }
        var attrs = ['title', 'aria-label', 'placeholder', 'alt'];
        document.querySelectorAll('*').forEach(function(el){
          if (el.closest && el.closest(skipSel)) return;
          attrs.forEach(function(a){
            var v = el.getAttribute ? el.getAttribute(a) : null;
            if (v && /[\\u0600-\\u06FF]/.test(v) && v !== 'العربية (RTL)') bad.push('@' + (el.id || el.tagName) + '[' + a + ']=' + v.slice(0, 40));
          });
        });
        return bad.slice(0, 40);
      })()
    })`);
    log('english settings:', enInfo1);
    await js(`document.querySelector('#setTabs [data-tab="camera"]').click(); true;`);
    await delay(900);
    await snap('11-en-settings-camera.png');
    const enInfo2 = await js(`JSON.stringify({
      shapeLabel: (document.querySelector('.shape-item.selected .fx-label') || {}).textContent || '',
      frameCount: (document.getElementById('frameCount') || {}).textContent || '',
      camSummary: (document.getElementById('camSummary') || {}).textContent || ''
    })`);
    log('english camera tab:', enInfo2);
    await js(`document.querySelector('#setTabs [data-tab="appearance"]').click(); true;`);
    await delay(900);
    await snap('12-en-settings-appearance.png');
    const enInfo3 = await js(`JSON.stringify({
      themeCount: (document.getElementById('themeCount') || {}).textContent || '',
      firstTheme: (document.querySelector('.theme-item .theme-name') || {}).textContent || '',
      activeTheme: (document.getElementById('themeActiveName') || {}).textContent || ''
    })`);
    log('english appearance tab:', enInfo3);
    await js(`document.getElementById('btnSettingsSave').click(); true;`);
    await delay(1000);
    await snap('13-en-idle.png');
    const enInfo4 = await js(`JSON.stringify({
      menuTitle: (document.querySelector('.recordings h2') || {}).textContent || '',
      disk: (document.getElementById('diskText') || {}).textContent || '',
      recHint: (document.getElementById('recHint') || {}).textContent || '',
      lang: (state.settings.language || ''),
      errors: (window.__nexoraErrors || []).slice(-6)
    })`);
    log('english main ui:', enInfo4);
    // رجوع للعربية
    await js(`(function(){
      var p = window.nexora.setSettings({ language: 'ar' });
      return true;
    })()`);
    await delay(400);
  } catch (err) {
    log('smoke error:', err && err.stack ? err.stack : err);
  }
  log('done dir=' + dir);
  await delay(400);
  app.quit();
}

// ---------------------------------------------------------------------------
// دورة الحياة
// ---------------------------------------------------------------------------

async function bootstrap() {
  // تهيئة المجلدات وتنظيف الملفات المؤقتة القديمة
  try { await fsp.mkdir(tempDir(), { recursive: true }); } catch { /* ignore */ }
  try { await fsp.mkdir(thumbsDir(), { recursive: true }); } catch { /* ignore */ }
  try {
    const old = await fsp.readdir(tempDir());
    for (const f of old) {
      try { await fsp.unlink(path.join(tempDir(), f)); } catch { /* ignore */ }
    }
  } catch { /* ignore */ }

  // تحميل المخازن
  const loadedSettings = loadJson(settingsFile(), {});
  const cleanLoaded = sanitizeSettings(loadedSettings);
  settings = { ...DEFAULT_SETTINGS, ...cleanLoaded };
  // ترحيل إعدادات الإصدارات السابقة (webcamShape/Position/Size → cam*)
  if (cleanLoaded.camShape === undefined && cleanLoaded.webcamShape) {
    settings.camShape = cleanLoaded.webcamShape === 'rect' ? 'rectangle' : 'circle';
  }
  if (cleanLoaded.camPosition === undefined && cleanLoaded.webcamPosition) {
    settings.camPosition = cleanLoaded.webcamPosition;
  }
  if (cleanLoaded.camSize === undefined && cleanLoaded.webcamSize) {
    settings.camSize = Math.min(60, Math.max(5, Math.round(cleanLoaded.webcamSize)));
  }
  const loadedRecs = loadJson(recordingsFile(), []);
  recordings = Array.isArray(loadedRecs) ? loadedRecs.filter((r) => r && r.id) : [];
  rebuildAllowedMedia();

  if (SMOKE) {
    settings.saveDir = path.join(smokeDir(), 'videos');
    // في وضع الاختبار: تجنّب تشغيل الاختصارات العامة/الدرج الحقيقية أثناء الاختبار
  }
  getSaveDir();
}

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  await bootstrap();
  setupSession();
  registerIpc();
  protocol.handle('nexora-media', handleMediaRequest);
  createWindow();
  registerShortcuts();
  applyAutoLaunch();
  syncMouseTracking();
  if (SMOKE) runSmoke();
});

app.on('second-instance', () => {
  showMainWindow();
});

app.on('window-all-closed', () => {
  app.quit();
});

app.on('before-quit', () => {
  cleanupAllSessions();
  stopMouseTracking();
  destroyTray();
  destroyCamOverlay();
  try { globalShortcut.unregisterAll(); } catch { /* ignore */ }
});

process.on('uncaughtException', (err) => {
  console.error('[nexora] uncaughtException:', err);
});
process.on('unhandledRejection', (err) => {
  console.error('[nexora] unhandledRejection:', err);
});





