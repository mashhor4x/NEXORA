'use strict';

/**
 * NEXORA — renderer.js
 * منطق الواجهة: المصادر، المعاينة الحية (Canvas)، دمج الكاميرا (PiP)،
 * التسجيل (MediaRecorder + Canvas + WebAudio)، المؤقّت، اللقطات،
 * قائمة التسجيلات، الإعدادات، وشريط التحكم العائم.
 */

/* =========================================================================
 *  جمع الأخطاء لأغراض التشخيص (يُقرأ في وضع الاختبار)
 * ========================================================================= */
window.__nexoraErrors = [];
window.addEventListener('error', (e) => {
  try { window.__nexoraErrors.push(String(e.message || e.error || 'error')); } catch { /* ignore */ }
});
window.addEventListener('unhandledrejection', (e) => {
  try { window.__nexoraErrors.push('rejection: ' + String((e.reason && e.reason.message) || e.reason || '')); } catch { /* ignore */ }
});

/* =========================================================================
 *  الثوابت والمساعدة
 * ========================================================================= */
const api = window.nexora;

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

/* ---- اللغة: أدوات مساعدة (عربي / English) ---- */
const isEnLang = () => (window.NX_I18N ? NX_I18N.getLang() === 'en' : false);
const locTxt = (ar, en) => (isEnLang() && en ? en : ar);

const QUALITY = {
  '720p': { h: 720, bitrate: 8_000_000 },
  '1080p': { h: 1080, bitrate: 16_000_000 },
  '1440p': { h: 1440, bitrate: 24_000_000 },
  '4k': { h: 2160, bitrate: 40_000_000 }
};

const POS_LABEL = { tl: T('أعلى اليسار'), tr: T('أعلى اليمين'), bl: T('أسفل اليسار'), br: T('أسفل اليمين') };
const SHAPE_LABEL = { circle: T('دائرية'), rect: T('مستطيل') };
const MODE_LABEL = { screen: T('ملء الشاشة'), region: T('منطقة مخصصة'), webcam: T('كاميرا الويب'), audio: T('صوت فقط') };

const even = (n) => Math.max(2, Math.round(n / 2) * 2);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pad2 = (n) => String(n).padStart(2, '0');
const delayMs = (ms) => new Promise((res) => setTimeout(res, ms));

function errMessage(err) {
  if (!err) return T('خطأ غير معروف');
  const name = err.name || '';
  const msg = err.message || String(err);
  if (name === 'NotAllowedError' || name === 'SecurityError') return T('تم رفض الإذن');
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') return T('الجهاز غير موجود');
  if (name === 'NotReadableError' || name === 'TrackStartError') return T('الجهاز مستخدم من تطبيق آخر');
  if (name === 'OverconstrainedError') return T('الإعدادات المطلوبة غير مدعومة');
  return msg;
}

function fmtClock(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

function fmtDurBadge(sec) {
  const t = Math.max(0, Math.floor(sec));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`;
}

function fmtSize(bytes) {
  const b = Number(bytes) || 0;
  if (b >= 1024 ** 3) return `${(b / 1024 ** 3).toFixed(2)} GB`;
  if (b >= 1024 ** 2) return `${(b / 1024 ** 2).toFixed(1)} MB`;
  if (b >= 1024) return `${Math.round(b / 1024)} KB`;
  return `${b} B`;
}

function fmtDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function fmtGB(bytes) {
  return TF('{n} غيغابايت', { n: (Number(bytes) / 1024 ** 3).toFixed(1) });
}

/* =========================================================================
 *  الحالة العامة
 * ========================================================================= */
const state = {
  settings: {
    theme: 'light',
    language: 'ar',
    saveDir: '',
    resolution: '1080p',
    fps: 30,
    systemAudio: true,
    mic: true,
    webcamOverlay: true,
    webcamPosition: 'br',
    webcamShape: 'circle',
    webcamSize: 20,
    sourceId: '',
    region: { x: 0.15, y: 0.15, w: 0.7, h: 0.7 }
  },
  appInfo: { version: '4.2.1', saveDirResolved: '', defaultDir: '' },
  sources: { list: [], displays: [], primaryDisplayId: '' },
  selectedSourceId: '',
  mode: 'screen',
  recording: false,
  starting: false,
  stopping: false,
  paused: false,
  rec: null,
  showAllRecs: false,
  recordings: [],

  // تدفقات الوسائط
  previewStream: null,
  previewSourceId: '',
  camStream: null,
  micStream: null,
  micAnalyser: null,
  micAnalyserSrc: null,
  meterCtx: null,
  micTimeBuf: null,
  micFreqBuf: null,
  micLevel: 0,

  // أعلام وأخطاء
  screenLoading: false,
  screenError: '',
  warnedScreen: false,
  camLoading: false,
  camError: '',
  warnedCam: false,
  micError: '',
  warnedMic: false,

  // المنطقة
  region: { x: 0.15, y: 0.15, w: 0.7, h: 0.7 },
  regionDrag: null,

  // معرفات مؤقتة
  pendingDeleteId: '',
  playerEntryId: '',
  menuEntryId: '',

  // ===== تحديث 4.3 =====
  settingsOpen: false,
  draft: null,
  settingsTab: 'recording',
  fxThumbs: null,          // { shapes: {id: dataURL}, frames: {id: dataURL} }
  frameQuery: '',
  capturingShortcut: '',   // مفتاح الإعداد الذي نلتقط له اختصاراً
  counting: false,
  lastPipBox: null,
  camDrag: null,
  mouse: { x: 0, y: 0, l: 0, r: 0, has: false },
  clickRings: [],
  lastSavedThumbInfo: null
};

/* =========================================================================
 *  مراجع DOM
 * ========================================================================= */
const el = {
  screenVideo: $('#screenVideo'),
  camVideo: $('#camVideo'),
  canvas: $('#previewCanvas'),

  deck: $('#deck'),
  recBtn: $('#recBtn'),
  recHint: $('#recHint'),
  modeBtns: $$('.mode-btn'),

  sourceBtn: $('#sourceBtn'),
  sourceName: $('#sourceName'),
  sourcePop: $('#sourcePop'),
  sourceGrid: $('#sourceGrid'),
  btnRefreshSources: $('#btnRefreshSources'),

  rowSys: $('#rowSys'),
  swSys: $('#swSys'),
  sysState: $('#sysState'),
  rowMic: $('#rowMic'),
  swMic: $('#swMic'),
  micState: $('#micState'),
  micMeter: $('#micMeter'),

  camBtn: $('#camBtn'),
  camPop: $('#camPop'),
  camSummary: $('#camSummary'),
  swOverlay: $('#swOverlay'),
  shapeSeg: $('#shapeSeg'),
  cornerBtns: $$('.corner-btn'),
  camSizeRange: $('#camSizeRange'),
  camSizeVal: $('#camSizeVal'),

  selRes: $('#selRes'),
  selFps: $('#selFps'),

  pvSourceChip: $('#pvSourceChip'),
  pvSourceIcon: $('#pvSourceIcon'),
  pvSourceName: $('#pvSourceName'),
  pvRecChip: $('#pvRecChip'),
  pvRecTime: $('#pvRecTime'),
  pvPausedChip: $('#pvPausedChip'),
  pvHint: $('#pvHint'),
  pvFlash: $('#pvFlash'),
  previewPanel: $('#previewPanel'),

  recList: $('#recList'),
  recEmpty: $('#recEmpty'),
  btnViewAll: $('#btnViewAll'),
  diskText: $('#diskText'),
  diskFill: $('#diskFill'),

  floatBar: $('#floatBar'),
  floatTimer: $('#floatTimer'),
  fbPausedLabel: $('#fbPausedLabel'),
  btnFloatPause: $('#btnFloatPause'),
  btnFloatStop: $('#btnFloatStop'),
  btnSnap: $('#btnSnap'),
  btnFloatMic: $('#btnFloatMic'),
  btnFloatCam: $('#btnFloatCam'),
  btnFloatMin: $('#btnFloatMin'),

  toasts: $('#toasts'),

  playerModal: $('#playerModal'),
  playerVideo: $('#playerVideo'),
  playerName: $('#playerName'),
  playerMeta: $('#playerMeta'),
  btnPlayerFolder: $('#btnPlayerFolder'),
  btnPlayerExternal: $('#btnPlayerExternal'),

  confirmModal: $('#confirmModal'),
  confirmName: $('#confirmName'),
  btnConfirmDelete: $('#btnConfirmDelete'),

  settingsModal: $('#settingsModal'),
  themeSeg: $('#themeSeg'),
  setSaveDir: $('#setSaveDir'),
  btnChooseDir: $('#btnChooseDir'),
  btnResetDir: $('#btnResetDir'),
  btnOpenDir: $('#btnOpenDir'),
  aboutVersion: $('#aboutVersion'),

  closeModal: $('#closeModal'),
  btnCloseStop: $('#btnCloseStop'),

  recMenu: $('#recMenu'),

  btnFolder: $('#btnFolder'),
  btnSettings: $('#btnSettings'),
  btnMin: $('#btnMin'),
  btnMax: $('#btnMax'),
  btnClose: $('#btnClose'),

  // ===== عناصر إعدادات 4.3 =====
  setTabs: $('#setTabs'),
  setTabBtns: $$('#setTabs .set-tab'),
  setPanes: $$('.set-pane'),
  setMain: $('#setMain'),
  aboutVersion2: $('#aboutVersion2'),

  rngBitrate: $('#rngBitrate'),
  valBitrate: $('#valBitrate'),
  selAutoStop: $('#selAutoStop'),
  autoStopCustomWrap: $('#autoStopCustomWrap'),
  numAutoStopCustom: $('#numAutoStopCustom'),
  selFormat: $('#selFormat'),
  selEncoder: $('#selEncoder'),
  swCompatMode: $('#swCompatMode'),

  camLiveCanvas: $('#camLiveCanvas'),
  camLiveMeta: $('#camLiveMeta'),
  swCamShow: $('#swCamShow'),
  swMirror: $('#swMirror'),
  selCamDevice: $('#selCamDevice'),
  selCamQuality: $('#selCamQuality'),
  rngCamSize: $('#rngCamSize'),
  valCamSize: $('#valCamSize'),
  rngCamOpacity: $('#rngCamOpacity'),
  valCamOpacity: $('#valCamOpacity'),
  rngCamThickness: $('#rngCamThickness'),
  valCamThickness: $('#valCamThickness'),
  rngCamGlow: $('#rngCamGlow'),
  valCamGlow: $('#valCamGlow'),
  btnPosFree: $('#btnPosFree'),
  shapeGrid: $('#shapeGrid'),
  shapeCount: $('#shapeCount'),
  frameGrid: $('#frameGrid'),
  frameCount: $('#frameCount'),
  frameSearch: $('#frameSearch'),

  selMicDevice: $('#selMicDevice'),
  rngMicGain: $('#rngMicGain'),
  valMicGain: $('#valMicGain'),
  setMicMeter: $('#setMicMeter'),
  swNoise: $('#swNoise'),
  rngSysGain: $('#rngSysGain'),
  valSysGain: $('#valSysGain'),
  swMeters: $('#swMeters'),
  selAudioBitrate: $('#selAudioBitrate'),
  swAudioSeparate: $('#swAudioSeparate'),

  swCursor: $('#swCursor'),
  swClickHi: $('#swClickHi'),
  colorClick: $('#colorClick'),
  valClickColor: $('#valClickColor'),
  rngClickSize: $('#rngClickSize'),
  valClickSize: $('#valClickSize'),
  rngClickDur: $('#rngClickDur'),
  valClickDur: $('#valClickDur'),
  swCursorHi: $('#swCursorHi'),
  rngToastDur: $('#rngToastDur'),
  valToastDur: $('#valToastDur'),
  swNotifyStart: $('#swNotifyStart'),
  swNotifyPause: $('#swNotifyPause'),
  colorFrame1: $('#colorFrame1'),
  colorFrame2: $('#colorFrame2'),
  valFrameColor1: $('#valFrameColor1'),
  valFrameColor2: $('#valFrameColor2'),

  btnShortToggle: $('#btnShortToggle'),
  btnShortPause: $('#btnShortPause'),
  btnShortSnap: $('#btnShortSnap'),
  btnShortReset: $('#btnShortReset'),

  selFileNameMode: $('#selFileNameMode'),
  fileNameCustomWrap: $('#fileNameCustomWrap'),
  txtFileNameCustom: $('#txtFileNameCustom'),
  swOpenFolder: $('#swOpenFolder'),
  swDiskAlert: $('#swDiskAlert'),

  swTray: $('#swTray'),
  swFloatCam: $('#swFloatCam'),
  swAutoLaunch: $('#swAutoLaunch'),
  selLang: $('#selLang'),
  themeSearch: $('#themeSearch'),
  themeGrid: $('#themeGrid'),
  themeCount: $('#themeCount'),
  themeActiveName: $('#themeActiveName'),
  btnThemeDefault: $('#btnThemeDefault'),
  btnThemeMore: $('#btnThemeMore'),
  btnResetAllSettings: $('#btnResetAllSettings'),

  btnSettingsSave: $('#btnSettingsSave'),
  btnSettingsCancel: $('#btnSettingsCancel'),

  countdownOverlay: $('#countdownOverlay'),
  countdownNum: $('#countdownNum')
};

const liveCamCtx = el.camLiveCanvas ? el.camLiveCanvas.getContext('2d') : null;

const previewCtx = el.canvas.getContext('2d');

/* =========================================================================
 *  التنبيهات (Toasts)
 * ========================================================================= */
function toast(message, type = 'info', opts = {}) {
  try {
    const dbg = (window.__nexoraDebug = window.__nexoraDebug || {});
    dbg.toasts = [...(dbg.toasts || []).slice(-9), `${message} [${type}]`];
  } catch { /* ignore */ }
  const iconId = type === 'success' ? 'i-check' : type === 'error' ? 'i-alert' : 'i-info';
  const node = document.createElement('div');
  node.className = `toast toast-${type}`;
  const icon = document.createElement('svg');
  icon.setAttribute('class', 'icon');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#${iconId}`);
  icon.appendChild(use);
  const msg = document.createElement('span');
  msg.className = 'toast-msg';
  msg.textContent = message;
  node.appendChild(icon);
  node.appendChild(msg);

  const remove = () => {
    if (!node.isConnected) return;
    node.classList.add('out');
    setTimeout(() => node.remove(), 220);
  };

  if (opts.actionLabel) {
    const btn = document.createElement('button');
    btn.className = 'toast-action';
    btn.textContent = opts.actionLabel;
    btn.addEventListener('click', () => {
      try { if (opts.onAction) opts.onAction(); } finally { remove(); }
    });
    node.appendChild(btn);
  }

  while (el.toasts.children.length >= 4) el.toasts.removeChild(el.toasts.firstChild);
  el.toasts.appendChild(node);
  const toastMs = opts.duration || Math.round((Number(state.settings && state.settings.toastDuration) || 4.2) * 1000);
  setTimeout(remove, toastMs);
}

/* =========================================================================
 *  الإعدادات
 * ========================================================================= */
async function updateSettings(patch) {
  Object.assign(state.settings, patch);
  try {
    const payload = await api.setSettings(patch);
    const { version, saveDirResolved, defaultDir, ...rest } = payload;
    state.settings = { ...state.settings, ...rest };
    state.appInfo = { version, saveDirResolved, defaultDir };
    refreshSettingsInfo();
  } catch (err) {
    console.warn('[nexora] setSettings:', err);
  }
}

function refreshSettingsInfo() {
  const dir = state.appInfo.saveDirResolved || '';
  if (el.setSaveDir) {
    el.setSaveDir.textContent = dir || '—';
    el.setSaveDir.title = dir;
  }
  const ver = `v${state.appInfo.version || '1.2.0'}`;
  if (el.aboutVersion) el.aboutVersion.textContent = ver;
  if (el.aboutVersion2) el.aboutVersion2.textContent = ver;
}

/** الإعدادات النشطة للمعاينة: نسخة المسودة أثناء فتح نافذة الإعدادات وإلا المحفوظة. */
function activeSettings() {
  return (state.settingsOpen && state.draft) ? state.draft : state.settings;
}

/** خيارات الفيس كام النشطة للمعاينة (تستخدم المسودة أثناء فتح الإعدادات). */
function activeCamOpts() {
  const s = activeSettings();
  return {
    shape: s.camShape,
    frame: s.camFrame,
    thickness: s.camThickness,
    glow: s.camGlow,
    mirror: !!s.camMirror,
    size: s.camSize,
    opacity: s.camOpacity,
    position: s.camPosition,
    freeX: s.camFreeX,
    freeY: s.camFreeY,
    color1: s.camFrameColor1 || '#f5c241',
    color2: s.camFrameColor2 || '#f4a261'
  };
}

/** خيارات الفيس كام المحفوظة (تُستخدم داخل التسجيل نفسه). */
function savedCamOpts() {
  const s = state.settings;
  return {
    shape: s.camShape,
    frame: s.camFrame,
    thickness: s.camThickness,
    glow: s.camGlow,
    mirror: !!s.camMirror,
    size: s.camSize,
    opacity: s.camOpacity,
    position: s.camPosition,
    freeX: s.camFreeX,
    freeY: s.camFreeY,
    color1: s.camFrameColor1 || '#f5c241',
    color2: s.camFrameColor2 || '#f4a261'
  };
}

const NX_THEME_VAR_NAMES = [
  '--red', '--red-2', '--red-deep', '--red-soft', '--red-border',
  '--yellow', '--yellow-2', '--yellow-deep', '--yellow-soft', '--yellow-border',
  '--bg', '--bg-2', '--panel', '--panel-2', '--panel-3', '--border', '--border-2',
  '--text', '--text-2', '--text-3', '--ring', '--stage', '--hover-bg', '--blue',
  '--mode-active-bg', '--mode-active-ico', '--app-bg'
];

function findThemePreset(id) {
  const list = (typeof NX_THEMES !== 'undefined' && Array.isArray(NX_THEMES)) ? NX_THEMES : [];
  return id ? (list.find((t) => t.id === id) || null) : null;
}

function applyTheme() {
  const s = activeSettings();
  const preset = findThemePreset(s.themePreset);
  const theme = preset ? (preset.dark ? 'dark' : 'light') : (s.theme === 'dark' ? 'dark' : 'light');
  document.documentElement.dataset.theme = theme;
  const root = document.documentElement;
  for (const v of NX_THEME_VAR_NAMES) root.style.removeProperty(v);
  if (preset && preset.vars) {
    for (const v of NX_THEME_VAR_NAMES) {
      if (preset.vars[v]) root.style.setProperty(v, preset.vars[v]);
    }
  }
  document.querySelectorAll('.seg[data-seg="theme"] .seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.val === theme);
  });
}

function updateTogglesUI() {
  const setSwitch = (node, stateNode, on) => {
    if (!node) return;
    node.setAttribute('aria-checked', on ? 'true' : 'false');
    if (stateNode) stateNode.textContent = on ? T('مفعل') : '';
  };
  setSwitch(el.swSys, el.sysState, !!state.settings.systemAudio);
  setSwitch(el.swMic, el.micState, !!state.settings.mic);
  el.rowMic.classList.toggle('error', !!state.micError && !!state.settings.mic);
}

/** اسم الإطار من الإطارات العامة أو الخاصة بالشكل. */
function frameLabelById(id) {
  const all = (typeof SHAPE_FRAMES !== 'undefined' && Array.isArray(SHAPE_FRAMES)) ? SHAPE_FRAMES : [];
  const f = FRAMES.find((x) => x.id === id) || all.find((x) => x.id === id);
  return f ? locTxt(f.ar, f.en) : T('بدون إطار');
}

/** ملخص زر الكاميرا في اللوحة الرئيسية (يفتح الإعدادات عند النقر). */
function updateCamSummaryUI() {
  const s = activeSettings();
  const shapeInfo = SHAPES.find((x) => x.id === s.camShape) || SHAPES[0];
  const shape = locTxt(shapeInfo.ar, shapeInfo.en);
  const frame = frameLabelById(s.camFrame);
  el.camSummary.textContent = s.webcamOverlay ? `${shape} · ${frame}` : T('متوقفة');
}

/* ---- اللغة: تبديل لغة الواجهة فوراً + إعادة رسم النصوص الديناميكية ---- */
function currentUiLang() {
  if (state.settingsOpen && state.draft) return state.draft.language === 'en' ? 'en' : 'ar';
  return state.settings.language === 'en' ? 'en' : 'ar';
}

function applyLanguage() {
  const lang = currentUiLang();
  if (window.NX_I18N) {
    NX_I18N.setLang(lang);
    NX_I18N.applyDom(document.documentElement);
  } else {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
  }
  refreshDynamicTexts();
}

/** إعادة رسم كل النصوص التي تُبنى ديناميكياً من JS حسب اللغة الحالية. */
function refreshDynamicTexts() {
  try { updateTogglesUI(); } catch { /* ignore */ }
  try { updateCamSummaryUI(); } catch { /* ignore */ }
  try { updatePreviewChips(); } catch { /* ignore */ }
  try { renderSourceButton(); } catch { /* ignore */ }
  if (el.sourcePop && !el.sourcePop.hidden) { try { renderSourcePopover(); } catch { /* ignore */ } }
  try { renderRecordings(); } catch { /* ignore */ }
  try { refreshDisk(); } catch { /* ignore */ }
  try { setRecordingUI(!!state.recording); } catch { /* ignore */ }
  try { updatePausedUI(); } catch { /* ignore */ }
  try { refreshDraftCameraLabels(); } catch { /* ignore */ }
  if (state.settingsOpen) {
    try { syncSettingsUI(); } catch { /* ignore */ }
    if (state.fxThumbs) {
      // شبكات الأشكال/الإطارات تُبنى بأسماء حسب اللغة — أعِد بناءها لتحديث النصوص المخفية أيضاً
      try { renderShapeGrid(); } catch { /* ignore */ }
      try { renderFrameGrid(); } catch { /* ignore */ }
    }
    if (state.settingsTab === 'camera') refreshCamDevices().catch(() => {});
    if (state.settingsTab === 'appearance') { try { renderThemeGrid(); } catch { /* ignore */ } }
    if (state.settingsTab === 'audio') refreshMicDevices().catch(() => {});
  }
}

function updateQualityUI() {
  const res = QUALITY[state.settings.resolution] ? state.settings.resolution : '1080p';
  el.selRes.value = res;
  el.selFps.value = String(state.settings.fps === 60 ? 60 : 30);
}

function applySettingsToUI() {
  applyTheme();
  updateTogglesUI();
  updateCamSummaryUI();
  updateQualityUI();
  refreshSettingsInfo();
  document.body.classList.toggle('hide-meters', !state.settings.showAudioMeters);
  applyLanguage();
}

/* =========================================================================
 *  النوافذ المنبثقة (Modals / Popovers)
 * ========================================================================= */
function openModal(id) {
  const m = typeof id === 'string' ? document.getElementById(id) : id;
  if (m) m.classList.add('open');
}

function closeModal(id) {
  const m = typeof id === 'string' ? document.getElementById(id) : id;
  if (!m) return;
  m.classList.remove('open');
  if (m.id === 'playerModal') stopPlayer();
  if (m.id === 'settingsModal') cancelSettings();
}

function closeAllPopovers(except) {
  if (el.sourcePop && except !== el.sourcePop) el.sourcePop.hidden = true;
}

function closeRecMenu() {
  el.recMenu.hidden = true;
  el.recMenu.innerHTML = '';
  state.menuEntryId = '';
}

/* =========================================================================
 *  المصادر (desktopCapturer)
 * ========================================================================= */
function sourceLabel(src) {
  if (!src) return T('لا يوجد مصدر');
  if (src.type === 'screen') {
    const disp = (state.sources.displays || []).find((d) => d.id === src.displayId);
    if (disp) return isEnLang() ? (disp.labelEn || disp.label) : (disp.labelAr || disp.label);
    return src.name || T('شاشة');
  }
  return src.name || T('نافذة');
}

function getSelectedSource() {
  return (state.sources.list || []).find((s) => s.id === state.selectedSourceId) || null;
}

function updatePreviewChips() {
  const mode = state.mode;
  if (mode === 'webcam') {
    el.pvSourceIcon.querySelector('use').setAttribute('href', '#i-webcam');
    el.pvSourceName.textContent = T('كاميرا الويب');
  } else if (mode === 'audio') {
    el.pvSourceIcon.querySelector('use').setAttribute('href', '#i-mic');
    el.pvSourceName.textContent = T('تسجيل صوتي فقط');
  } else {
    el.pvSourceIcon.querySelector('use').setAttribute('href', '#i-monitor');
    const src = getSelectedSource();
    el.pvSourceName.textContent = src ? sourceLabel(src) : T('لم يتم اختيار مصدر');
  }
  if (mode === 'region') {
    el.pvHint.textContent = T('اسحب على المعاينة لتحديد المنطقة المطلوبة — نقرة مزدوجة لإعادة الضبط');
    el.pvHint.hidden = false;
  } else {
    el.pvHint.hidden = true;
  }
}

function renderSourceButton() {
  const src = getSelectedSource();
  if (src) {
    el.sourceName.textContent = sourceLabel(src);
    el.sourceName.title = sourceLabel(src);
  } else if (state.sources.error) {
    el.sourceName.textContent = T('تعذر قراءة المصادر');
  } else {
    el.sourceName.textContent = state.screenLoading ? T('جاري قراءة المصادر…') : T('لا توجد مصادر');
  }
  el.sourceBtn.querySelector('use').setAttribute('href', src && src.type === 'window' ? '#i-window' : '#i-monitor');
  updatePreviewChips();
}

function buildSourceCard(src) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'source-card' + (src.id === state.selectedSourceId ? ' selected' : '');
  card.dataset.id = src.id;
  card.dataset.type = src.type;
  card.title = sourceLabel(src);

  const thumb = document.createElement('div');
  thumb.className = 'sc-thumb';
  if (src.thumbnail) {
    const img = document.createElement('img');
    img.src = src.thumbnail;
    img.alt = '';
    img.draggable = false;
    thumb.appendChild(img);
  } else {
    thumb.innerHTML = `<svg class="icon"><use href="#${src.type === 'screen' ? 'i-monitor' : 'i-window'}"/></svg>`;
  }

  const name = document.createElement('div');
  name.className = 'sc-name';
  name.textContent = src.type === 'window' ? (src.name || T('نافذة')) : sourceLabel(src);

  const check = document.createElement('span');
  check.className = 'sc-check';
  check.innerHTML = '<svg class="icon"><use href="#i-check"/></svg>';

  card.appendChild(thumb);
  card.appendChild(name);
  card.appendChild(check);
  card.addEventListener('click', () => selectSource(src.id));
  return card;
}

function renderSourcePopover() {
  const grid = el.sourceGrid;
  grid.innerHTML = '';
  const list = state.sources.list || [];

  if (state.screenLoading && !list.length) {
    const loading = document.createElement('div');
    loading.className = 'src-loading';
    loading.textContent = T('جاري قراءة الشاشات والنوافذ…');
    grid.appendChild(loading);
    return;
  }
  if (!list.length) {
    const empty = document.createElement('div');
    empty.className = 'src-loading';
    empty.textContent = T('لم يتم العثور على مصادر التقاط. اضغط «تحديث».');
    grid.appendChild(empty);
    return;
  }

  const screens = list.filter((s) => s.type === 'screen');
  const windows = list.filter((s) => s.type === 'window');

  const addSection = (title, items) => {
    if (!items.length) return;
    const h = document.createElement('div');
    h.className = 'src-section-title';
    h.textContent = title;
    grid.appendChild(h);
    const wrap = document.createElement('div');
    wrap.className = 'source-grid';
    for (const s of items) wrap.appendChild(buildSourceCard(s));
    grid.appendChild(wrap);
  };

  addSection(T('الشاشات'), screens);
  addSection(T('النوافذ المفتوحة'), windows);
}

async function refreshSources() {
  if (state.screenLoading) return;
  state.screenLoading = true;
  renderSourceButton();
  renderSourcePopover();
  try {
    const data = await api.listSources();
    state.sources = {
      list: Array.isArray(data.sources) ? data.sources : [],
      displays: Array.isArray(data.displays) ? data.displays : [],
      primaryDisplayId: data.primaryDisplayId || '',
      error: data.error || ''
    };
    Object.assign(window.__nexoraDebug || (window.__nexoraDebug = {}), { sourcesCount: state.sources.list.length });

    if (data.error) {
      state.sources.error = data.error;
      toast(T('تعذر قراءة مصادر الشاشة: ') + data.error, 'error');
    }

    const exists = (id) => state.sources.list.some((s) => s.id === id);
    if (!state.selectedSourceId || !exists(state.selectedSourceId)) {
      const saved = state.settings.sourceId;
      const primary =
        state.sources.list.find((s) => s.type === 'screen' && s.displayId === state.sources.primaryDisplayId) ||
        state.sources.list.find((s) => s.type === 'screen') ||
        state.sources.list[0] || null;
      state.selectedSourceId = saved && exists(saved) ? saved : (primary ? primary.id : '');
    }
  } catch (err) {
    state.sources.error = errMessage(err);
    toast(T('تعذر قراءة مصادر الشاشة'), 'error');
  } finally {
    state.screenLoading = false;
    renderSourceButton();
    renderSourcePopover();
    if (!state.rec && !state.starting && (state.mode === 'screen' || state.mode === 'region')) {
      await ensureScreenPreview();
    }
  }
}

function selectSource(id) {
  if (state.rec || state.starting) return;
  if (id === state.selectedSourceId) { closeAllPopovers(); return; }
  state.selectedSourceId = id;
  updateSettings({ sourceId: id });
  closeAllPopovers();
  state.previewSourceId = '';
  renderSourceButton();
  renderSourcePopover();
  ensureScreenPreview();
}

/* =========================================================================
 *  تدفقات الوسائط (شاشة / كاميرا / ميكروفون / صوت النظام)
 * ========================================================================= */
function attachToVideo(video, stream) {
  return new Promise((resolve) => {
    let done = false;
    let timer = null;
    const finish = () => {
      if (done) return;
      done = true;
      video.removeEventListener('loadedmetadata', onMeta);
      video.removeEventListener('resize', onMeta);
      if (timer) clearTimeout(timer);
      resolve();
    };
    const onMeta = () => { if (video.videoWidth > 0 || video.readyState >= 1) finish(); };
    video.addEventListener('loadedmetadata', onMeta);
    video.addEventListener('resize', onMeta);
    timer = setTimeout(finish, 1600);
    try { video.srcObject = stream; } catch { /* ignore */ }
    video.muted = true;
    const p = video.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
    if (video.readyState >= 1 && video.videoWidth > 0) finish();
  });
}

/** معاينة خفيفة للشاشة/النافذة عبر getUserMedia (المسار التقليدي). */
async function openDesktopPreview(sourceId) {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        mandatory: {
          chromeMediaSource: 'desktop',
          chromeMediaSourceId: sourceId,
          maxWidth: 1280,
          maxHeight: 720,
          maxFrameRate: 15
        }
      }
    });
  } catch (err) {
    // خطة بديلة عبر getDisplayMedia + معالج الجلسة
    await api.prepareCapture({ sourceId, systemAudio: false });
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    const vt = stream.getVideoTracks()[0];
    if (vt) {
      try { await vt.applyConstraints({ width: { max: 1280 }, height: { max: 720 }, frameRate: { max: 30 } }); } catch { /* ignore */ }
    }
    return stream;
  }
}

async function ensureScreenPreview() {
  if (state.rec || state.starting) return;
  const src = getSelectedSource();
  if (!src) {
    stopScreenPreview();
    return;
  }
  if (state.previewSourceId === src.id && state.previewStream && state.previewStream.active) return;
  stopScreenPreview();
  state.previewSourceId = src.id;
  state.screenLoading = true;
  state.screenError = '';
  try {
    const stream = await openDesktopPreview(src.id);
    if (state.previewSourceId !== src.id || state.rec || state.starting) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    state.previewStream = stream;
    state.warnedScreen = false;
    state.screenError = '';
    await attachToVideo(el.screenVideo, stream);
    const vt = stream.getVideoTracks()[0];
    if (vt) {
      vt.addEventListener('ended', () => {
        if (state.previewStream === stream) {
          state.previewStream = null;
          state.previewSourceId = '';
          if (!state.rec && !state.starting) ensureScreenPreview();
        }
      });
    }
  } catch (err) {
    console.warn('[nexora] screen preview:', err);
    state.previewStream = null;
    state.screenError = errMessage(err);
    if (!state.warnedScreen) {
      state.warnedScreen = true;
      toast(T('تعذرت معاينة المصدر المحدد: ') + state.screenError, 'error');
    }
  } finally {
    state.screenLoading = false;
    if (!state.rec && !state.starting && (state.mode === 'screen' || state.mode === 'region')) renderSourceButton();
  }
}

function stopScreenPreview() {
  if (state.previewStream) {
    try { state.previewStream.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
  }
  state.previewStream = null;
  state.previewSourceId = '';
  try { el.screenVideo.srcObject = null; } catch { /* ignore */ }
}

/* ---- الكاميرا ---- */
function camReady() {
  return !!(state.camStream && state.camStream.active && el.camVideo.readyState >= 2 && el.camVideo.videoWidth > 0);
}

function camDimsByQuality() {
  const q = (state.settings && state.settings.camQuality) || 'auto';
  if (q === '720p') return { width: { ideal: 1280 }, height: { ideal: 720 } };
  return { width: { ideal: 1920 }, height: { ideal: 1080 } };
}

async function openCamStream() {
  const s = state.settings || {};
  const dims = camDimsByQuality();
  const v = { ...dims, frameRate: { ideal: 30 } };
  if (s.camDeviceId) v.deviceId = { exact: s.camDeviceId };
  try {
    return await navigator.mediaDevices.getUserMedia({ video: v, audio: false });
  } catch (err) {
    // خطة بديلة: الجهاز/الدقة المحددة غير متاحة → الافتراضي
    if (err && (err.name === 'OverconstrainedError' || err.name === 'NotFoundError' || err.name === 'NotReadableError') && s.camDeviceId) {
      return await navigator.mediaDevices.getUserMedia({ video: { ...dims, frameRate: { ideal: 30 } }, audio: false });
    }
    throw err;
  }
}

async function ensureCamStream() {
  if (state.camStream && state.camStream.active) {
    if (el.camVideo.srcObject !== state.camStream) await attachToVideo(el.camVideo, state.camStream);
    return state.camStream;
  }
  state.camLoading = true;
  try {
    const stream = await openCamStream();
    state.camStream = stream;
    state.camError = '';
    state.warnedCam = false;
    await attachToVideo(el.camVideo, stream);
    const vt = stream.getVideoTracks()[0];
    if (vt) {
      vt.addEventListener('ended', () => {
        if (state.camStream === stream) {
          state.camStream = null;
          state.camError = T('الكاميرا غير متاحة');
        }
      });
    }
    return stream;
  } catch (err) {
    state.camError = errMessage(err);
    if (!state.warnedCam) {
      state.warnedCam = true;
      toast(T('تعذر تشغيل الكاميرا: ') + state.camError, 'error');
    }
    throw err;
  } finally {
    state.camLoading = false;
  }
}

function stopCamStream() {
  if (state.camStream) {
    try { state.camStream.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
  }
  state.camStream = null;
  try { el.camVideo.srcObject = null; } catch { /* ignore */ }
}

/* ---- الميكروفون + مؤشر المستوى ---- */
async function ensureMicStream() {
  if (state.micStream && state.micStream.active) return state.micStream;
  try {
    const s = state.settings;
    const ns = s.noiseSuppression !== false;
    const audio = {
      echoCancellation: ns,
      noiseSuppression: ns,
      autoGainControl: ns
    };
    if (s.micDeviceId) audio.deviceId = { exact: s.micDeviceId };
    const stream = await navigator.mediaDevices.getUserMedia({ audio, video: false });
    state.micStream = stream;
    state.micError = '';
    state.warnedMic = false;
    setupMicMeter(stream);
    updateTogglesUI();
    return stream;
  } catch (err) {
    state.micError = errMessage(err);
    if (!state.warnedMic) {
      state.warnedMic = true;
      toast(T('تعذر الوصول إلى الميكروفون: ') + state.micError, 'error');
    }
    updateTogglesUI();
    throw err;
  }
}

function setupMicMeter(stream) {
  try {
    if (!state.meterCtx) state.meterCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (state.meterCtx.state === 'suspended') state.meterCtx.resume().catch(() => {});
    if (state.micAnalyserSrc) { try { state.micAnalyserSrc.disconnect(); } catch { /* ignore */ } }
    const src = state.meterCtx.createMediaStreamSource(stream);
    const analyser = state.meterCtx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.6;
    src.connect(analyser);
    state.micAnalyserSrc = src;
    state.micAnalyser = analyser;
    state.micTimeBuf = new Uint8Array(analyser.fftSize);
  } catch (err) {
    console.warn('[nexora] mic meter:', err);
    state.micAnalyser = null;
  }
}

function stopMicStream() {
  if (state.micStream) {
    try { state.micStream.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
  }
  state.micStream = null;
  state.micAnalyser = null;
  state.micTimeBuf = null;
  state.micLevel = 0;
  if (state.micAnalyserSrc) { try { state.micAnalyserSrc.disconnect(); } catch { /* ignore */ } }
  state.micAnalyserSrc = null;
  if (el.micMeter) el.micMeter.style.transform = 'scaleX(0)';
}

/* ---- التقاط الشاشة للجودة العالية (للتسجيل) ---- */
async function tryLoopbackAudioLegacy() {
  try {
    const s = await navigator.mediaDevices.getUserMedia({
      audio: { mandatory: { chromeMediaSource: 'desktop' } },
      video: false
    });
    return s.getAudioTracks().length ? s : null;
  } catch {
    return null;
  }
}

async function captureDesktop({ sourceId, wantAudio, width, height, fps }) {
  // المسار الحديث: getDisplayMedia + معالج الجلسة (يدعم صوت النظام loopback على ويندوز)
  try {
    await api.prepareCapture({ sourceId, systemAudio: !!wantAudio });
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: !!wantAudio });
    const vt = stream.getVideoTracks()[0];
    if (vt) {
      try { await vt.applyConstraints({ frameRate: { ideal: fps } }); } catch { /* ignore */ }
    }
    let out = stream;
    if (wantAudio && stream.getAudioTracks().length === 0) {
      const extra = await tryLoopbackAudioLegacy();
      if (extra) out = new MediaStream([...stream.getTracks(), ...extra.getAudioTracks()]);
    }
    if (!wantAudio) stream.getAudioTracks().forEach((t) => t.stop());
    return out;
  } catch (err) {
    console.warn('[nexora] getDisplayMedia failed, trying legacy:', err);
  }

  // خطة بديلة: getUserMedia التقليدي مع chromeMediaSource
  const videoConstraints = {
    mandatory: {
      chromeMediaSource: 'desktop',
      chromeMediaSourceId: sourceId,
      maxWidth: width,
      maxHeight: height,
      maxFrameRate: fps
    }
  };
  if (wantAudio) {
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: { mandatory: { chromeMediaSource: 'desktop' } },
        video: videoConstraints
      });
    } catch (err) {
      console.warn('[nexora] legacy desktop+audio failed:', err);
    }
  }
  const videoOnly = await navigator.mediaDevices.getUserMedia({ audio: false, video: videoConstraints });
  if (wantAudio) {
    const extra = await tryLoopbackAudioLegacy();
    if (extra) return new MediaStream([...videoOnly.getTracks(), ...extra.getAudioTracks()]);
  }
  return videoOnly;
}

/** التقاط صوت النظام فقط (loopback) لوضعي الكاميرا والصوت. */
async function captureLoopbackOnly() {
  try {
    await api.prepareCapture({ sourceId: '', systemAudio: true });
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    const audioTracks = stream.getAudioTracks();
    stream.getVideoTracks().forEach((t) => t.stop());
    if (audioTracks.length) return new MediaStream(audioTracks);
    stream.getTracks().forEach((t) => t.stop());
  } catch (err) {
    console.warn('[nexora] loopback-only failed:', err);
  }
  return await tryLoopbackAudioLegacy();
}

/* ---- مزامنة التدفقات في وضع الخمول ---- */
async function syncIdleStreams() {
  if (state.rec || state.starting) return;
  const mode = state.mode;
  const overlayOn = !!activeSettings().webcamOverlay;

  // الكاميرا
  const needCam = mode === 'webcam' || ((mode === 'screen' || mode === 'region') && overlayOn);
  if (needCam) {
    if (!state.camStream || !state.camStream.active) {
      try { await ensureCamStream(); } catch { /* toast تم إظهاره */ }
    }
  } else {
    stopCamStream();
    state.camError = '';
  }

  if (state.rec || state.starting) return;

  // الميكروفون
  if (state.settings.mic) {
    if (!state.micStream || !state.micStream.active) {
      try { await ensureMicStream(); } catch { /* toast تم إظهاره */ }
    }
  } else {
    stopMicStream();
    state.micError = '';
    updateTogglesUI();
  }

  if (state.rec || state.starting) return;

  // معاينة الشاشة
  if (mode === 'screen' || mode === 'region') {
    await ensureScreenPreview();
  } else {
    stopScreenPreview();
  }
  updatePreviewChips();
}

/* =========================================================================
 *  الأوضاع والمنطقة المخصصة
 * ========================================================================= */
function setMode(mode) {
  if (state.rec || state.starting || state.stopping) return;
  if (!['screen', 'region', 'webcam', 'audio'].includes(mode)) return;
  state.mode = mode;
  document.body.dataset.mode = mode;
  el.modeBtns.forEach((b) => {
    const active = b.dataset.mode === mode;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  updatePreviewChips();
  syncIdleStreams();
}

function defaultRegion() {
  return { x: 0.15, y: 0.15, w: 0.7, h: 0.7 };
}

function getRegionRect() {
  const r = state.region || defaultRegion();
  const w = clamp(Number(r.w) || 0.7, 0.05, 1);
  const h = clamp(Number(r.h) || 0.7, 0.05, 1);
  const x = clamp(Number(r.x) || 0, 0, 1 - w);
  const y = clamp(Number(r.y) || 0, 0, 1 - h);
  return { x, y, w, h };
}

function canvasPoint(e) {
  const rect = el.canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return { x: 0, y: 0 };
  return {
    x: clamp((e.clientX - rect.left) / rect.width, 0, 1),
    y: clamp((e.clientY - rect.top) / rect.height, 0, 1)
  };
}

/** إحداثيات المؤشر داخل bitmap الـ canvas (بالبكسل). */
function canvasPixel(e) {
  const rect = el.canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return { x: 0, y: 0 };
  return {
    x: ((e.clientX - rect.left) / rect.width) * el.canvas.width,
    y: ((e.clientY - rect.top) / rect.height) * el.canvas.height
  };
}

/** إطار الفيس كام المرجعي داخل الـ canvas للمعاينة الحالية (شاشة كاملة أو منطقة). */
function pipFramePx() {
  const W = el.canvas.width;
  const H = el.canvas.height;
  if (state.mode === 'region') {
    const r = getRegionRect();
    return { x: r.x * W, y: r.y * H, w: r.w * W, h: r.h * H };
  }
  return { x: 0, y: 0, w: W, h: H };
}

function onCanvasPointerDown(e) {
  if (state.rec || state.starting || state.counting) return;
  if (e.button !== undefined && e.button !== 0) return;

  // 1) السحب الحر للفيس كام (عند تفعيل الموضع الحر)
  const as = activeSettings();
  const box = state.lastPipBox;
  if (box && as.webcamOverlay && as.camPosition === 'free' && state.mode !== 'webcam') {
    const p = canvasPixel(e);
    const pad = 6;
    if (p.x >= box.x - pad && p.x <= box.x + box.w + pad && p.y >= box.y - pad && p.y <= box.y + box.h + pad) {
      e.preventDefault();
      try { el.canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      state.camDrag = { dx: p.x - box.x, dy: p.y - box.y, w: box.w, h: box.h };
      el.canvas.style.cursor = 'grabbing';
      return;
    }
  }

  // 2) تحديد المنطقة المخصصة
  if (state.mode !== 'region') return;
  e.preventDefault();
  try { el.canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  const p = canvasPoint(e);
  state.regionDrag = { x0: p.x, y0: p.y, active: true };
}

function onCanvasPointerMove(e) {
  // سحب الفيس كام الحر
  const cd = state.camDrag;
  if (cd) {
    if (state.rec || state.starting) { state.camDrag = null; return; }
    const p = canvasPixel(e);
    const fr = pipFramePx();
    let nx = p.x - cd.dx;
    let ny = p.y - cd.dy;
    nx = clamp(nx, fr.x, Math.max(fr.x, fr.x + fr.w - cd.w));
    ny = clamp(ny, fr.y, Math.max(fr.y, fr.y + fr.h - cd.h));
    const cx = (nx + cd.w / 2 - fr.x) / fr.w;
    const cy = (ny + cd.h / 2 - fr.y) / fr.h;
    const as = activeSettings();
    as.camFreeX = clamp(cx, 0, 1);
    as.camFreeY = clamp(cy, 0, 1);
    return;
  }

  const d = state.regionDrag;
  if (!d || !d.active) return;
  const p = canvasPoint(e);
  const x = Math.min(d.x0, p.x);
  const y = Math.min(d.y0, p.y);
  const w = Math.abs(p.x - d.x0);
  const h = Math.abs(p.y - d.y0);
  if (w > 0.02 && h > 0.02) state.region = { x, y, w, h };
}

function onCanvasPointerUp() {
  // إنهاء سحب الفيس كام
  if (state.camDrag) {
    state.camDrag = null;
    el.canvas.style.cursor = '';
    const as = activeSettings();
    updateSettings({ camFreeX: as.camFreeX, camFreeY: as.camFreeY });
    refreshDraftCameraLabels();
    return;
  }

  const d = state.regionDrag;
  if (!d) return;
  state.regionDrag = null;
  const r = state.region;
  if (!r || r.w < 0.08 || r.h < 0.08) {
    state.region = defaultRegion();
    toast(T('المنطقة صغيرة جداً — تمت إعادة الضبط'), 'info', { duration: 2200 });
  } else {
    state.region = getRegionRect();
  }
  updateSettings({ region: state.region });
}

function onCanvasDblClick() {
  if (state.mode !== 'region' || state.rec) return;
  state.region = defaultRegion();
  updateSettings({ region: state.region });
}

/* =========================================================================
 *  الرسم على Canvas (المعاينة + الدمج + الفيس كام)
 * ========================================================================= */
function ensureCanvasSize(canvas, W, H) {
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** رسم فيديو داخل مستطيل بنمط object-fit: cover. */
function drawCover(ctx, media, tw, th, dx, dy) {
  const sw = media.videoWidth;
  const sh = media.videoHeight;
  if (!sw || !sh) return;
  const sAspect = sw / sh;
  const tAspect = tw / th;
  let cw, ch, sx, sy;
  if (sAspect > tAspect) {
    ch = sh;
    cw = sh * tAspect;
    sx = (sw - cw) / 2;
    sy = 0;
  } else {
    cw = sw;
    ch = sw / tAspect;
    sx = 0;
    sy = (sh - ch) / 2;
  }
  ctx.drawImage(media, sx, sy, cw, ch, dx, dy, tw, th);
}

function pipOptions() {
  return {
    position: state.settings.webcamPosition,
    shape: state.settings.webcamShape,
    size: state.settings.webcamSize
  };
}

/** دمج الفيس كام فوق إطار الفيديو (fr = مستطيل الإطار الهدف داخل الـ canvas). */
function drawPip(ctx, fr, video, opts) {
  if (!video || video.readyState < 2 || !video.videoWidth) return;
  const pct = clamp(Number(opts.size) || 20, 8, 45) / 100;
  const margin = Math.max(4, Math.round(fr.w * 0.022));
  const boxW = Math.max(24, Math.round(fr.w * pct));
  const isCircle = opts.shape === 'circle';
  const camAr = video.videoWidth / video.videoHeight;

  let pipW = boxW;
  let pipH = isCircle ? boxW : Math.max(2, Math.round(boxW / camAr));
  const maxW = fr.w - margin * 2;
  const maxH = fr.h - margin * 2;
  if (pipW > maxW) {
    pipW = maxW;
    pipH = isCircle ? pipW : Math.max(2, Math.round(pipW / camAr));
  }
  if (pipH > maxH) {
    pipH = maxH;
    pipW = isCircle ? pipH : Math.max(2, Math.round(pipH * camAr));
  }
  if (pipW < 8 || pipH < 8) return;

  const pos = opts.position || 'br';
  const isLeft = pos.includes('l');
  const isTop = pos.includes('t');
  const x = isLeft ? fr.x + margin : fr.x + fr.w - margin - pipW;
  const y = isTop ? fr.y + margin : fr.y + fr.h - margin - pipH;
  const cx = x + pipW / 2;
  const cy = y + pipH / 2;
  const shadowBlur = Math.max(6, fr.w * 0.012);

  ctx.save();
  if (isCircle) {
    const r = Math.min(pipW, pipH) / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, .45)';
    ctx.shadowBlur = shadowBlur;
    ctx.shadowOffsetY = Math.max(1, shadowBlur * 0.2);
    ctx.fillStyle = '#0c1119';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    drawCover(ctx, video, 2 * r, 2 * r, cx - r, cy - r);
    ctx.restore();
    ctx.lineWidth = Math.max(2, r * 0.055);
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.2, r * 0.03);
    ctx.strokeStyle = '#f5c241';
    ctx.beginPath();
    ctx.arc(cx, cy, r + Math.max(1, r * 0.08), 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const radius = Math.max(5, Math.min(pipW, pipH) * 0.085);
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, .45)';
    ctx.shadowBlur = shadowBlur;
    ctx.shadowOffsetY = Math.max(1, shadowBlur * 0.2);
    ctx.fillStyle = '#0c1119';
    roundRectPath(ctx, x, y, pipW, pipH, radius);
    ctx.fill();
    ctx.restore();
    ctx.save();
    roundRectPath(ctx, x, y, pipW, pipH, radius);
    ctx.clip();
    drawCover(ctx, video, pipW, pipH, x, y);
    ctx.restore();
    ctx.lineWidth = Math.max(2, fr.w * 0.0022);
    ctx.strokeStyle = 'rgba(255, 255, 255, .95)';
    roundRectPath(ctx, x, y, pipW, pipH, radius);
    ctx.stroke();
    ctx.lineWidth = Math.max(1, fr.w * 0.0012);
    ctx.strokeStyle = 'rgba(245, 194, 65, .95)';
    roundRectPath(ctx, x - 2, y - 2, pipW + 4, pipH + 4, radius + 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlaceholder(ctx, W, H, text) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#131b2a');
  g.addColorStop(1, '#0a0f17');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, .38)';
  ctx.lineWidth = Math.max(3, W * 0.004);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const cx = W / 2;
  const cy = H / 2 - H * 0.05;
  const mw = W * 0.13;
  const mh = mw * 0.62;
  ctx.strokeRect(cx - mw / 2, cy - mh / 2, mw, mh);
  ctx.beginPath();
  ctx.moveTo(cx - mw * 0.18, cy + mh / 2 + mh * 0.26);
  ctx.lineTo(cx + mw * 0.18, cy + mh / 2 + mh * 0.26);
  ctx.moveTo(cx, cy + mh / 2);
  ctx.lineTo(cx, cy + mh / 2 + mh * 0.26);
  ctx.stroke();

  ctx.fillStyle = '#93a1b5';
  ctx.font = `600 ${Math.round(H * 0.036)}px "Segoe UI", Tahoma, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + mh / 2 + mh * 0.95);
  ctx.restore();
}

function drawRegionChrome(ctx, rx, ry, rw, rh, srcW, srcH) {
  ctx.save();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(8, 12, 20, .55)';
  ctx.strokeRect(rx - 1.5, ry - 1.5, rw + 3, rh + 3);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#f5c241';
  ctx.strokeRect(rx, ry, rw, rh);

  const hs = 12;
  const pts = [[rx, ry], [rx + rw, ry], [rx, ry + rh], [rx + rw, ry + rh]];
  for (const [px, py] of pts) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#f5c241';
    ctx.lineWidth = 2;
    roundRectPath(ctx, px - hs / 2, py - hs / 2, hs, hs, 3);
    ctx.fill();
    ctx.stroke();
  }

  const label = `${Math.round(srcW)} × ${Math.round(srcH)}`;
  ctx.font = '700 14px "Segoe UI", Tahoma, sans-serif';
  const tw = ctx.measureText(label).width;
  const chipW = tw + 18;
  const chipH = 26;
  const cxp = clamp(rx + 8, 4, Math.max(4, ctx.canvas.width - chipW - 4));
  const cyp = clamp(ry + 8, 4, Math.max(4, ctx.canvas.height - chipH - 4));
  ctx.fillStyle = 'rgba(10, 15, 24, .82)';
  roundRectPath(ctx, cxp, cyp, chipW, chipH, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cxp + 9, cyp + chipH / 2 + 0.5);
  ctx.restore();
}

/* ---- مشهد الصوت (وضع «صوت فقط») ---- */
const SPEC_BARS = 42;
const specVals = new Float32Array(SPEC_BARS);

function getSpectrumData(rec) {
  let an = null;
  let buf = null;
  if (rec && rec.analyser) {
    an = rec.analyser;
    buf = rec.freqBuf;
  } else if (state.micAnalyser) {
    an = state.micAnalyser;
    if (!state.micFreqBuf || state.micFreqBuf.length !== an.frequencyBinCount) {
      state.micFreqBuf = new Uint8Array(an.frequencyBinCount);
    }
    buf = state.micFreqBuf;
  }
  if (!an || !buf) return null;
  an.getByteFrequencyData(buf);
  let mx = 0;
  for (let i = 0; i < buf.length; i++) if (buf[i] > mx) mx = buf[i];
  if (mx < 6) return null;
  return buf;
}

function audioSourceSummary() {
  const parts = [];
  if (state.settings.mic) parts.push(T('الميكروفون'));
  if (state.settings.systemAudio) parts.push(T('صوت النظام'));
  return parts.length ? T('المصادر: ') + parts.join(' + ') : T('لا يوجد مصدر صوت مفعّل — فعّل الميكروفون أو صوت النظام');
}

function drawAudioScene(ctx, W, H, ts, rec) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  if (rec) {
    g.addColorStop(0, '#1c1024');
    g.addColorStop(0.5, '#12101f');
    g.addColorStop(1, '#0b0d16');
  } else {
    g.addColorStop(0, '#111a2a');
    g.addColorStop(1, '#0a0e16');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const rg = ctx.createRadialGradient(W / 2, H * 0.44, 10, W / 2, H * 0.44, W * 0.36);
  rg.addColorStop(0, rec ? 'rgba(245, 194, 65, .28)' : 'rgba(47, 124, 246, .16)');
  rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);

  const data = getSpectrumData(rec);
  const barAreaW = W * 0.62;
  const x0 = (W - barAreaW) / 2;
  const step = barAreaW / SPEC_BARS;
  const bw = step * 0.58;
  const baseY = H * 0.58;
  const maxH = H * 0.27;

  for (let i = 0; i < SPEC_BARS; i++) {
    let target;
    if (data) {
      const idx = Math.floor((i / SPEC_BARS) * data.length * 0.7);
      target = Math.pow(data[idx] / 255, 1.2);
    } else {
      target = 0.14 + 0.11 * Math.sin(ts / 520 + i * 0.55) + 0.06 * Math.sin(ts / 240 + i * 1.3);
    }
    if (rec) target = Math.max(target, 0.04 + 0.035 * Math.abs(Math.sin(ts / 600 + i * 0.8)));
    target = clamp(target, 0.02, 1);
    specVals[i] += (target - specVals[i]) * 0.24;
    const bh = Math.max(4, specVals[i] * maxH);
    const bx = x0 + i * step + (step - bw) / 2;
    const grad = ctx.createLinearGradient(0, baseY - bh, 0, baseY);
    if (rec) {
      grad.addColorStop(0, '#ffe08a');
      grad.addColorStop(1, '#e7b443');
    } else {
      grad.addColorStop(0, '#7cc0ff');
      grad.addColorStop(1, '#2f7cf6');
    }
    ctx.fillStyle = grad;
    roundRectPath(ctx, bx, baseY - bh, bw, bh, bw / 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(255, 255, 255, .14)';
  ctx.fillRect(x0, baseY + 7, barAreaW, Math.max(1, H * 0.002));

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#eef2f8';
  ctx.font = `800 ${Math.round(H * 0.052)}px "Segoe UI", Tahoma, sans-serif`;
  ctx.fillText(rec ? T('جاري تسجيل الصوت…') : T('جاهز لتسجيل الصوت'), W / 2, H * 0.76);
  ctx.fillStyle = '#93a1b5';
  ctx.font = `600 ${Math.round(H * 0.028)}px "Segoe UI", Tahoma, sans-serif`;
  ctx.fillText(audioSourceSummary(), W / 2, H * 0.76 + H * 0.07);
  ctx.restore();
}

function setMeterUI(level) {
  const lv = Math.max(0, Math.min(1, level));
  if (el.micMeter) el.micMeter.style.transform = `scaleX(${lv.toFixed(3)})`;
  if (el.setMicMeter) el.setMicMeter.style.transform = `scaleX(${lv.toFixed(3)})`;
}

function updateMicMeter() {
  const an = state.micAnalyser;
  if (!an || !state.settings.mic || !state.micTimeBuf) {
    if (state.micLevel !== 0) {
      state.micLevel = Math.max(0, state.micLevel - 0.12);
      setMeterUI(state.micLevel);
    }
    return;
  }
  an.getByteTimeDomainData(state.micTimeBuf);
  let sum = 0;
  const buf = state.micTimeBuf;
  for (let i = 0; i < buf.length; i++) {
    const v = (buf[i] - 128) / 128;
    sum += v * v;
  }
  const rms = Math.sqrt(sum / buf.length);
  const pct = Math.min(1, rms * 3.4);
  state.micLevel += (pct - state.micLevel) * 0.35;
  setMeterUI(state.micLevel);
}

/* =========================================================================
 *  مؤشر الماوس وإبراز النقرات (4.3)
 * ========================================================================= */
function screenToSourceUV(cx, cy, src) {
  if (!src || src.type !== 'screen') return null;
  const disp = (state.sources.displays || []).find((d) => d.id === src.displayId);
  if (!disp || !disp.bounds) return null;
  const b = disp.bounds;
  const u = (cx - b.x) / b.width;
  const v = (cy - b.y) / b.height;
  if (u < -0.05 || u > 1.05 || v < -0.05 || v > 1.05) return null;
  return { u, v };
}

function drawCursorArrow(ctx, x, y, scale) {
  const k = Math.max(0.7, scale);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 17);
  ctx.lineTo(4.6, 13.2);
  ctx.lineTo(7.6, 20.4);
  ctx.lineTo(10.5, 19.1);
  ctx.lineTo(7.5, 12.1);
  ctx.lineTo(13.4, 12.1);
  ctx.closePath();
  ctx.shadowColor = 'rgba(0,0,0,.5)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 1.5;
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#111318';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

/** رسم طبقة الماوس (المؤشر + دوائر النقر) عبر دالة تحويل uv→[x,y]. */
function drawMouseLayer(ctx, mapFn, scale, time, cfg) {
  const s = cfg || state.settings;
  const now = time || performance.now();
  const clickSize = Math.min(2, Math.max(0.5, Number(s.clickSize) || 1));
  const clickDur = Math.min(1500, Math.max(200, Number(s.clickDuration) || 520));
  if (s.clickHighlight) {
    state.clickRings = state.clickRings.filter((r) => now - r.t0 < clickDur);
    for (const ring of state.clickRings) {
      const pt = mapFn(ring.u, ring.v);
      if (!pt) continue;
      const age = Math.max(0, (now - ring.t0) / clickDur);
      const rScale = (scale || 1) * clickSize;
      ctx.save();
      ctx.globalAlpha = (1 - age) * 0.92;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = Math.max(1.5, 5 * rScale * (1 - age * 0.5));
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], (10 + 46 * age) * rScale, 0, Math.PI * 2);
      ctx.stroke();
      if (age < 0.35) {
        ctx.globalAlpha = 0.32 * (1 - age / 0.35);
        ctx.fillStyle = ring.color;
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], 12 * rScale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  if (s.showCursor && state.mouse.has) {
    const uv = screenToSourceUV(state.mouse.x, state.mouse.y, getSelectedSource());
    if (uv) {
      const pt = mapFn(uv.u, uv.v);
      if (pt) {
        if (s.cursorHighlight) {
          const rScale = scale || 1;
          ctx.save();
          ctx.globalAlpha = 0.26;
          ctx.fillStyle = s.clickColor || '#f5c241';
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], 30 * rScale, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        drawCursorArrow(ctx, pt[0], pt[1], scale || 1);
      }
    }
  }
}

/* =========================================================================
 *  حلقة الرسم: المعاينة الحية (خمول) + إطارات التسجيل
 * ========================================================================= */
function drawIdleFrame(ts) {
  const canvas = el.canvas;
  const ctx = previewCtx;
  const mode = state.mode;
  const t = ts || performance.now();

  if (mode === 'audio') {
    ensureCanvasSize(canvas, 1280, 720);
    drawAudioScene(ctx, canvas.width, canvas.height, t, null);
    return;
  }

  const isCam = mode === 'webcam';
  const video = isCam ? el.camVideo : el.screenVideo;
  const ready = video.readyState >= 2 && video.videoWidth > 0;

  let W = 1280;
  let H = 720;
  const pq = state.settings.previewQuality || 'normal';
  const prevBaseW = pq === 'low' ? 960 : pq === 'high' ? 1600 : 1280;
  const prevMaxH = pq === 'low' ? 640 : pq === 'high' ? 1000 : 900;
  W = prevBaseW;
  H = even(prevBaseW * 9 / 16);
  if (ready) {
    const ar = video.videoWidth / video.videoHeight;
    H = even(prevBaseW / ar);
    if (H > prevMaxH) { H = prevMaxH; W = even(prevMaxH * ar); }
  }
  ensureCanvasSize(canvas, W, H);

  if (!ready) {
    let msg;
    if (isCam) msg = state.camError ? T('الكاميرا غير متاحة — تحقق من توصيلها') : T('جاري تشغيل الكاميرا…');
    else msg = state.screenError ? T('تعذر التقاط المصدر — جرّب تحديث المصادر') : T('جاري تحضير المعاينة…');
    drawPlaceholder(ctx, W, H, msg);
    state.lastPipBox = null;
    return;
  }

  const as = activeSettings();

  if (isCam) {
    // وضع كاميرا الويب فقط: تطبيق العكس الأفقي إن كان مفعلاً
    if (as.camMirror) {
      ctx.save();
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, W, H);
      ctx.restore();
    } else {
      ctx.drawImage(video, 0, 0, W, H);
    }
    return;
  }

  ctx.drawImage(video, 0, 0, W, H);
  const camOpts = activeCamOpts();
  const camOn = !!as.webcamOverlay && camReady();

  if (mode === 'region') {
    const r = getRegionRect();
    const rx = r.x * W;
    const ry = r.y * H;
    const rw = r.w * W;
    const rh = r.h * H;
    ctx.fillStyle = 'rgba(5, 9, 16, .62)';
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(
      video,
      r.x * video.videoWidth, r.y * video.videoHeight, r.w * video.videoWidth, r.h * video.videoHeight,
      rx, ry, rw, rh
    );
    // الفيس كام داخل إطار المنطقة (نفس ما سيُسجَّل تماماً)
    if (camOn) {
      state.lastPipBox = nxDrawPip(ctx, rw, rh, el.camVideo, camOpts, t, rx, ry);
    } else {
      state.lastPipBox = null;
    }
    // طبقة الماوس داخل المنطقة (معاينة مطابقة للتسجيل)
    drawMouseLayer(ctx, (u, v) => {
      if (u < r.x || u > r.x + r.w || v < r.y || v > r.y + r.h) return null;
      return [rx + ((u - r.x) / r.w) * rw, ry + ((v - r.y) / r.h) * rh];
    }, W / 1920, t);
    drawRegionChrome(ctx, rx, ry, rw, rh, r.w * video.videoWidth, r.h * video.videoHeight);
  } else {
    if (camOn) {
      state.lastPipBox = nxDrawPip(ctx, W, H, el.camVideo, camOpts, t, 0, 0);
    } else {
      state.lastPipBox = null;
    }
    drawMouseLayer(ctx, (u, v) => [u * W, v * H], W / 1920, t);
  }
}

/** رسم إطار تسجيل كامل (بدون أي عناصر واجهة) داخل ctx بأبعاد W×H. */
function drawRecFrameTo(ctx, rec, W, H, time) {
  const srcVideo = rec.mode === 'webcam' ? el.camVideo : el.screenVideo;
  if (!srcVideo || srcVideo.readyState < 2) return;
  const t = time || performance.now();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const s = state.settings;

  if (rec.mode === 'webcam') {
    if (s.camMirror) {
      ctx.save();
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(srcVideo, 0, 0, W, H);
      ctx.restore();
    } else {
      ctx.drawImage(srcVideo, 0, 0, W, H);
    }
    return;
  }

  ctx.drawImage(srcVideo, rec.cropX, rec.cropY, rec.cropW, rec.cropH, 0, 0, W, H);

  if (rec.pipEnabled && camReady()) {
    nxDrawPip(ctx, W, H, el.camVideo, savedCamOpts(), t, 0, 0);
  }

  // طبقة الماوس داخل الفيديو المسجل
  const srcW = rec.srcW || srcVideo.videoWidth || 1;
  const srcH = rec.srcH || srcVideo.videoHeight || 1;
  drawMouseLayer(ctx, (u, v) => {
    const px = u * srcW;
    const py = v * srcH;
    const cx = ((px - rec.cropX) / rec.cropW) * W;
    const cy = ((py - rec.cropY) / rec.cropH) * H;
    if (cx < -2 || cy < -2 || cx > W + 2 || cy > H + 2) return null;
    return [cx, cy];
  }, W / 1920, t, s);
}

function drawRecFrame(rec) {
  if (!rec) return;
  drawRecFrameTo(previewCtx, rec, previewCanvasSize().w, previewCanvasSize().h);
}

function previewCanvasSize() {
  return { w: el.canvas.width, h: el.canvas.height };
}

function drawAudioRecFrame(rec) {
  ensureCanvasSize(el.canvas, 1280, 720);
  drawAudioScene(previewCtx, 1280, 720, performance.now(), rec);
}

/** معاينة الكاميرا الحية داخل تبويب الكاميرا في الإعدادات (تتحدث فوراً مع المسودة). */
function drawSettingsLivePreview(ts) {
  if (!state.settingsOpen || !state.draft || !liveCamCtx) return;
  if (state.settingsTab !== 'camera') return;
  const W = el.camLiveCanvas.width;
  const H = el.camLiveCanvas.height;
  const bg = liveCamCtx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#121b2c');
  bg.addColorStop(1, '#0a0e16');
  liveCamCtx.fillStyle = bg;
  liveCamCtx.fillRect(0, 0, W, H);
  const o = activeCamOpts();
  const opts = { ...o, size: 52, position: 'free', freeX: 0.5, freeY: 0.5 };
  nxDrawPip(liveCamCtx, W, H, el.camVideo, opts, ts || performance.now(), 0, 0);
}

/* ---- مؤقّت التسجيل ---- */
function currentElapsedMs() {
  const r = state.rec;
  if (!r) return 0;
  return r.paused ? r.baseMs : r.baseMs + (performance.now() - r.runStart);
}

let lastTimerText = '';
function updateTimerUI() {
  const text = fmtClock(currentElapsedMs());
  if (text !== lastTimerText) {
    lastTimerText = text;
    el.floatTimer.textContent = text;
    el.pvRecTime.textContent = text;
  }
}

/* ---- اختيار صيغة التسجيل ---- */
const NX_MP4_CANDIDATES = [
  { mime: 'video/mp4;codecs=avc1.640033,mp4a.40.2', ext: 'mp4' },
  { mime: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
  { mime: 'video/mp4', ext: 'mp4' }
];
const NX_WEBM_CANDIDATES = [
  { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
  { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
  { mime: 'video/webm', ext: 'webm' }
];
const _videoMimeCache = {};

function firstSupported(candidates) {
  for (const c of candidates) {
    try {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported(c.mime)) return c;
    } catch { /* ignore */ }
  }
  return null;
}

function pickVideoMime(pref) {
  const p = pref || state.settings.saveFormat || 'auto';
  const key = p;
  if (_videoMimeCache[key]) return _videoMimeCache[key];
  let chosen = null;
  if (p === 'mp4') chosen = firstSupported(NX_MP4_CANDIDATES);
  else if (p === 'webm') chosen = firstSupported(NX_WEBM_CANDIDATES);
  if (!chosen) chosen = firstSupported(NX_MP4_CANDIDATES) || firstSupported(NX_WEBM_CANDIDATES);
  if (!chosen && p === 'webm') chosen = { mime: '', ext: 'webm' };
  if (!chosen) chosen = { mime: '', ext: 'webm' };
  _videoMimeCache[key] = chosen;
  return chosen;
}

let cachedAudioMime = null;
function pickAudioMime() {
  if (cachedAudioMime) return cachedAudioMime;
  const candidates = [
    { mime: 'audio/mp4;codecs=mp4a.40.2', ext: 'm4a' },
    { mime: 'audio/mp4', ext: 'm4a' },
    { mime: 'audio/webm;codecs=opus', ext: 'webm' },
    { mime: 'audio/ogg;codecs=opus', ext: 'ogg' },
    { mime: 'audio/webm', ext: 'webm' }
  ];
  for (const c of candidates) {
    try {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported(c.mime)) {
        cachedAudioMime = c;
        return c;
      }
    } catch { /* ignore */ }
  }
  cachedAudioMime = { mime: '', ext: 'webm' };
  return cachedAudioMime;
}

/* ---- الحلقة الرئيسية ---- */
function masterLoop(ts) {
  requestAnimationFrame(masterLoop);
  updateMicMeter();
  const now = ts || performance.now();
  if (state.rec) {
    updateTimerUI();
    const r = state.rec;
    // الإيقاف التلقائي بعد المدة المحددة
    if (r.autoStopMs > 0 && !r.autoStopFired && !state.stopping && currentElapsedMs() >= r.autoStopMs) {
      r.autoStopFired = true;
      toast(T('تم الوصول إلى المدة المحددة — جارٍ إنهاء التسجيل'), 'info');
      stopRecording().catch(() => {});
    }
  } else if (!state.starting) {
    const pf = Math.min(60, Math.max(15, Number(state.settings.previewFps) || 60));
    const lastIdle = state._lastIdleDraw || 0;
    if (!lastIdle || now - lastIdle >= (1000 / pf) - 1) {
      state._lastIdleDraw = now;
      drawIdleFrame(now);
    }
    drawSettingsLivePreview(now);
  }
}

/* =========================================================================
 *  واجهة حالة التسجيل
 * ========================================================================= */
function setRecordingUI(on) {
  document.body.classList.toggle('recording', on);
  if (!on) {
    document.body.classList.remove('paused');
    document.body.classList.remove('mic-muted');
  }
  el.deck.classList.toggle('locked', on);
  el.floatBar.classList.toggle('visible', on);
  el.floatBar.setAttribute('aria-hidden', on ? 'false' : 'true');
  el.pvRecChip.hidden = !on;
  el.pvPausedChip.hidden = true;
  el.recBtn.title = on ? T('إيقاف التسجيل') : T('بدء التسجيل');
  el.recBtn.setAttribute('aria-label', el.recBtn.title);
  el.recHint.textContent = on ? T('جاري التسجيل — انقر للإيقاف') : T('انقر للبدء');
  document.title = on ? T('● NEXORA — جاري التسجيل') : T('NEXORA — مسجّل الشاشة');
  if (on) {
    lastTimerText = '';
    el.floatTimer.textContent = '00:00:00';
    el.pvRecTime.textContent = '00:00:00';
  }
  updateFloatButtons();
}

function updateFloatButtons() {
  const rec = state.rec;
  const on = !!rec && state.recording;
  el.btnFloatMic.disabled = !on || !rec.hasMic;
  el.btnFloatMic.title = on && !rec.hasMic ? T('الميكروفون غير مفعّل في هذا التسجيل') : T('كتم / تشغيل الميكروفون');
  const camToggleOff = !rec || rec.mode === 'audio' || rec.mode === 'webcam';
  el.btnFloatCam.disabled = !on || camToggleOff;
  el.btnFloatCam.classList.toggle('active', !!(on && rec.pipEnabled));
  el.btnFloatCam.title = rec && rec.mode === 'webcam'
    ? T('طبقة الكاميرا غير مطبقة في وضع الكاميرا فقط')
    : T('طبقة الكاميرا فوق الشاشة');
  document.body.classList.toggle('mic-muted', !!(on && rec.hasMic && rec.micMuted));
}

function updatePausedUI() {
  const paused = !!(state.rec && state.paused);
  document.body.classList.toggle('paused', paused);
  el.pvPausedChip.hidden = !(paused && state.recording);
  el.fbPausedLabel.hidden = !paused;
  el.btnFloatPause.title = paused ? T('استئناف التسجيل') : T('إيقاف مؤقت');
  el.btnFloatPause.setAttribute('aria-label', el.btnFloatPause.title);
}

/* =========================================================================
 *  نافذة الكاميرا العائمة أثناء التسجيل (تبقى أمام المستخدم والتطبيق في الخلفية)
 * ========================================================================= */
function overlayConfigFromSettings() {
  const s = state.settings;
  return {
    lang: s.language === 'en' ? 'en' : 'ar',
    shape: s.camShape,
    frame: s.camFrame,
    thickness: s.camThickness,
    glow: s.camGlow,
    opacity: s.camOpacity,
    mirror: !!s.camMirror,
    deviceId: s.camDeviceId || '',
    quality: s.camQuality || 'auto',
    color1: s.camFrameColor1 || '#f5c241',
    color2: s.camFrameColor2 || '#f4a261',
    position: s.camPosition,
    freeX: s.camFreeX,
    freeY: s.camFreeY,
    size: s.camSize
  };
}

function overlayActive() {
  return !!(window.nexora && api.camOverlay && state.rec && state.rec.overlayShown);
}

function sendOverlayState() {
  if (!overlayActive()) return;
  const rec = state.rec;
  try {
    api.camOverlay.state({
      recording: !!state.recording,
      paused: !!state.paused,
      elapsedMs: currentElapsedMs(),
      at: Date.now(),
      hasMic: !!rec.hasMic,
      muted: !!rec.micMuted,
      mode: rec.mode,
      pipEnabled: !!rec.pipEnabled
    });
  } catch { /* ignore */ }
}

async function startFloatCamOverlayIfNeeded() {
  const rec = state.rec;
  if (!rec) return;
  if (state.settings.floatCamOnRecord === false) return;
  if (rec.mode === 'audio') return;
  if (!(rec.mode === 'webcam' || rec.pipEnabled)) return;
  try {
    rec.overlayShown = true;
    await api.camOverlay.show({
      config: overlayConfigFromSettings(),
      state: {
        recording: true, paused: false, elapsedMs: 0, at: Date.now(),
        hasMic: !!rec.hasMic, muted: !!rec.micMuted, mode: rec.mode, pipEnabled: !!rec.pipEnabled
      }
    });
    state.mainHiddenForRec = true;
    try { api.window.hideToBackground(); } catch { /* ignore */ }
    sendOverlayState();
  } catch (err) {
    console.warn('[nexora] overlay show:', err);
    rec.overlayShown = false;
  }
}

function endFloatCamOverlay(recArg) {
  const rec = recArg || state.rec;
  if (rec && rec.overlayShown) {
    rec.overlayShown = false;
    try { api.camOverlay.hide(); } catch { /* ignore */ }
  }
  if (state.mainHiddenForRec) {
    state.mainHiddenForRec = false;
    try { api.window.show(); } catch { /* ignore */ }
  }
}

function syncOverlayTick() {
  const rec = state.rec;
  if (!rec || !state.recording) return;
  sendOverlayState();
  if (rec.autoStopMs > 0 && !rec.autoStopFired && !state.stopping && currentElapsedMs() >= rec.autoStopMs) {
    rec.autoStopFired = true;
    toast(T('تم الوصول إلى المدة المحددة — جارٍ إنهاء التسجيل'), 'info');
    stopRecording().catch(() => {});
  }
}

/* =========================================================================
 *  التسجيل: البدء / الإيقاف المؤقت / الإنهاء / الحفظ
 * ========================================================================= */
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    try {
      const fr = new FileReader();
      fr.onload = () => {
        const s = String(fr.result || '');
        // نوع الـ Blob قد يحتوي فواصل داخل codecs (مثل avc1,mp4a) لذا نبحث عن نهاية الترويسة تحديداً
        const marker = ';base64,';
        const i = s.indexOf(marker);
        resolve(i >= 0 ? s.slice(i + marker.length) : '');
      };
      fr.onerror = () => reject(fr.error || new Error('FileReader error'));
      fr.readAsDataURL(blob);
    } catch (err) {
      reject(err);
    }
  });
}

function beginRecorder(rec, outStream, options) {
  return new Promise((resolve, reject) => {
    try {
      const recorder = new MediaRecorder(outStream, options);
      rec.recorder = recorder;
      rec.stopPromise = new Promise((res) => { rec.stopResolve = res; });
      recorder.ondataavailable = (ev) => {
        const blob = ev.data;
        if (!blob || !blob.size) return;
        rec.chunksQueue = rec.chunksQueue
          .then(async () => {
            // تُرسل البيانات كـ Base64 لأن contextBridge لا يمرّر المصفوفات الثنائية بأمان
            const b64 = await blobToBase64(blob);
            if (b64) await api.recChunk(rec.tempId, b64);
          })
          .catch((err) => { rec.chunkError = rec.chunkError || err; });
      };
      recorder.onerror = (ev) => {
        const e = ev && ev.error ? ev.error : new Error('MediaRecorder error');
        rec.recError = e;
        toast(T('حدث خطأ أثناء التسجيل: ') + (e.message || String(e)), 'error');
        if (state.rec === rec && state.recording && !state.stopping) {
          stopRecording().catch(() => {});
        }
      };
      recorder.onstop = () => {
        if (rec.stopResolve) rec.stopResolve();
      };
      resolve(recorder);
    } catch (err) {
      reject(err);
    }
  });
}

function teardownRec(rec) {
  if (!rec) return;
  if (rec.drawTimer) { clearInterval(rec.drawTimer); rec.drawTimer = null; }
  if (rec.overlayTimer) { clearInterval(rec.overlayTimer); rec.overlayTimer = null; }
  try { if (rec.audioComp && rec.audioComp.recorder && rec.audioComp.recorder.state !== 'inactive') rec.audioComp.recorder.stop(); } catch { /* ignore */ }
  try { if (rec.canvasStream) rec.canvasStream.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
  try { if (rec.outStream) rec.outStream.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
  try { if (rec.dest) rec.dest.stream.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
  try { if (rec.screenStream) rec.screenStream.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
  try { if (rec.externalSysStream) rec.externalSysStream.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
  try { if (rec.micNode) rec.micNode.disconnect(); } catch { /* ignore */ }
  try { if (rec.sysNode) rec.sysNode.disconnect(); } catch { /* ignore */ }
  try { if (rec.mixNode) rec.mixNode.disconnect(); } catch { /* ignore */ }
  if (rec.audioCtx) {
    try { rec.audioCtx.close(); } catch { /* ignore */ }
  }
}

/** عدّاد تنازلي كبير وسط الشاشة قبل بدء التسجيل. يعيد true للمتابعة أو false للإلغاء. */
function runCountdown(n) {
  return new Promise((resolve) => {
    state.counting = true;
    const ov = el.countdownOverlay;
    const num = el.countdownNum;
    let left = n;
    const show = (v) => {
      num.textContent = String(v);
      num.classList.remove('tick');
      void num.offsetWidth;
      num.classList.add('tick');
    };
    ov.hidden = false;
    show(left);
    const finish = (ok) => {
      clearInterval(timer);
      ov.hidden = true;
      state.counting = false;
      ov.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      resolve(ok);
    };
    const onClick = () => finish(false);
    const onKey = (e) => { if (e.key === 'Escape') finish(false); };
    const timer = setInterval(() => {
      left -= 1;
      if (left <= 0) finish(true);
      else show(left);
    }, 1000);
    ov.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
  });
}

async function startRecording() {
  if (state.recording || state.starting || state.stopping || state.counting) return;

  // العدّاد التنازلي (إن كان مفعلاً)
  const cd = Number(state.settings.countdown) || 0;
  if (cd > 0) {
    const ok = await runCountdown(cd);
    if (!ok) return;
  }

  // تنبيه امتلاء القرص قبل البدء
  try {
    const info = await api.getDiskInfo();
    if (state.settings.diskAlert && info && info.total) {
      if (info.free < 100 * 1024 * 1024) {
        toast(T('مساحة القرص ممتلئة تقريباً — حرّر مساحة ثم أعد المحاولة'), 'error');
        return;
      }
      if (info.free < 600 * 1024 * 1024) {
        toast(T('تحذير: المساحة الحرة أقل من 600 ميغابايت'), 'info');
      }
    }
  } catch { /* تجاهل أخطاء قراءة القرص */ }

  state.starting = true;
  el.recHint.textContent = T('جاري التحضير…');
  try {
    if (state.mode === 'audio') {
      await startAudioRecording();
    } else {
      await startCanvasRecording(state.mode);
    }
  } catch (err) {
    console.error('[nexora] startRecording:', err);
    toast(T('تعذر بدء التسجيل: ') + errMessage(err), 'error');
    if (state.rec && !state.recording) { teardownRec(state.rec); state.rec = null; }
    state.recording = false;
    state.paused = false;
    setRecordingUI(false);
  } finally {
    state.starting = false;
    if (!state.recording) {
      el.recHint.textContent = T('انقر للبدء');
      el.deck.classList.remove('locked');
      if (state.mode === 'screen' || state.mode === 'region') {
        stopScreenPreview();
        ensureScreenPreview();
      }
    }
  }
}

async function startCanvasRecording(mode) {
  const fps = state.settings.fps === 60 ? 60 : 30;
  const q = QUALITY[state.settings.resolution] || QUALITY['1080p'];
  let screenStream = null;
  let externalSysStream = null;
  let audioCtx = null;
  let tempId = '';
  let rec = null;

  try {
    if (mode === 'screen' || mode === 'region') {
      const src = getSelectedSource();
      if (!src) throw new Error(T('لم يتم اختيار مصدر — افتح قائمة المصادر واضغط تحديث'));
      stopScreenPreview();
      screenStream = await captureDesktop({
        sourceId: src.id,
        wantAudio: !!state.settings.systemAudio,
        width: Math.round(q.h * 16 / 9),
        height: q.h,
        fps
      });
      await attachToVideo(el.screenVideo, screenStream);
      if (!el.screenVideo.videoWidth) throw new Error(T('المصدر المحدد لا يرسل صورة'));
      const vt = screenStream.getVideoTracks()[0];
      if (vt) {
        vt.addEventListener('ended', () => {
          if (state.rec && state.rec.screenStream === screenStream && !state.stopping) {
            toast(T('انتهى بث المصدر — سيتم إنهاء التسجيل'), 'info');
            stopRecording().catch(() => {});
          }
        });
      }
    } else if (mode === 'webcam') {
      await ensureCamStream();
      if (!el.camVideo.videoWidth) throw new Error(T('الكاميرا لا ترسل صورة'));
    }

    // كاميرا الويب كطبقة فوق الشاشة
    let pipEnabled = false;
    if (mode !== 'webcam' && state.settings.webcamOverlay) {
      try {
        await ensureCamStream();
        pipEnabled = true;
      } catch (err) {
        console.warn('[nexora] pip cam:', err);
        pipEnabled = false;
        toast(T('تعذر فتح الكاميرا — سيتم التسجيل بدون طبقة الكاميرا'), 'info');
      }
    }

    let micStream = null;
    if (state.settings.mic) {
      try { micStream = await ensureMicStream(); } catch (err) { micStream = null; }
    }

    if (mode === 'webcam' && state.settings.systemAudio) {
      externalSysStream = await captureLoopbackOnly();
      if (!externalSysStream) toast(T('تعذر التقاط صوت النظام — سيتم المتابعة بدونه'), 'info');
    }

    // أبعاد الإخراج (بدون تكبير فوق الدقة الأصلية)
    const srcVideo = mode === 'webcam' ? el.camVideo : el.screenVideo;
    const vw = srcVideo.videoWidth;
    const vh = srcVideo.videoHeight;
    if (!vw || !vh) throw new Error(T('لم يتم استلام إطارات من المصدر'));
    const region = mode === 'region' ? getRegionRect() : { x: 0, y: 0, w: 1, h: 1 };
    const cropX = Math.round(region.x * vw);
    const cropY = Math.round(region.y * vh);
    const cropW = Math.max(2, Math.round(region.w * vw));
    const cropH = Math.max(2, Math.round(region.h * vh));
    const scale = Math.min(1, q.h / cropH);
    const outW = even(cropW * scale);
    const outH = even(cropH * scale);
    ensureCanvasSize(el.canvas, outW, outH);

    // مخطط الصوت: ميكروفون + صوت النظام → وجهة MediaStream
    audioCtx = new AudioContext();
    if (audioCtx.state === 'suspended') await audioCtx.resume().catch(() => {});
    const dest = audioCtx.createMediaStreamDestination();
    const micGain = audioCtx.createGain();
    micGain.gain.value = Math.max(0, Math.min(2, (Number(state.settings.micGain) || 100) / 100));
    micGain.connect(dest);
    const sysGain = audioCtx.createGain();
    sysGain.gain.value = Math.max(0, Math.min(2, (Number(state.settings.sysGain) || 100) / 100));
    sysGain.connect(dest);
    let micNode = null;
    let sysNode = null;
    if (micStream) {
      micNode = audioCtx.createMediaStreamSource(micStream);
      micNode.connect(micGain);
    }
    const sysSource = mode === 'webcam' ? externalSysStream : screenStream;
    if (sysSource && sysSource.getAudioTracks().length) {
      sysNode = audioCtx.createMediaStreamSource(new MediaStream(sysSource.getAudioTracks()));
      sysNode.connect(sysGain);
    }

    // دمج الفيديو من الـ canvas (شاشة + فيس كام) مع الصوت المخلوط
    const canvasStream = el.canvas.captureStream(fps);
    const outStream = new MediaStream([...canvasStream.getVideoTracks(), ...dest.stream.getAudioTracks()]);

    const { mime, ext } = pickVideoMime(state.settings.saveFormat);
    tempId = await api.recBegin({ ext, mime });

    // ملف صوتي منفصل (اختياري) بجانب الفيديو — لبرامج المونتاج (CapCut / Adobe ...)
    let audioComp = null;
    const audioBps = Math.min(320000, Math.max(64000, (Number(state.settings.audioBitrate) || 192) * 1000));
    if (state.settings.audioSeparate && (micNode || sysNode)) {
      try {
        const am = pickAudioMime();
        const compTempId = await api.recBegin({ ext: am.ext, mime: am.mime });
        const compStream = new MediaStream(dest.stream.getAudioTracks());
        const compOpts = { audioBitsPerSecond: audioBps };
        if (am.mime) compOpts.mimeType = am.mime;
        const compRecorder = new MediaRecorder(compStream, compOpts);
        const comp = {
          tempId: compTempId,
          ext: am.ext,
          mime: am.mime,
          recorder: compRecorder,
          chunksQueue: Promise.resolve(),
          error: null,
          stopPromise: null,
          stopResolve: null
        };
        comp.stopPromise = new Promise((res) => { comp.stopResolve = res; });
        compRecorder.ondataavailable = (ev) => {
          const blob = ev.data;
          if (!blob || !blob.size) return;
          comp.chunksQueue = comp.chunksQueue
            .then(async () => {
              const b64 = await blobToBase64(blob);
              if (b64) await api.recChunk(comp.tempId, b64);
            })
            .catch((e) => { comp.error = e; });
        };
        compRecorder.onstop = () => { if (comp.stopResolve) comp.stopResolve(); };
        compRecorder.onerror = (ev) => { comp.error = (ev && ev.error) || new Error('audio companion error'); };
        audioComp = comp;
      } catch (err) {
        console.warn('[nexora] audio companion:', err);
        audioComp = null;
      }
    }

    rec = {
      mode, tempId, ext, mime, fps, q, outW, outH, cropX, cropY, cropW, cropH,
      srcW: vw, srcH: vh,
      autoStopMs: Math.max(0, Number(state.settings.autoStop) || 0) * 60000,
      recorder: null,
      chunksQueue: Promise.resolve(),
      chunkError: null,
      recError: null,
      audioComp,
      screenStream, externalSysStream, canvasStream, outStream, audioCtx, dest,
      micNode, sysNode, micGain, sysGain,
      hasMic: !!micNode,
      micMuted: false,
      pipEnabled: mode !== 'webcam' && pipEnabled,
      baseMs: 0,
      runStart: performance.now(),
      paused: false,
      stopPromise: null,
      stopResolve: null,
      drawTimer: null,
      analyser: null,
      freqBuf: null
    };

    // معدل البت: إعداد المستخدم (2..50) مع حد أدنى موصى به لكل دقة (مهم لجودة وسلاسة 4K)
    const minForRes = { '720p': 6, '1080p': 10, '1440p': 16, '4k': 30 };
    const userMbps = Math.min(50, Math.max(2, Number(state.settings.bitrate) || 16));
    const mbps = Math.min(50, Math.max(userMbps, minForRes[state.settings.resolution] || 10));
    const bitrate = Math.round(mbps * 1000000);
    const options = { videoBitsPerSecond: bitrate, audioBitsPerSecond: audioBps };
    if (mime) options.mimeType = mime;
    await beginRecorder(rec, outStream, options);

    // حلقة رسم الإطارات بدقة (setInterval لتعمل حتى عند تصغير النافذة)
    drawRecFrame(rec);
    const period = 1000 / fps;
    rec.drawTimer = setInterval(() => {
      if (state.rec !== rec || rec.paused) return;
      drawRecFrame(rec);
    }, period);

    state.rec = rec;
    state.recording = true;
    state.paused = false;
    rec.recorder.start(1000);
    if (rec.audioComp) { try { rec.audioComp.recorder.start(1000); } catch { /* ignore */ } }
    api.setPowerBlock(true).catch(() => {});
    setRecordingUI(true);
    updatePausedUI();
    api.traySet(true).catch(() => {});
    rec.overlayTimer = setInterval(syncOverlayTick, 500);
    startFloatCamOverlayIfNeeded();
    if (state.settings.notifyStart !== false) toast(T('بدأ التسجيل'), 'success', { duration: 1700 });
  } catch (err) {
    if (rec) {
      teardownRec(rec);
      if (rec.audioComp) { try { await api.recDiscard(rec.audioComp.tempId); } catch { /* ignore */ } }
      if (state.rec === rec) state.rec = null;
    } else {
      if (screenStream) { try { screenStream.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ } }
      if (externalSysStream) { try { externalSysStream.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ } }
      if (audioCtx) { try { audioCtx.close(); } catch { /* ignore */ } }
    }
    if (tempId) { try { await api.recDiscard(tempId); } catch { /* ignore */ } }
    throw err;
  }
}

async function startAudioRecording() {
  const micOn = !!state.settings.mic;
  const sysOn = !!state.settings.systemAudio;
  if (!micOn && !sysOn) throw new Error(T('فعّل الميكروفون أو صوت النظام لتسجيل الصوت'));

  let micStream = null;
  let sysStream = null;
  let audioCtx = null;
  let tempId = '';
  let rec = null;

  try {
    if (micOn) {
      try { micStream = await ensureMicStream(); } catch (err) { micStream = null; }
    }
    if (sysOn) {
      sysStream = await captureLoopbackOnly();
      if (!sysStream) toast(T('تعذر التقاط صوت النظام — سيتم المتابعة بدونه'), 'info');
    }
    if (!micStream && (!sysStream || !sysStream.getAudioTracks().length)) {
      throw new Error(T('لا يوجد مصدر صوت متاح للتسجيل'));
    }

    audioCtx = new AudioContext();
    if (audioCtx.state === 'suspended') await audioCtx.resume().catch(() => {});
    const dest = audioCtx.createMediaStreamDestination();
    const mix = audioCtx.createGain();
    mix.gain.value = 1;
    mix.connect(dest);

    const micGain = audioCtx.createGain();
    micGain.gain.value = Math.max(0, Math.min(2, (Number(state.settings.micGain) || 100) / 100));
    micGain.connect(mix);
    const sysGain = audioCtx.createGain();
    sysGain.gain.value = Math.max(0, Math.min(2, (Number(state.settings.sysGain) || 100) / 100));
    sysGain.connect(mix);

    let micNode = null;
    let sysNode = null;
    if (micStream) {
      micNode = audioCtx.createMediaStreamSource(micStream);
      micNode.connect(micGain);
    }
    if (sysStream && sysStream.getAudioTracks().length) {
      sysNode = audioCtx.createMediaStreamSource(new MediaStream(sysStream.getAudioTracks()));
      sysNode.connect(sysGain);
    }

    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.72;
    mix.connect(analyser);

    const outStream = new MediaStream(dest.stream.getAudioTracks());
    const { mime, ext } = pickAudioMime();
    tempId = await api.recBegin({ ext, mime });

    ensureCanvasSize(el.canvas, 1280, 720);

    rec = {
      mode: 'audio',
      tempId, ext, mime,
      fps: 0,
      outW: 1280,
      outH: 720,
      srcW: 0, srcH: 0,
      autoStopMs: Math.max(0, Number(state.settings.autoStop) || 0) * 60000,
      recorder: null,
      chunksQueue: Promise.resolve(),
      chunkError: null,
      recError: null,
      screenStream: null,
      externalSysStream: sysStream,
      canvasStream: null,
      outStream,
      audioCtx, dest, mixNode: mix,
      micNode, sysNode, micGain, sysGain,
      hasMic: !!micNode,
      micMuted: false,
      pipEnabled: false,
      baseMs: 0,
      runStart: performance.now(),
      paused: false,
      stopPromise: null,
      stopResolve: null,
      drawTimer: null,
      analyser,
      freqBuf: new Uint8Array(analyser.frequencyBinCount)
    };

    const options = { audioBitsPerSecond: 192000 };
    if (mime) options.mimeType = mime;
    await beginRecorder(rec, outStream, options);

    drawAudioRecFrame(rec);
    rec.drawTimer = setInterval(() => {
      if (state.rec !== rec || rec.paused) return;
      drawAudioRecFrame(rec);
    }, 33);

    state.rec = rec;
    state.recording = true;
    state.paused = false;
    rec.recorder.start(1000);
    api.setPowerBlock(true).catch(() => {});
    setRecordingUI(true);
    updatePausedUI();
    api.traySet(true).catch(() => {});
  } catch (err) {
    if (rec) {
      teardownRec(rec);
      if (state.rec === rec) state.rec = null;
    } else {
      if (sysStream) { try { sysStream.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ } }
      if (audioCtx) { try { audioCtx.close(); } catch { /* ignore */ } }
    }
    if (tempId) { try { await api.recDiscard(tempId); } catch { /* ignore */ } }
    throw err;
  }
}

function togglePause() {
  const rec = state.rec;
  if (!rec || !state.recording || state.stopping) return;
  if (!rec.paused) {
    rec.baseMs = currentElapsedMs();
    rec.paused = true;
    state.paused = true;
    try { rec.recorder.pause(); } catch { /* ignore */ }
  } else {
    rec.runStart = performance.now();
    rec.paused = false;
    state.paused = false;
    try { rec.recorder.resume(); } catch { /* ignore */ }
  }
  updatePausedUI();
  sendOverlayState();
  if (state.settings.notifyPause !== false) toast(state.paused ? T('تم الإيقاف المؤقت للتسجيل') : T('تم استئناف التسجيل'), 'info', { duration: 1500 });
}

function toggleRecMic() {
  const rec = state.rec;
  if (!rec || !state.recording) return;
  if (!rec.hasMic) {
    toast(T('الميكروفون غير مفعّل في هذا التسجيل'), 'info');
    return;
  }
  rec.micMuted = !rec.micMuted;
  try { rec.micGain.gain.value = rec.micMuted ? 0 : 1; } catch { /* ignore */ }
  updateFloatButtons();
  sendOverlayState();
  toast(rec.micMuted ? T('تم كتم الميكروفون') : T('تم تشغيل الميكروفون'), 'info', { duration: 1800 });
}

async function toggleRecPip() {
  const rec = state.rec;
  if (!rec || !state.recording) return;
  if (rec.mode === 'webcam' || rec.mode === 'audio') return;
  if (!rec.pipEnabled) {
    if (!camReady()) {
      try {
        await ensureCamStream();
      } catch (err) {
        toast(T('تعذر فتح الكاميرا: ') + errMessage(err), 'error');
        return;
      }
    }
    rec.pipEnabled = true;
    toast(T('تم تشغيل طبقة الكاميرا'), 'info', { duration: 1800 });
  } else {
    rec.pipEnabled = false;
    toast(T('تم إيقاف طبقة الكاميرا'), 'info', { duration: 1800 });
  }
  updateFloatButtons();
  sendOverlayState();
}

function makeThumbFromCanvas() {
  const tmp = document.createElement('canvas');
  tmp.width = 480;
  tmp.height = 270;
  const c = tmp.getContext('2d');
  c.fillStyle = '#0d1118';
  c.fillRect(0, 0, 480, 270);
  const ar = (el.canvas.width / el.canvas.height) || 16 / 9;
  let w = 480;
  let h = 480 / ar;
  if (h > 270) { h = 270; w = 270 * ar; }
  try { c.drawImage(el.canvas, (480 - w) / 2, (270 - h) / 2, w, h); } catch { /* ignore */ }
  return tmp.toDataURL('image/jpeg', 0.82);
}

function makeAudioThumb(rec) {
  const tmp = document.createElement('canvas');
  tmp.width = 480;
  tmp.height = 270;
  drawAudioScene(tmp.getContext('2d'), 480, 270, performance.now(), rec || { analyser: null });
  return tmp.toDataURL('image/jpeg', 0.82);
}

async function takeSnapshot() {
  try {
    let dataUrl;
    if (state.rec && state.rec.mode === 'audio') {
      const tmp = document.createElement('canvas');
      tmp.width = 1280;
      tmp.height = 720;
      drawAudioScene(tmp.getContext('2d'), 1280, 720, performance.now(), state.rec);
      dataUrl = tmp.toDataURL('image/png');
    } else if (state.rec) {
      const tmp = document.createElement('canvas');
      tmp.width = el.canvas.width;
      tmp.height = el.canvas.height;
      drawRecFrameTo(tmp.getContext('2d'), state.rec, tmp.width, tmp.height);
      dataUrl = tmp.toDataURL('image/png');
    } else {
      // من المعاينة الحالية (بدون عناصر تحديد المنطقة)
      const src = state.mode === 'webcam' ? el.camVideo : el.screenVideo;
      const tmp = document.createElement('canvas');
      const c = tmp.getContext('2d');
      if (state.mode === 'audio') {
        tmp.width = 1280;
        tmp.height = 720;
        drawAudioScene(c, 1280, 720, performance.now(), null);
      } else if (state.mode === 'region' && src.readyState >= 2 && src.videoWidth) {
        const r = getRegionRect();
        const cw = r.w * src.videoWidth;
        const ch = r.h * src.videoHeight;
        tmp.width = 1280;
        tmp.height = even(1280 * ch / cw);
        c.drawImage(src, r.x * src.videoWidth, r.y * src.videoHeight, cw, ch, 0, 0, tmp.width, tmp.height);
        if (activeSettings().webcamOverlay && camReady()) {
          nxDrawPip(c, tmp.width, tmp.height, el.camVideo, activeCamOpts(), performance.now(), 0, 0);
        }
      } else if (src.readyState >= 2 && src.videoWidth) {
        tmp.width = el.canvas.width;
        tmp.height = el.canvas.height;
        const mirrorCam = state.mode === 'webcam' && activeSettings().camMirror;
        if (mirrorCam) {
          c.save();
          c.translate(tmp.width, 0);
          c.scale(-1, 1);
          c.drawImage(src, 0, 0, tmp.width, tmp.height);
          c.restore();
        } else {
          c.drawImage(src, 0, 0, tmp.width, tmp.height);
        }
        if (state.mode === 'screen' && activeSettings().webcamOverlay && camReady()) {
          nxDrawPip(c, tmp.width, tmp.height, el.camVideo, activeCamOpts(), performance.now(), 0, 0);
        }
      } else {
        tmp.width = 1280;
        tmp.height = 720;
        drawPlaceholder(c, 1280, 720, T('لا توجد صورة متاحة الآن'));
      }
      dataUrl = tmp.toDataURL('image/png');
    }

    const res = await api.saveSnapshot({ dataUrl });
    el.pvFlash.classList.remove('on');
    void el.pvFlash.offsetWidth;
    el.pvFlash.classList.add('on');
    toast(T('تم حفظ اللقطة: ') + res.name, 'success', {
      actionLabel: T('فتح المجلد'),
      onAction: () => api.revealPath(res.path)
    });
  } catch (err) {
    console.error('[nexora] snapshot:', err);
    toast(T('تعذر حفظ اللقطة: ') + errMessage(err), 'error');
  }
}

async function stopRecording() {
  if (!state.rec || state.stopping) return;
  const rec = state.rec;
  state.stopping = true;
  const durationMs = currentElapsedMs();

  try {
    if (rec.recorder && rec.recorder.state !== 'inactive') {
      try { rec.recorder.stop(); } catch { /* ignore */ }
      await Promise.race([rec.stopPromise, delayMs(5000)]);
    }
    if (rec.drawTimer) { clearInterval(rec.drawTimer); rec.drawTimer = null; }
    try { await rec.chunksQueue; } catch { /* ignore */ }

    // إنهاء ملف الصوت المنفصل (إن وُجد)
    if (rec.audioComp) {
      try {
        if (rec.audioComp.recorder && rec.audioComp.recorder.state !== 'inactive') {
          rec.audioComp.recorder.stop();
          await Promise.race([rec.audioComp.stopPromise, delayMs(3000)]);
        }
        await rec.audioComp.chunksQueue.catch(() => {});
        try { await api.recFinish(rec.audioComp.tempId); } catch { /* ignore */ }
      } catch { /* ignore */ }
    }

    // الصورة المصغّرة تُلتقط من آخر إطار قبل تفكيك التدفقات
    let thumb = '';
    try {
      if (rec.mode === 'audio') thumb = makeAudioThumb(rec);
      else thumb = makeThumbFromCanvas();
    } catch { thumb = ''; }

    let finished = null;
    try { finished = await api.recFinish(rec.tempId); } catch (err) { console.warn('[nexora] recFinish:', err); }
    try {
      const dbg = (window.__nexoraDebug = window.__nexoraDebug || {});
      dbg.lastStop = {
        durationMs,
        chunkError: rec.chunkError ? String(rec.chunkError && rec.chunkError.message || rec.chunkError) : '',
        recError: rec.recError ? String(rec.recError.message || rec.recError) : '',
        finished,
        bytes: finished ? finished.bytes : -1
      };
    } catch { /* ignore */ }

    markPhase('afterFinish');
    teardownRec(rec);
    markPhase('afterTeardown');
    if (state.rec === rec) state.rec = null;
    state.recording = false;
    state.paused = false;
    setRecordingUI(false);
    endFloatCamOverlay(rec);
    markPhase('afterUI');
    api.setPowerBlock(false).catch(() => {});
    api.traySet(false).catch(() => {});
    syncIdleStreams();
    markPhase('afterSync');

    if (!finished || !finished.bytes) {
      toast(T('لم يتم تسجيل أي بيانات'), 'error');
      try { await api.recDiscard(rec.tempId); } catch { /* ignore */ }
      if (rec.audioComp) { try { await api.recDiscard(rec.audioComp.tempId); } catch { /* ignore */ } }
      return;
    }

    if (rec.recError && !finished.bytes) return;

    try {
      markPhase('beforeSave');
      const res = await api.recSave({
        tempId: rec.tempId,
        duration: durationMs / 1000,
        width: rec.outW || 0,
        height: rec.outH || 0,
        fps: rec.fps || 0,
        mode: rec.mode,
        thumbDataUrl: thumb
      });
      markPhase('afterSave');
      if (res && res.saved) {
        toast(TF('تم حفظ التسجيل: {name}', { name: res.entry.name }), 'success', {
          actionLabel: T('فتح المجلد'),
          onAction: () => api.revealRecording(res.entry.id),
          duration: 6000
        });
        // حفظ ملف الصوت المنفصل (إن كان مفعّلاً)
        if (rec.audioComp && res.entry && res.entry.filePath) {
          try {
            const compRes = await api.recSaveCompanion({ tempId: rec.audioComp.tempId, videoPath: res.entry.filePath });
            if (compRes && compRes.saved) {
              toast(T('تم حفظ ملف الصوت المنفصل: ') + compRes.name, 'success', {
                actionLabel: T('إظهار الملف'),
                onAction: () => api.revealPath(compRes.path),
                duration: 6000
              });
            }
          } catch (err) { console.warn('[nexora] companion save:', err); }
        }
        await Promise.all([refreshRecordings(), refreshDisk()]);
        if (state.settings.openFolderAfterSave) {
          try { await api.revealRecording(res.entry.id); } catch { /* ignore */ }
        }
      } else {
        toast(T('تم تجاهل التسجيل'), 'info');
        if (rec.audioComp) { try { await api.recDiscard(rec.audioComp.tempId); } catch { /* ignore */ } }
      }
    } catch (err) {
      console.error('[nexora] recSave:', err);
      markPhase('saveError:' + errMessage(err));
      toast(T('تعذر حفظ التسجيل: ') + errMessage(err), 'error');
      try { await api.recDiscard(rec.tempId); } catch { /* ignore */ }
      if (rec.audioComp) { try { await api.recDiscard(rec.audioComp.tempId); } catch { /* ignore */ } }
    }
  } catch (err) {
    console.error('[nexora] stopRecording:', err);
    markPhase('stopError:' + errMessage(err));
    toast(T('خطأ أثناء إنهاء التسجيل: ') + errMessage(err), 'error');
  } finally {
    state.stopping = false;
  }
}

function markPhase(name) {
  try {
    const dbg = (window.__nexoraDebug = window.__nexoraDebug || {});
    dbg.phase = name;
  } catch { /* ignore */ }
}

/* =========================================================================
 *  قائمة التسجيلات
 * ========================================================================= */
async function refreshRecordings() {
  try {
    state.recordings = await api.listRecordings();
  } catch (err) {
    console.warn('[nexora] listRecordings:', err);
    state.recordings = state.recordings || [];
  }
  renderRecordings();
}

function entryById(id) {
  return (state.recordings || []).find((r) => r.id === id) || null;
}

function renderRecordings() {
  const list = state.recordings || [];
  el.recList.innerHTML = '';

  const limit = 4;
  const visible = state.showAllRecs ? list : list.slice(0, limit);
  el.recEmpty.classList.toggle('show', list.length === 0);

  el.btnViewAll.hidden = list.length <= limit;
  el.btnViewAll.firstChild.textContent = state.showAllRecs ? T('عرض أقل ') : T('عرض الكل ');

  for (const entry of visible) {
    el.recList.appendChild(buildRecRow(entry));
  }
}

function buildRecRow(entry) {
  const li = document.createElement('li');
  li.className = 'rec-item' + (entry.exists ? '' : ' missing');
  li.dataset.id = entry.id;

  // الصورة المصغّرة + المدة
  const thumb = document.createElement('div');
  thumb.className = 'rec-thumb';
  const fallbackIcon = entry.mode === 'audio' ? 'i-mic' : 'i-film';
  if (entry.thumbUrl) {
    const img = document.createElement('img');
    img.src = entry.thumbUrl;
    img.alt = '';
    img.draggable = false;
    img.addEventListener('error', () => {
      img.remove();
      const fb = document.createElement('div');
      fb.className = 'thumb-fallback';
      fb.innerHTML = `<svg class="icon"><use href="#${fallbackIcon}"/></svg>`;
      thumb.insertBefore(fb, thumb.firstChild);
    });
    thumb.appendChild(img);
  } else {
    const fb = document.createElement('div');
    fb.className = 'thumb-fallback';
    fb.innerHTML = `<svg class="icon"><use href="#${fallbackIcon}"/></svg>`;
    thumb.appendChild(fb);
  }
  const dur = document.createElement('span');
  dur.className = 'rec-dur';
  dur.textContent = fmtDurBadge(entry.duration || 0);
  thumb.appendChild(dur);

  // الاسم والبيانات الوصفية
  const info = document.createElement('div');
  info.className = 'rec-info';
  const name = document.createElement('div');
  name.className = 'rec-name';
  name.textContent = entry.name;
  name.title = entry.name;
  const meta = document.createElement('div');
  meta.className = 'rec-meta';

  const addMeta = (text, cls) => {
    if (meta.childNodes.length) {
      const sep = document.createElement('span');
      sep.className = 'sep';
      meta.appendChild(sep);
    }
    const s = document.createElement('span');
    if (cls) s.className = cls;
    s.textContent = text;
    meta.appendChild(s);
  };
  addMeta(fmtDate(entry.createdAt));
  addMeta(fmtSize(entry.size));
  if (entry.format) addMeta(entry.format, 'fmt');
  if (!entry.exists) addMeta(T('الملف غير موجود'), 'missing-tag');

  info.appendChild(name);
  info.appendChild(meta);

  // الأزرار
  const actions = document.createElement('div');
  actions.className = 'rec-actions';

  const btnPlay = document.createElement('button');
  btnPlay.className = 'act-btn play';
  btnPlay.title = T('تشغيل');
  btnPlay.setAttribute('aria-label', T('تشغيل'));
  btnPlay.innerHTML = '<svg class="icon"><use href="#i-play"/></svg>';
  btnPlay.addEventListener('click', () => openPlayer(entry));

  const btnDel = document.createElement('button');
  btnDel.className = 'act-btn del';
  btnDel.title = T('حذف');
  btnDel.setAttribute('aria-label', T('حذف'));
  btnDel.innerHTML = '<svg class="icon"><use href="#i-trash"/></svg>';
  btnDel.addEventListener('click', () => askDelete(entry));

  const btnMore = document.createElement('button');
  btnMore.className = 'act-btn more';
  btnMore.title = T('خيارات أخرى');
  btnMore.setAttribute('aria-label', T('خيارات أخرى'));
  btnMore.innerHTML = '<svg class="icon"><use href="#i-dots"/></svg>';
  btnMore.addEventListener('click', (e) => {
    e.stopPropagation();
    openRecMenu(entry, btnMore);
  });

  actions.appendChild(btnPlay);
  actions.appendChild(btnDel);
  actions.appendChild(btnMore);

  li.appendChild(thumb);
  li.appendChild(info);
  li.appendChild(actions);
  return li;
}

/* ---- المساحة المتاحة ---- */
async function refreshDisk() {
  try {
    const info = await api.getDiskInfo();
    if (!info || !info.total) {
      el.diskText.textContent = T('المساحة غير متاحة');
      el.diskFill.style.width = '0%';
      return;
    }
    el.diskText.textContent = TF('{free} متاح من {total}', { free: fmtGB(info.free), total: fmtGB(info.total) });
    const usedPct = clamp((1 - info.free / info.total) * 100, 2, 100);
    el.diskFill.style.width = `${usedPct.toFixed(1)}%`;
  } catch {
    el.diskText.textContent = T('المساحة غير متاحة');
  }
}

/* =========================================================================
 *  مشغل التسجيل / الحذف / القائمة السياقية
 * ========================================================================= */
function openPlayer(entry) {
  if (!entry || !entry.exists) {
    toast(T('الملف غير موجود على القرص'), 'error');
    return;
  }
  state.playerEntryId = entry.id;
  el.playerName.textContent = entry.name;
  el.playerMeta.textContent = `${fmtDate(entry.createdAt)} • ${fmtSize(entry.size)} • ${entry.format || ''} • ${fmtDurBadge(entry.duration || 0)}`;
  el.playerVideo.src = entry.url;
  openModal('playerModal');
  const p = el.playerVideo.play();
  if (p && typeof p.catch === 'function') p.catch(() => {});
}

function stopPlayer() {
  try {
    el.playerVideo.pause();
    el.playerVideo.removeAttribute('src');
    el.playerVideo.load();
  } catch { /* ignore */ }
  state.playerEntryId = '';
}

function askDelete(entry) {
  state.pendingDeleteId = entry.id;
  el.confirmName.textContent = entry.name;
  openModal('confirmModal');
}

async function doDelete() {
  const id = state.pendingDeleteId;
  if (!id) return;
  closeModal('confirmModal');
  try {
    state.recordings = await api.deleteRecording(id);
    renderRecordings();
    refreshDisk();
    toast(T('تم حذف التسجيل'), 'success', { duration: 2500 });
  } catch (err) {
    toast(errMessage(err), 'error');
  }
  state.pendingDeleteId = '';
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast(T('تم نسخ المسار'), 'success', { duration: 2000 });
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      toast(T('تم نسخ المسار'), 'success', { duration: 2000 });
    } catch {
      toast(T('تعذر النسخ'), 'error');
    }
    ta.remove();
  }
}

function openRecMenu(entry, anchor) {
  closeRecMenu();
  state.menuEntryId = entry.id;
  const menu = el.recMenu;
  const addItem = (icon, label, handler, danger) => {
    const b = document.createElement('button');
    b.className = 'ctx-item' + (danger ? ' danger' : '');
    b.innerHTML = `<svg class="icon"><use href="#${icon}"/></svg>`;
    const s = document.createElement('span');
    s.textContent = label;
    b.appendChild(s);
    b.addEventListener('click', () => { closeRecMenu(); handler(); });
    menu.appendChild(b);
  };
  addItem('i-folder', T('فتح المجلد'), () => api.revealRecording(entry.id));
  addItem('i-play', T('تشغيل بالمشغل الافتراضي'), async () => {
    const res = await api.openRecordingExternally(entry.id);
    if (res && !res.ok) toast(res.error || T('تعذر فتح الملف'), 'error');
  });
  addItem('i-copy', T('نسخ المسار'), () => copyText(entry.filePath));
  const sep = document.createElement('div');
  sep.className = 'ctx-sep';
  menu.appendChild(sep);
  addItem('i-trash', T('حذف نهائياً'), () => askDelete(entry), true);

  menu.hidden = false;
  const mw = menu.offsetWidth || 210;
  const mh = menu.offsetHeight || 170;
  const rect = anchor.getBoundingClientRect();
  let left = rect.left + rect.width - mw;
  let top = rect.bottom + 6;
  left = clamp(left, 8, window.innerWidth - mw - 8);
  if (top + mh > window.innerHeight - 8) top = Math.max(8, rect.top - mh - 6);
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
}

/* =========================================================================
 *  ربط الأحداث
 * ========================================================================= */
function bindEvents() {
  // أوضاع التسجيل
  el.modeBtns.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));

  // REC
  el.recBtn.addEventListener('click', () => {
    if (state.recording) stopRecording().catch(() => {});
    else startRecording().catch(() => {});
  });

  // المصادر
  el.sourceBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (state.rec || state.starting) return;
    const willOpen = el.sourcePop.hidden;
    closeAllPopovers(el.sourcePop);
    el.sourcePop.hidden = !willOpen;
    if (willOpen) refreshSources();
  });
  el.btnRefreshSources.addEventListener('click', (e) => { e.stopPropagation(); refreshSources(); });
  el.sourcePop.addEventListener('click', (e) => e.stopPropagation());

  // مفاتيح الصوت
  el.swSys.addEventListener('click', () => {
    if (state.rec || state.starting) return;
    updateSettings({ systemAudio: !state.settings.systemAudio });
    updateTogglesUI();
  });
  el.swMic.addEventListener('click', async () => {
    if (state.rec || state.starting) return;
    updateSettings({ mic: !state.settings.mic });
    updateTogglesUI();
    await syncIdleStreams();
  });

  // إعدادات الكاميرا: فتح نافذة الإعدادات على تبويب الكاميرا
  el.camBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openSettings('camera');
  });

  // الجودة
  el.selRes.addEventListener('change', () => updateSettings({ resolution: el.selRes.value }));
  el.selFps.addEventListener('change', () => updateSettings({ fps: el.selFps.value === '60' ? 60 : 30 }));

  // شريط التحكم العائم
  el.btnFloatPause.addEventListener('click', togglePause);
  el.btnFloatStop.addEventListener('click', () => stopRecording().catch(() => {}));
  el.btnSnap.addEventListener('click', () => takeSnapshot());
  el.btnFloatMic.addEventListener('click', toggleRecMic);
  el.btnFloatCam.addEventListener('click', () => toggleRecPip());
  el.btnFloatMin.addEventListener('click', () => api.window.minimize());

  // أوامر نافذة الكاميرا العائمة (أثناء التسجيل في الخلفية)
  if (api.camOverlay && typeof api.camOverlay.onAction === 'function') {
    api.camOverlay.onAction((action) => {
      try {
        if (action === 'pause') togglePause();
        else if (action === 'stop') stopRecording().catch(() => {});
        else if (action === 'snapshot') takeSnapshot();
        else if (action === 'mic') toggleRecMic();
      } catch (err) { console.warn('[nexora] overlay action:', err); }
    });
  }

  // مزامنة موضع/حجم النافذة العائمة مع الفيس كام داخل الفيديو المسجَّل (ما تراه = ما يُسجَّل)
  if (api.camOverlay && typeof api.camOverlay.onBounds === 'function') {
    let ovPersistTimer = null;
    let ovPersistPatch = null;
    api.camOverlay.onBounds((b) => {
      if (!b || !(Number(b.dw) > 0) || !(Number(b.dh) > 0)) return;
      const bw = Number(b.w) || 0, bh = Number(b.h) || 0;
      if (!bw || !bh) return;
      const sizePct = Math.min(60, Math.max(5, Math.round((bw / Number(b.dw)) * 100)));
      const cx = Math.min(1, Math.max(0, ((Number(b.x) + bw / 2) - Number(b.dx)) / Number(b.dw)));
      const cy = Math.min(1, Math.max(0, ((Number(b.y) + bh / 2) - Number(b.dy)) / Number(b.dh)));
      const patch = {
        camPosition: 'free',
        camFreeX: Math.round(cx * 1000) / 1000,
        camFreeY: Math.round(cy * 1000) / 1000,
        camSize: sizePct
      };
      Object.assign(state.settings, patch);
      if (state.settingsOpen && state.draft) Object.assign(state.draft, patch);
      ovPersistPatch = Object.assign(ovPersistPatch || {}, patch);
      if (ovPersistTimer) clearTimeout(ovPersistTimer);
      ovPersistTimer = setTimeout(() => {
        ovPersistTimer = null;
        if (ovPersistPatch) {
          const p = ovPersistPatch;
          ovPersistPatch = null;
          try { api.setSettings(p).catch(() => {}); } catch { /* ignore */ }
        }
      }, 700);
    });
  }

  // قائمة التسجيلات
  el.btnViewAll.addEventListener('click', () => {
    state.showAllRecs = !state.showAllRecs;
    renderRecordings();
  });
  el.btnConfirmDelete.addEventListener('click', doDelete);

  // المشغل
  el.btnPlayerFolder.addEventListener('click', () => {
    const e = entryById(state.playerEntryId);
    if (e) api.revealRecording(e.id);
  });
  el.btnPlayerExternal.addEventListener('click', async () => {
    const e = entryById(state.playerEntryId);
    if (!e) return;
    const res = await api.openRecordingExternally(e.id);
    if (res && !res.ok) toast(res.error || T('تعذر فتح الملف'), 'error');
  });

  // شريط العنوان
  el.btnSettings.addEventListener('click', () => openSettings());
  el.btnFolder.addEventListener('click', () => api.openSaveDir());
  el.btnMin.addEventListener('click', () => api.window.minimize());
  el.btnMax.addEventListener('click', () => api.window.toggleMaximize());
  el.btnClose.addEventListener('click', () => {
    if (state.recording) openModal('closeModal');
    else api.window.close();
  });
  el.btnCloseStop.addEventListener('click', () => {
    closeModal('closeModal');
    stopRecording().catch(() => {});
  });

  // ربط أحداث نافذة الإعدادات (4.3)
  bindSettingsEvents();

  // إغلاق النوافذ المنبثقة
  $$('[data-close]').forEach((b) => b.addEventListener('click', () => closeModal(b.dataset.close)));
  $$('.modal-backdrop').forEach((m) => m.addEventListener('mousedown', (e) => {
    if (e.target === m) closeModal(m);
  }));

  document.addEventListener('click', () => {
    closeAllPopovers();
    if (!el.recMenu.hidden) closeRecMenu();
  });
  el.recMenu.addEventListener('click', (e) => e.stopPropagation());

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllPopovers();
      closeRecMenu();
      const open = $$('.modal-backdrop.open');
      if (open.length) closeModal(open[open.length - 1]);
    }
  });

  // رسم المنطقة على المعاينة
  el.canvas.addEventListener('pointerdown', onCanvasPointerDown);
  el.canvas.addEventListener('pointermove', onCanvasPointerMove);
  el.canvas.addEventListener('pointerup', onCanvasPointerUp);
  el.canvas.addEventListener('pointercancel', onCanvasPointerUp);
  el.canvas.addEventListener('dblclick', onCanvasDblClick);

  // حالة تكبير النافذة
  api.window.onStateChange((isMax) => document.body.classList.toggle('maximized', !!isMax));
  window.addEventListener('resize', () => { if (!el.recMenu.hidden) closeRecMenu(); });
}

/* =========================================================================
 *  نافذة الإعدادات (4.3): مسودة + تبويبات + شبكات الأشكال والإطارات + اختصارات
 * ========================================================================= */

const SETTINGS_DEFAULTS_43 = {
  theme: 'light',
  language: 'ar',
  themePreset: '',
  saveDir: '',
  resolution: '1080p',
  fps: 30,
  systemAudio: true,
  mic: true,
  webcamOverlay: true,
  encoderMode: 'auto',
  compatMode: false,
  countdown: 0,
  bitrate: 16,
  autoStop: 0,
  saveFormat: 'auto',
  camShape: 'circle',
  camFrame: 'neon-red',
  camThickness: 6,
  camGlow: 70,
  camMirror: false,
  camSize: 22,
  camOpacity: 100,
  camPosition: 'br',
  camFreeX: 0.82,
  camFreeY: 0.8,
  camDeviceId: '',
  camQuality: 'auto',
  camFrameColor1: '#f5c241',
  camFrameColor2: '#f4a261',
  micDeviceId: '',
  micGain: 100,
  sysGain: 100,
  noiseSuppression: true,
  showAudioMeters: true,
  audioBitrate: 192,
  audioSeparate: false,
  showCursor: true,
  clickHighlight: true,
  clickColor: '#f5c241',
  clickSize: 1,
  clickDuration: 520,
  cursorHighlight: false,
  toastDuration: 4.2,
  notifyStart: true,
  notifyPause: true,
  previewQuality: 'normal',
  previewFps: 60,
  defaultMode: 'screen',
  shortcutToggle: 'F9',
  shortcutPause: 'F10',
  shortcutSnapshot: 'F11',
  fileNameMode: 'datetime',
  fileNameCustom: 'NEXORA',
  openFolderAfterSave: false,
  diskAlert: true,
  trayWhileRecording: false,
  floatCamOnRecord: true,
  autoLaunch: false
};

function cloneSettings(src) {
  return JSON.parse(JSON.stringify(src));
}

function fmtAccel(a) {
  return String(a || '—').replace(/CommandOrControl/g, 'Ctrl').replace(/\+/g, ' + ');
}

function draftVal(key) {
  const src = state.draft || state.settings;
  return src[key];
}

function setDraft(patch) {
  if (!state.draft) return;
  Object.assign(state.draft, patch);
  syncSettingsUI();
  if ('language' in patch) applyLanguage();
  if ('webcamOverlay' in patch || 'camMirror' in patch) syncIdleStreams().catch(() => {});
  if ('camFrameColor1' in patch || 'camFrameColor2' in patch) scheduleShapeFrameThumbsRefresh();
}

let _shapeThumbTimer = null;
function scheduleShapeFrameThumbsRefresh() {
  if (_shapeThumbTimer) clearTimeout(_shapeThumbTimer);
  _shapeThumbTimer = setTimeout(() => {
    _shapeThumbTimer = null;
    const th = state.fxThumbs;
    if (th && th.shapeFrames) {
      const cur = draftVal('camShape');
      delete th.shapeFrames[cur];
    }
    if (state.settingsOpen && state.settingsTab === 'camera') renderFrameGrid();
  }, 280);
}

function setSegActive(segName, val) {
  document.querySelectorAll(`.seg[data-seg="${segName}"] .seg-btn`).forEach((b) => {
    b.classList.toggle('active', String(b.dataset.val) === String(val));
  });
}

function setSwitchBtn(node, on) {
  if (node) node.setAttribute('aria-checked', on ? 'true' : 'false');
}

/** مزامنة كاملة لكل عناصر نافذة الإعدادات من المسودة الحالية. */
function syncSettingsUI() {
  const d = state.draft;
  if (!d) return;

  // المنزلقات
  if (el.rngBitrate) {
    el.rngBitrate.value = String(d.bitrate);
    el.valBitrate.textContent = `${d.bitrate} Mbps`;
  }
  el.rngCamSize.value = String(d.camSize);
  el.valCamSize.textContent = `${d.camSize}%`;
  el.rngCamOpacity.value = String(d.camOpacity);
  el.valCamOpacity.textContent = `${d.camOpacity}%`;
  el.rngCamThickness.value = String(d.camThickness);
  el.valCamThickness.textContent = String(d.camThickness);
  el.rngCamGlow.value = String(d.camGlow);
  el.valCamGlow.textContent = `${d.camGlow}%`;
  el.rngMicGain.value = String(d.micGain);
  el.valMicGain.textContent = `${d.micGain}%`;
  el.rngSysGain.value = String(d.sysGain);
  el.valSysGain.textContent = `${d.sysGain}%`;
  if (el.rngClickSize) { el.rngClickSize.value = String(d.clickSize || 1); el.valClickSize.textContent = (Number(d.clickSize) || 1).toFixed(1) + 'x'; }
  if (el.rngClickDur) { el.rngClickDur.value = String(d.clickDuration || 520); el.valClickDur.textContent = ((Number(d.clickDuration) || 520) / 1000).toFixed(2) + T(' ث'); }
  if (el.rngToastDur) { el.rngToastDur.value = String(d.toastDuration || 4.2); el.valToastDur.textContent = (Number(d.toastDuration) || 4.2).toFixed(1) + T(' ث'); }

  // القوائم
  const minutes = Number(d.autoStop) || 0;
  const autoSel = minutes === 0 ? '0' : ([15, 30, 60].includes(minutes) ? String(minutes) : 'custom');
  el.selAutoStop.value = autoSel;
  el.autoStopCustomWrap.hidden = autoSel !== 'custom';
  if (autoSel === 'custom') el.numAutoStopCustom.value = String(minutes || 10);
  el.selFormat.value = d.saveFormat || 'auto';
  if (el.selEncoder) el.selEncoder.value = d.encoderMode || 'auto';
  if (el.selCamQuality) el.selCamQuality.value = d.camQuality || 'auto';
  if (el.selAudioBitrate) el.selAudioBitrate.value = String(d.audioBitrate || 192);
  el.selFileNameMode.value = d.fileNameMode || 'datetime';
  el.fileNameCustomWrap.hidden = d.fileNameMode !== 'custom';
  el.txtFileNameCustom.value = d.fileNameCustom || 'NEXORA';

  // المجموعات المقسّمة
  setSegActive('countdown', d.countdown);
  setSegActive('defaultMode', d.defaultMode);
  setSegActive('theme', d.theme);
  setSegActive('previewQuality', d.previewQuality || 'normal');
  setSegActive('previewFps', d.previewFps || 60);

  // المفاتيح
  setSwitchBtn(el.swCamShow, d.webcamOverlay);
  setSwitchBtn(el.swMirror, d.camMirror);
  setSwitchBtn(el.swNoise, d.noiseSuppression);
  setSwitchBtn(el.swMeters, d.showAudioMeters);
  setSwitchBtn(el.swAudioSeparate, d.audioSeparate === true);
  setSwitchBtn(el.swCompatMode, d.compatMode === true);
  setSwitchBtn(el.swCursorHi, d.cursorHighlight === true);
  setSwitchBtn(el.swNotifyStart, d.notifyStart !== false);
  setSwitchBtn(el.swNotifyPause, d.notifyPause !== false);
  setSwitchBtn(el.swCursor, d.showCursor);
  setSwitchBtn(el.swClickHi, d.clickHighlight);
  setSwitchBtn(el.swOpenFolder, d.openFolderAfterSave);
  setSwitchBtn(el.swDiskAlert, d.diskAlert);
  setSwitchBtn(el.swTray, d.trayWhileRecording);
  setSwitchBtn(el.swFloatCam, d.floatCamOnRecord !== false);
  setSwitchBtn(el.swAutoLaunch, d.autoLaunch);

  // اللغة
  if (el.selLang) el.selLang.value = d.language === 'en' ? 'en' : 'ar';

  // اللون
  el.colorClick.value = /^#[0-9a-f]{6}$/i.test(d.clickColor || '') ? d.clickColor : '#f5c241';
  el.valClickColor.textContent = el.colorClick.value;
  if (el.colorFrame1) {
    el.colorFrame1.value = /^#[0-9a-f]{6}$/i.test(d.camFrameColor1 || '') ? d.camFrameColor1 : '#f5c241';
    el.valFrameColor1.textContent = el.colorFrame1.value;
  }
  if (el.colorFrame2) {
    el.colorFrame2.value = /^#[0-9a-f]{6}$/i.test(d.camFrameColor2 || '') ? d.camFrameColor2 : '#f4a261';
    el.valFrameColor2.textContent = el.colorFrame2.value;
  }

  // الاختصارات
  if (!state.capturingShortcut) {
    el.btnShortToggle.textContent = fmtAccel(d.shortcutToggle);
    el.btnShortPause.textContent = fmtAccel(d.shortcutPause);
    el.btnShortSnap.textContent = fmtAccel(d.shortcutSnapshot);
  }

  refreshDraftCameraLabels();
  applyTheme();
}

/** تحديث تمييز الشكل/الإطار/الموضع وملخص زر الكاميرا. */
function refreshDraftCameraLabels() {
  const d = state.draft || state.settings;
  el.cornerBtns.forEach((b) => b.classList.toggle('active', b.dataset.pos === d.camPosition));
  if (el.btnPosFree) el.btnPosFree.classList.toggle('active', d.camPosition === 'free');
  document.querySelectorAll('.shape-item').forEach((n) => n.classList.toggle('selected', n.dataset.shape === d.camShape));
  document.querySelectorAll('.frame-item').forEach((n) => n.classList.toggle('selected', n.dataset.frame === d.camFrame));
  if (el.camLiveMeta) {
    const shInfo = SHAPES.find((x) => x.id === d.camShape) || SHAPES[0];
    const sh = locTxt(shInfo.ar, shInfo.en);
    el.camLiveMeta.textContent = sh + ' · ' + frameLabelById(d.camFrame);
  }
  updateCamSummaryUI();
}

/* ---- تبويبات النافذة ---- */
function setSettingsTab(tab) {
  state.settingsTab = tab;
  el.setTabBtns.forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  el.setPanes.forEach((p) => p.classList.toggle('active', p.dataset.pane === tab));
  if (el.setMain) el.setMain.scrollTop = 0;
  if (tab === 'audio') refreshMicDevices();
  if (tab === 'camera') {
    refreshCamDevices();
    renderShapeGrid();
    renderFrameGrid();
  }
  if (tab === 'appearance') renderThemeGrid();
}

/* ---- توليد المصغرات وشبكات الأشكال والإطارات ---- */
function ensureFxThumbs() {
  if (state.fxThumbs) return state.fxThumbs;
  const shapes = {};
  const frames = {};
  try {
    for (const s of SHAPES) {
      try { shapes[s.id] = nxMakeThumb('shape', s.id); } catch (err) { console.warn('[nexora] shape thumb', s.id, err && err.name, err && err.message); }
    }
    for (const f of FRAMES) {
      try { frames[f.id] = nxMakeThumb('frame', f.id); } catch (err) { console.warn('[nexora] frame thumb', f.id, err && err.name, err && err.message); }
    }
    state.fxThumbs = { shapes, frames, shapeFrames: {} };
  } catch (err) {
    console.warn('[nexora] thumbs:', err && err.name, err && err.message);
  }
  return state.fxThumbs;
}

/** توليد مصغّرات الإطارات الخاصة بشكل معيّن عند الحاجة (50 مصغّرة لكل شكل). */
function ensureShapeFrameThumbs(shapeId) {
  const thumbs = ensureFxThumbs();
  if (!thumbs) return {};
  if (!thumbs.shapeFrames) thumbs.shapeFrames = {};
  if (thumbs.shapeFrames[shapeId]) return thumbs.shapeFrames[shapeId];
  const s = state.draft || state.settings;
  const cols = { c1: s.camFrameColor1 || '#f5c241', c2: s.camFrameColor2 || '#f4a261' };
  const map = {};
  const all = (typeof SHAPE_FRAMES !== 'undefined' && Array.isArray(SHAPE_FRAMES)) ? SHAPE_FRAMES : [];
  const list = all.filter((f) => f.shapeId === shapeId);
  for (const f of list) {
    try { map[f.id] = nxMakeThumb('frame', f.id, 108, cols); } catch (err) { console.warn('[nexora] shape frame thumb', f.id, err && err.name, err && err.message); }
  }
  // إخلاء الذاكرة: نحتفظ بآخر 3 أشكال فقط
  const keys = Object.keys(thumbs.shapeFrames);
  if (keys.length >= 3) {
    for (const k of keys) {
      if (k !== shapeId) { delete thumbs.shapeFrames[k]; break; }
    }
  }
  thumbs.shapeFrames[shapeId] = map;
  return map;
}

function renderShapeGrid() {
  const thumbs = ensureFxThumbs();
  if (!thumbs || !el.shapeGrid) return;
  el.shapeGrid.innerHTML = '';
  const cur = draftVal('camShape');
  for (const s of SHAPES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'shape-item' + (s.id === cur ? ' selected' : '');
    b.dataset.shape = s.id;
    b.title = isEnLang() ? s.en : `${s.ar} — ${s.en}`;
    b.innerHTML = `<img src="${thumbs.shapes[s.id]}" alt="" draggable="false"><span class="fx-check"><svg class="icon"><use href="#i-check"/></svg></span><span class="fx-label"></span>`;
    b.querySelector('.fx-label').textContent = locTxt(s.ar, s.en);
    b.addEventListener('click', () => {
      setDraft({ camShape: s.id });
      refreshDraftCameraLabels();
      if (state.frameMode !== 'all') renderFrameGrid();
    });
    el.shapeGrid.appendChild(b);
  }
  if (el.shapeCount) el.shapeCount.textContent = TF('{n} شكلاً', { n: SHAPES.length });
}

function renderFrameGrid() {
  const thumbs = ensureFxThumbs();
  if (!thumbs || !el.frameGrid) return;
  const shapeId = draftVal('camShape') || 'circle';
  const mode = state.frameMode === 'all' ? 'all' : 'shape';
  const allShape = (typeof SHAPE_FRAMES !== 'undefined' && Array.isArray(SHAPE_FRAMES)) ? SHAPE_FRAMES : [];
  const pool = mode === 'shape' ? allShape.filter((f) => f.shapeId === shapeId) : FRAMES;
  const q = String(state.frameQuery || '').trim().toLowerCase();
  const list = q
    ? pool.filter((f) => f.ar.toLowerCase().includes(q) || f.en.toLowerCase().includes(q) || f.id.toLowerCase().includes(q) || (f.groupAr || '').toLowerCase().includes(q) || (f.groupEn || '').toLowerCase().includes(q))
    : pool;
  const thumbMap = mode === 'shape' ? ensureShapeFrameThumbs(shapeId) : (thumbs.frames || {});
  // تحديث زرّ التبديل (إطارات الشكل / عامة)
  const fmSeg = document.getElementById('frameModeSeg');
  if (fmSeg) {
    fmSeg.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.fmode === mode));
  }
  el.frameGrid.innerHTML = '';
  if (!list.length) {
    const empty = document.createElement('div');
    empty.className = 'fx-empty';
    empty.textContent = TF('لا توجد إطارات مطابقة لـ «{q}» — جرّب كلمة أخرى', { q: state.frameQuery });
    el.frameGrid.appendChild(empty);
  } else {
    const cur = draftVal('camFrame');
    for (const f of list) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'frame-item' + (f.id === cur ? ' selected' : '');
      b.dataset.frame = f.id;
      b.title = isEnLang()
        ? `${f.en}${f.groupEn ? ' (' + f.groupEn + ')' : ''}`
        : `${f.ar} — ${f.en} (${f.groupAr})`;
      b.innerHTML = `<img src="${thumbMap[f.id] || ''}" alt="" draggable="false"><span class="fx-check"><svg class="icon"><use href="#i-check"/></svg></span><span class="fx-label"></span>`;
      b.querySelector('.fx-label').textContent = locTxt(f.ar, f.en);
      b.addEventListener('click', () => {
        setDraft({ camFrame: f.id });
        refreshDraftCameraLabels();
      });
      el.frameGrid.appendChild(b);
    }
  }
  if (el.frameCount) {
    if (mode === 'shape') {
      const shInfo = SHAPES.find((x) => x.id === shapeId) || SHAPES[0];
      const sh = locTxt(shInfo.ar, shInfo.en);
      el.frameCount.textContent = q
        ? TF('عرض {a} من {b} إطاراً ({sh})', { a: list.length, b: pool.length, sh })
        : TF('{n} إطاراً خاصة بـ {sh}', { n: pool.length, sh });
    } else {
      el.frameCount.textContent = q
        ? TF('عرض {a} من {b} إطاراً', { a: list.length, b: FRAMES.length })
        : TF('{n} إطاراً عاماً', { n: FRAMES.length });
    }
  }
}

/* ---- شبكة الثيمات (1000 ثيم) ---- */
function currentThemeList(q) {
  const list = (typeof NX_THEMES !== 'undefined' && Array.isArray(NX_THEMES)) ? NX_THEMES : [];
  const s = String(q || '').trim().toLowerCase();
  return s
    ? list.filter((t) => t.id.toLowerCase().includes(s)
      || String(t.name).toLowerCase().includes(s)
      || String(t.en || '').toLowerCase().includes(s)
      || String(t.styleAr || '').toLowerCase().includes(s)
      || String(t.styleEn || '').toLowerCase().includes(s))
    : list;
}

function renderThemeGrid() {
  if (!el.themeGrid) return;
  const list = currentThemeList(state.themeQuery || '');
  const limit = state.themeLimit || 120;
  const cur = draftVal('themePreset') || '';
  el.themeGrid.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (const t of list.slice(0, limit)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'theme-item' + (t.id === cur ? ' selected' : '');
    b.dataset.themeId = t.id;
    const thName = locTxt(t.name, t.en);
    const thStyle = locTxt(t.styleAr || '', t.styleEn || '');
    b.title = thName + (thStyle ? T(' — عائلة: ') + thStyle : '');
    const v = t.vars || {};
    b.innerHTML = '<span class="theme-swatch"><span class="theme-swatch-bg"></span><span class="theme-swatch-acc"></span></span><span class="theme-name"></span>';
    const swBg = b.querySelector('.theme-swatch-bg');
    const swAcc = b.querySelector('.theme-swatch-acc');
    if (swBg) {
      swBg.style.background = v['--app-bg'] || ('linear-gradient(135deg,' + (v['--bg'] || '#111') + ' 0%,' + (v['--panel'] || '#222') + ' 55%,' + (v['--red'] || '#f5c241') + ' 100%)');
    }
    if (swAcc) swAcc.style.background = 'linear-gradient(90deg,' + (v['--red'] || '#f5c241') + ',' + (v['--red-2'] || '#f4a261') + ')';
    b.querySelector('.theme-name').textContent = thName;
    b.addEventListener('click', () => {
      setDraft({ themePreset: t.id, theme: t.dark ? 'dark' : 'light' });
      applyTheme();
      renderThemeGrid();
    });
    frag.appendChild(b);
  }
  el.themeGrid.appendChild(frag);
  if (el.themeCount) el.themeCount.textContent = T('عرض ') + Math.min(limit, list.length) + T(' من ') + list.length + T(' ثيماً');
  if (el.btnThemeMore) {
    const rest = list.length - limit;
    el.btnThemeMore.hidden = rest <= 0;
    el.btnThemeMore.textContent = T('عرض المزيد (+') + Math.min(240, Math.max(0, rest)) + ')';
  }
  if (el.themeActiveName) {
    const active = findThemePreset(cur);
    el.themeActiveName.textContent = active
      ? (T('الثيم الحالي: ') + locTxt(active.name, active.en))
      : T('الثيم الحالي: الافتراضي');
  }
}

/* ---- أجهزة الميكروفون ---- */
async function refreshMicDevices() {
  if (!el.selMicDevice) return;
  try {
    let devices = [];
    try { devices = await navigator.mediaDevices.enumerateDevices(); } catch { devices = []; }
    const inputs = (devices || []).filter((d) => d.kind === 'audioinput');
    const cur = (state.draft || state.settings).micDeviceId || '';
    el.selMicDevice.innerHTML = '';
    const defOpt = document.createElement('option');
    defOpt.value = '';
    defOpt.textContent = T('الميكروفون الافتراضي');
    el.selMicDevice.appendChild(defOpt);
    let found = false;
    inputs.forEach((d, i) => {
      const opt = document.createElement('option');
      opt.value = d.deviceId;
      opt.textContent = d.label || TF('ميكروفون {n}', { n: i + 1 });
      if (d.deviceId === cur) found = true;
      el.selMicDevice.appendChild(opt);
    });
    if (cur && !found) {
      const opt = document.createElement('option');
      opt.value = cur;
      opt.textContent = T('الجهاز المحفوظ (غير متصل حالياً)');
      el.selMicDevice.appendChild(opt);
    }
    el.selMicDevice.value = cur;
  } catch { /* ignore */ }
}

/* ---- أجهزة الكاميرا ---- */
async function refreshCamDevices() {
  if (!el.selCamDevice) return;
  try {
    let devices = [];
    try { devices = await navigator.mediaDevices.enumerateDevices(); } catch { devices = []; }
    const inputs = (devices || []).filter((d) => d.kind === 'videoinput');
    const cur = (state.draft || state.settings).camDeviceId || '';
    el.selCamDevice.innerHTML = '';
    const defOpt = document.createElement('option');
    defOpt.value = '';
    defOpt.textContent = T('الكاميرا الافتراضية');
    el.selCamDevice.appendChild(defOpt);
    let found = false;
    inputs.forEach((d, i) => {
      const opt = document.createElement('option');
      opt.value = d.deviceId;
      opt.textContent = d.label || TF('كاميرا {n}', { n: i + 1 });
      if (d.deviceId === cur) found = true;
      el.selCamDevice.appendChild(opt);
    });
    if (cur && !found) {
      const opt = document.createElement('option');
      opt.value = cur;
      opt.textContent = T('الجهاز المحفوظ (غير متصل حالياً)');
      el.selCamDevice.appendChild(opt);
    }
    el.selCamDevice.value = cur;
  } catch { /* ignore */ }
}

/* ---- فتح/إلغاء/حفظ الإعدادات ---- */
function openSettings(tab) {
  if (state.rec || state.starting || state.stopping) {
    toast(T('أوقف التسجيل أولاً لتغيير الإعدادات'), 'info');
    return;
  }
  if (state.settingsOpen) {
    if (tab) setSettingsTab(tab);
    return;
  }
  state.draft = cloneSettings(state.settings);
  state.settingsOpen = true;
  state.frameQuery = '';
  if (el.frameSearch) el.frameSearch.value = '';
  setSettingsTab(tab || 'recording');
  refreshSettingsInfo();
  syncSettingsUI();
  openModal('settingsModal');
  // بناء الشبكات بعد ظهور النافذة (توليد المصغرات عند أول فتح)
  setTimeout(() => {
    if (!state.settingsOpen) return;
    renderShapeGrid();
    renderFrameGrid();
    if (state.settingsTab === 'audio') refreshMicDevices();
  }, 40);
  // ضمان توفر الكاميرا للمعاينة الحية للمسودة
  setTimeout(() => { if (state.settingsOpen) syncIdleStreams().catch(() => {}); }, 30);
}

function cancelSettings() {
  if (el.settingsModal) el.settingsModal.classList.remove('open');
  if (!state.settingsOpen) return;
  state.settingsOpen = false;
  state.draft = null;
  stopShortcutCapture(true);
  applySettingsToUI();
  syncIdleStreams().catch(() => {});
}

async function saveSettings() {
  if (!state.draft || !state.settingsOpen) return;
  const prev = cloneSettings(state.settings);
  const patch = cloneSettings(state.draft);
  const keys = [
    'theme', 'language', 'saveDir', 'countdown', 'bitrate', 'autoStop', 'saveFormat',
    'camShape', 'camFrame', 'camThickness', 'camGlow', 'camMirror', 'camSize', 'camOpacity',
    'camPosition', 'camFreeX', 'camFreeY',
    'micDeviceId', 'micGain', 'sysGain', 'noiseSuppression', 'showAudioMeters',
    'showCursor', 'clickHighlight', 'clickColor', 'defaultMode',
    'shortcutToggle', 'shortcutPause', 'shortcutSnapshot',
    'fileNameMode', 'fileNameCustom', 'openFolderAfterSave', 'diskAlert',
    'trayWhileRecording', 'floatCamOnRecord', 'autoLaunch', 'webcamOverlay',
    'encoderMode', 'compatMode', 'camDeviceId', 'camQuality', 'audioBitrate', 'audioSeparate',
    'camFrameColor1', 'camFrameColor2', 'themePreset',
    'clickSize', 'clickDuration', 'cursorHighlight', 'toastDuration', 'notifyStart', 'notifyPause',
    'previewQuality', 'previewFps'
  ];
  const payload = {};
  for (const k of keys) if (patch[k] !== undefined) payload[k] = patch[k];

  state.settingsOpen = false;
  state.draft = null;
  stopShortcutCapture(true);
  if (el.settingsModal) el.settingsModal.classList.remove('open');

  Object.assign(state.settings, payload);
  try {
    const res = await api.setSettings(payload);
    const { version, saveDirResolved, defaultDir, shortcutFailed, ...rest } = res;
    state.settings = { ...state.settings, ...rest };
    state.appInfo = { version, saveDirResolved, defaultDir };
    if (Array.isArray(shortcutFailed) && shortcutFailed.length) {
      toast(T('تعذر تسجيل الاختصار: ') + shortcutFailed.join(T(' ، ')), 'error', { duration: 6000 });
    }
  } catch (err) {
    console.warn('[nexora] saveSettings:', err);
    toast(T('تعذر حفظ الإعدادات'), 'error');
  }

  // إعادة تهيئة الجلسات حسب ما تغيّر
  if (prev.micDeviceId !== state.settings.micDeviceId || prev.noiseSuppression !== state.settings.noiseSuppression) {
    stopMicStream();
  }
  if (prev.defaultMode !== state.settings.defaultMode && !state.rec && !state.starting) {
    setMode(state.settings.defaultMode);
  }
  applySettingsToUI();
  refreshDisk();
  await syncIdleStreams();
  toast(T('تم حفظ الإعدادات'), 'success', { duration: 2200 });
}

/* ---- التقاط الاختصارات ---- */
function shortcutBtnFor(key) {
  return key === 'shortcutToggle' ? el.btnShortToggle : key === 'shortcutPause' ? el.btnShortPause : el.btnShortSnap;
}

function startShortcutCapture(key) {
  if (!state.draft) return;
  state.capturingShortcut = key;
  document.querySelectorAll('.shortcut-btn').forEach((b) => b.classList.remove('capturing'));
  const btn = shortcutBtnFor(key);
  if (btn) {
    btn.classList.add('capturing');
    btn.textContent = T('اضغط الاختصار…');
  }
  document.removeEventListener('keydown', onShortcutCaptureKey, true);
  document.addEventListener('keydown', onShortcutCaptureKey, true);
}

function stopShortcutCapture() {
  state.capturingShortcut = '';
  document.removeEventListener('keydown', onShortcutCaptureKey, true);
  document.querySelectorAll('.shortcut-btn').forEach((b) => b.classList.remove('capturing'));
  if (state.draft) {
    el.btnShortToggle.textContent = fmtAccel(state.draft.shortcutToggle);
    el.btnShortPause.textContent = fmtAccel(state.draft.shortcutPause);
    el.btnShortSnap.textContent = fmtAccel(state.draft.shortcutSnapshot);
  }
}

function onShortcutCaptureKey(e) {
  if (!state.capturingShortcut) return;
  e.preventDefault();
  e.stopPropagation();
  if (e.key === 'Escape') { stopShortcutCapture(); return; }
  if (['Control', 'Shift', 'Alt', 'Meta', 'ContextMenu', 'OS'].includes(e.key)) return;
  const mods = [];
  if (e.ctrlKey || e.metaKey) mods.push('CommandOrControl');
  if (e.altKey) mods.push('Alt');
  if (e.shiftKey) mods.push('Shift');
  let main = '';
  if (/^F\d{1,2}$/.test(e.key)) main = e.key;
  else if (e.code && /^Key[A-Z]$/.test(e.code)) main = e.code.slice(3);
  else if (e.code && /^Digit\d$/.test(e.code)) main = e.code.slice(5);
  else if (e.key === ' ') main = 'Space';
  else if (['Enter', 'Tab', 'Backspace', 'Delete', 'Insert', 'Home', 'End', 'PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PrintScreen'].includes(e.key)) main = e.key;
  else if (e.key && e.key.length === 1) main = e.key.toUpperCase();
  if (!main) return;
  if (!mods.length && !/^F\d{1,2}$/.test(main)) {
    toast(T('استخدم مفتاحاً معدّلاً (Ctrl / Alt / Shift) مع الحروف والأرقام'), 'info', { duration: 2600 });
    return;
  }
  const accel = [...mods, main].join('+');
  const key = state.capturingShortcut;
  const d = state.draft;
  const others = ['shortcutToggle', 'shortcutPause', 'shortcutSnapshot']
    .filter((k) => k !== key)
    .map((k) => String(d[k] || '').toLowerCase());
  if (others.includes(accel.toLowerCase())) {
    toast(T('هذا الاختصار مستخدم لحقل آخر'), 'info', { duration: 2200 });
    return;
  }
  const patch = {};
  patch[key] = accel;
  stopShortcutCapture();
  if (state.capturingShortcut) { state.capturingShortcut = ''; }
  setDraft(patch);
  if (state.draft) {
    el.btnShortToggle.textContent = fmtAccel(state.draft.shortcutToggle);
    el.btnShortPause.textContent = fmtAccel(state.draft.shortcutPause);
    el.btnShortSnap.textContent = fmtAccel(state.draft.shortcutSnapshot);
  }
}

/* ---- ربط أحداث كل عناصر نافذة الإعدادات ---- */
function bindSettingsEvents() {
  // تبويبات جانبية
  el.setTabBtns.forEach((b) => b.addEventListener('click', () => setSettingsTab(b.dataset.tab)));

  // المجموعات المقسّمة (countdown / defaultMode / theme)
  document.querySelectorAll('.seg[data-seg]').forEach((seg) => {
    seg.addEventListener('click', (e) => {
      const btn = e.target.closest ? e.target.closest('.seg-btn') : null;
      if (!btn || !state.draft) return;
      const name = seg.dataset.seg;
      const val = btn.dataset.val;
      if (name === 'countdown') setDraft({ countdown: Number(val) || 0 });
      else if (name === 'defaultMode') setDraft({ defaultMode: val });
      else if (name === 'theme') { setDraft({ theme: val, themePreset: '' }); applyTheme(); }
      else if (name === 'previewQuality') setDraft({ previewQuality: val });
      else if (name === 'previewFps') setDraft({ previewFps: Number(val) || 60 });
    });
  });

  // التسجيل
  el.rngBitrate.addEventListener('input', () => setDraft({ bitrate: Number(el.rngBitrate.value) || 16 }));
  el.selAutoStop.addEventListener('change', () => {
    const v = el.selAutoStop.value;
    if (v === 'custom') {
      const n = Math.min(1440, Math.max(1, Number(el.numAutoStopCustom.value) || 10));
      setDraft({ autoStop: n });
    } else {
      setDraft({ autoStop: Number(v) || 0 });
    }
  });
  el.numAutoStopCustom.addEventListener('input', () => {
    if (el.selAutoStop.value === 'custom') {
      const n = Math.min(1440, Math.max(1, Math.round(Number(el.numAutoStopCustom.value) || 10)));
      if (state.draft) state.draft.autoStop = n;
    }
  });
  el.selFormat.addEventListener('change', () => setDraft({ saveFormat: el.selFormat.value }));
  if (el.selEncoder) el.selEncoder.addEventListener('change', () => setDraft({ encoderMode: el.selEncoder.value }));
  if (el.swCompatMode) el.swCompatMode.addEventListener('click', () => setDraft({ compatMode: !(draftVal('compatMode') === true) }));

  // الكاميرا
  el.swCamShow.addEventListener('click', () => setDraft({ webcamOverlay: !draftVal('webcamOverlay') }));
  el.swMirror.addEventListener('click', () => setDraft({ camMirror: !draftVal('camMirror') }));
  if (el.selCamDevice) el.selCamDevice.addEventListener('change', () => setDraft({ camDeviceId: el.selCamDevice.value || '' }));
  if (el.selCamQuality) el.selCamQuality.addEventListener('change', () => setDraft({ camQuality: el.selCamQuality.value }));
  el.rngCamSize.addEventListener('input', () => setDraft({ camSize: Number(el.rngCamSize.value) || 22 }));
  el.rngCamOpacity.addEventListener('input', () => setDraft({ camOpacity: Number(el.rngCamOpacity.value) || 100 }));
  el.rngCamThickness.addEventListener('input', () => setDraft({ camThickness: Number(el.rngCamThickness.value) || 6 }));
  el.rngCamGlow.addEventListener('input', () => setDraft({ camGlow: Number(el.rngCamGlow.value) || 0 }));
  el.cornerBtns.forEach((b) => b.addEventListener('click', () => {
    setDraft({ camPosition: b.dataset.pos });
    refreshDraftCameraLabels();
  }));
  el.btnPosFree.addEventListener('click', () => {
    setDraft({ camPosition: 'free' });
    refreshDraftCameraLabels();
    toast(T('اسحب الفيس كام على المعاينة الرئيسية لوضعه في أي مكان'), 'info', { duration: 3200 });
  });
  el.frameSearch.addEventListener('input', () => {
    state.frameQuery = el.frameSearch.value || '';
    renderFrameGrid();
  });

  // الصوت
  el.selMicDevice.addEventListener('change', () => setDraft({ micDeviceId: el.selMicDevice.value || '' }));
  el.rngMicGain.addEventListener('input', () => setDraft({ micGain: Number(el.rngMicGain.value) || 0 }));
  el.swNoise.addEventListener('click', () => setDraft({ noiseSuppression: !draftVal('noiseSuppression') }));
  el.rngSysGain.addEventListener('input', () => setDraft({ sysGain: Number(el.rngSysGain.value) || 0 }));
  el.swMeters.addEventListener('click', () => setDraft({ showAudioMeters: !draftVal('showAudioMeters') }));
  if (el.selAudioBitrate) el.selAudioBitrate.addEventListener('change', () => setDraft({ audioBitrate: Number(el.selAudioBitrate.value) || 192 }));
  if (el.swAudioSeparate) el.swAudioSeparate.addEventListener('click', () => setDraft({ audioSeparate: !(draftVal('audioSeparate') === true) }));

  // الشاشة
  el.swCursor.addEventListener('click', () => setDraft({ showCursor: !draftVal('showCursor') }));
  el.swClickHi.addEventListener('click', () => setDraft({ clickHighlight: !draftVal('clickHighlight') }));
  el.colorClick.addEventListener('input', () => setDraft({ clickColor: el.colorClick.value }));
  if (el.colorFrame1) el.colorFrame1.addEventListener('input', () => setDraft({ camFrameColor1: el.colorFrame1.value }));
  if (el.colorFrame2) el.colorFrame2.addEventListener('input', () => setDraft({ camFrameColor2: el.colorFrame2.value }));
  const fcPresets = document.getElementById('frameColorPresets');
  if (fcPresets) {
    fcPresets.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      setDraft({ camFrameColor1: b.dataset.c1 || '#f5c241', camFrameColor2: b.dataset.c2 || '#f4a261' });
    }));
  }
  const fmSeg = document.getElementById('frameModeSeg');
  if (fmSeg) {
    fmSeg.querySelectorAll('.seg-btn').forEach((b) => b.addEventListener('click', () => {
      state.frameMode = b.dataset.fmode === 'all' ? 'all' : 'shape';
      renderFrameGrid();
    }));
  }
  if (el.themeSearch) el.themeSearch.addEventListener('input', () => {
    state.themeQuery = el.themeSearch.value || '';
    state.themeLimit = 120;
    renderThemeGrid();
  });
  if (el.btnThemeDefault) el.btnThemeDefault.addEventListener('click', () => {
    setDraft({ themePreset: '' });
    applyTheme();
    renderThemeGrid();
  });
  if (el.btnThemeMore) el.btnThemeMore.addEventListener('click', () => {
    state.themeLimit = (state.themeLimit || 120) + 240;
    renderThemeGrid();
  });
  if (el.rngClickSize) el.rngClickSize.addEventListener('input', () => setDraft({ clickSize: Number(el.rngClickSize.value) || 1 }));
  if (el.rngClickDur) el.rngClickDur.addEventListener('input', () => setDraft({ clickDuration: Number(el.rngClickDur.value) || 520 }));
  if (el.swCursorHi) el.swCursorHi.addEventListener('click', () => setDraft({ cursorHighlight: !(draftVal('cursorHighlight') === true) }));
  if (el.rngToastDur) el.rngToastDur.addEventListener('input', () => setDraft({ toastDuration: Number(el.rngToastDur.value) || 4.2 }));
  if (el.swNotifyStart) el.swNotifyStart.addEventListener('click', () => setDraft({ notifyStart: !(draftVal('notifyStart') !== false) }));
  if (el.swNotifyPause) el.swNotifyPause.addEventListener('click', () => setDraft({ notifyPause: !(draftVal('notifyPause') !== false) }));

  // الاختصارات
  el.btnShortToggle.addEventListener('click', () => startShortcutCapture('shortcutToggle'));
  el.btnShortPause.addEventListener('click', () => startShortcutCapture('shortcutPause'));
  el.btnShortSnap.addEventListener('click', () => startShortcutCapture('shortcutSnapshot'));
  el.btnShortReset.addEventListener('click', () => {
    stopShortcutCapture();
    setDraft({ shortcutToggle: 'F9', shortcutPause: 'F10', shortcutSnapshot: 'F11' });
    if (state.draft) {
      el.btnShortToggle.textContent = fmtAccel(state.draft.shortcutToggle);
      el.btnShortPause.textContent = fmtAccel(state.draft.shortcutPause);
      el.btnShortSnap.textContent = fmtAccel(state.draft.shortcutSnapshot);
    }
    toast(T('تمت استعادة الاختصارات الافتراضية (F9 / F10 / F11)'), 'info', { duration: 2600 });
  });

  // الحفظ
  el.selFileNameMode.addEventListener('change', () => setDraft({ fileNameMode: el.selFileNameMode.value }));
  el.txtFileNameCustom.addEventListener('input', () => {
    if (state.draft) state.draft.fileNameCustom = el.txtFileNameCustom.value;
  });
  el.swOpenFolder.addEventListener('click', () => setDraft({ openFolderAfterSave: !draftVal('openFolderAfterSave') }));
  el.swDiskAlert.addEventListener('click', () => setDraft({ diskAlert: !draftVal('diskAlert') }));
  el.btnChooseDir.addEventListener('click', async () => {
    const res = await api.chooseSaveDir();
    if (res && !res.canceled && res.info) {
      const { version, saveDirResolved, defaultDir, ...rest } = res.info;
      state.settings = { ...state.settings, ...rest };
      if (state.draft) state.draft.saveDir = rest.saveDir;
      state.appInfo = { version, saveDirResolved, defaultDir };
      refreshSettingsInfo();
      refreshDisk();
      toast(T('تم تغيير مجلد الحفظ'), 'success', { duration: 2500 });
    }
  });
  el.btnResetDir.addEventListener('click', async () => {
    try {
      const res = await api.setSettings({ saveDir: '' });
      const { version, saveDirResolved, defaultDir, ...rest } = res;
      state.settings = { ...state.settings, ...rest };
      if (state.draft) state.draft.saveDir = '';
      state.appInfo = { version, saveDirResolved, defaultDir };
      refreshSettingsInfo();
      refreshDisk();
      toast(T('تمت استعادة المجلد الافتراضي'), 'success', { duration: 2500 });
    } catch { /* ignore */ }
  });
  el.btnOpenDir.addEventListener('click', () => api.openSaveDir());

  // عام
  if (el.selLang) {
    el.selLang.addEventListener('change', () => {
      setDraft({ language: el.selLang.value === 'en' ? 'en' : 'ar' });
    });
  }
  el.swTray.addEventListener('click', () => setDraft({ trayWhileRecording: !draftVal('trayWhileRecording') }));
  if (el.swFloatCam) el.swFloatCam.addEventListener('click', () => setDraft({ floatCamOnRecord: !(draftVal('floatCamOnRecord') !== false) }));
  el.swAutoLaunch.addEventListener('click', () => setDraft({ autoLaunch: !draftVal('autoLaunch') }));
  el.btnResetAllSettings.addEventListener('click', () => {
    if (!state.draft) return;
    const fresh = cloneSettings(SETTINGS_DEFAULTS_43);
    fresh.sourceId = state.settings.sourceId;
    fresh.saveDir = state.settings.saveDir;
    fresh.resolution = state.settings.resolution;
    fresh.fps = state.settings.fps;
    fresh.systemAudio = state.settings.systemAudio;
    fresh.mic = state.settings.mic;
    state.draft = fresh;
    syncSettingsUI();
    toast(T('تمت إعادة تعيين الإعدادات — اضغط «حفظ الإعدادات» للتأكيد'), 'info', { duration: 3400 });
  });

  // أزرار التذييل
  el.btnSettingsSave.addEventListener('click', () => saveSettings());
  el.btnSettingsCancel.addEventListener('click', () => cancelSettings());
}

/* =========================================================================
 *  التهيئة
 * ========================================================================= */
async function init() {
  try {
    const payload = await api.getSettings();
    const { version, saveDirResolved, defaultDir, ...rest } = payload;
    state.settings = { ...state.settings, ...rest };
    state.appInfo = { version, saveDirResolved, defaultDir };
    state.region = getRegionRect();
  } catch (err) {
    console.warn('[nexora] getSettings:', err);
  }

  applySettingsToUI();
  bindEvents();

  // ===== أحداث 4.3: تتبع الماوس + الاختصارات العامة =====
  if (api.onMouseTick) {
    api.onMouseTick((m) => {
      if (!m) return;
      const prev = state.mouse;
      state.mouse = { x: Number(m.x) || 0, y: Number(m.y) || 0, l: m.l ? 1 : 0, r: m.r ? 1 : 0, has: true };
      // دائرة تنبض عند النقر (زر أيسر)
      if (state.settings.clickHighlight && state.mouse.l && !prev.l) {
        const uv = screenToSourceUV(state.mouse.x, state.mouse.y, getSelectedSource());
        if (uv) {
          state.clickRings.push({
            u: uv.u,
            v: uv.v,
            t0: performance.now(),
            color: state.settings.clickColor || '#f5c241'
          });
          if (state.clickRings.length > 14) state.clickRings.shift();
        }
      }
    });
  }
  if (api.onHotkey) {
    api.onHotkey((action) => {
      try {
        if (action === 'toggle') {
          if (state.recording) stopRecording().catch(() => {});
          else startRecording().catch(() => {});
        } else if (action === 'pause') {
          if (state.recording) togglePause();
        } else if (action === 'snapshot') {
          takeSnapshot();
        }
      } catch { /* ignore */ }
    });
  }

  // الوضع الافتراضي المختار في الإعدادات
  try {
    const dm = state.settings.defaultMode;
    if (dm && dm !== 'screen' && ['screen', 'region', 'webcam', 'audio'].includes(dm)) {
      setMode(dm);
    }
  } catch { /* ignore */ }

  try {
    const isMax = await api.window.isMaximized();
    document.body.classList.toggle('maximized', !!isMax);
  } catch { /* ignore */ }

  requestAnimationFrame(masterLoop);

  await refreshRecordings();
  refreshDisk();
  await refreshSources();
  await syncIdleStreams();
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', () => { init().catch((err) => console.error('[nexora] init:', err)); });
} else {
  init().catch((err) => console.error('[nexora] init:', err));
}




























