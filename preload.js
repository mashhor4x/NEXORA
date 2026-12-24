'use strict';

/**
 * NEXORA — preload.js
 * جسر آمن بين الواجهة (Renderer) والعملية الرئيسية عبر contextBridge فقط.
 * لا تُستخدم أي وحدات Node داخل الواجهة مباشرة.
 */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nexora', {
  // ---- مصادر الالتقاط ----
  listSources: () => ipcRenderer.invoke('sources:list'),
  prepareCapture: (payload) => ipcRenderer.invoke('capture:prepare', payload),

  // ---- الإعدادات ----
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (patch) => ipcRenderer.invoke('settings:set', patch),
  chooseSaveDir: () => ipcRenderer.invoke('dialog:chooseDir'),
  getDiskInfo: () => ipcRenderer.invoke('disk:info'),

  // ---- جلسة التسجيل المؤقتة ----
  recBegin: (meta) => ipcRenderer.invoke('rec:begin', meta),
  recChunk: (tempId, chunk) => ipcRenderer.invoke('rec:chunk', tempId, chunk),
  recFinish: (tempId) => ipcRenderer.invoke('rec:finish', tempId),
  recSave: (payload) => ipcRenderer.invoke('rec:save', payload),
  recSaveCompanion: (payload) => ipcRenderer.invoke('rec:saveCompanion', payload),
  recDiscard: (tempId) => ipcRenderer.invoke('rec:discard', tempId),

  // ---- قائمة التسجيلات ----
  listRecordings: () => ipcRenderer.invoke('recordings:list'),
  deleteRecording: (id) => ipcRenderer.invoke('recordings:delete', id),
  revealRecording: (id) => ipcRenderer.invoke('recordings:reveal', id),
  openRecordingExternally: (id) => ipcRenderer.invoke('recordings:open', id),

  // ---- اللقطات والشل ----
  saveSnapshot: (payload) => ipcRenderer.invoke('snapshot:save', payload),
  openSaveDir: () => ipcRenderer.invoke('shell:openDir'),
  revealPath: (p) => ipcRenderer.invoke('shell:revealPath', p),

  // ---- نظام ----
  setPowerBlock: (on) => ipcRenderer.invoke('power:block', !!on),
  traySet: (on) => ipcRenderer.invoke('tray:set', !!on),

  // ---- نافذة الكاميرا العائمة أثناء التسجيل ----
  camOverlay: {
    show: (cfg) => ipcRenderer.invoke('overlay:show', cfg),
    hide: () => ipcRenderer.invoke('overlay:hide'),
    state: (st) => ipcRenderer.send('overlay:state', st),
    action: (action) => ipcRenderer.send('overlay:action', action),
    onAction: (callback) => {
      const listener = (_event, action) => {
        try { callback(action); } catch { /* ignore */ }
      };
      ipcRenderer.on('camOverlay:action', listener);
      return () => ipcRenderer.removeListener('camOverlay:action', listener);
    },
    onState: (callback) => {
      const listener = (_event, st) => {
        try { callback(st); } catch { /* ignore */ }
      };
      ipcRenderer.on('overlay:state', listener);
      return () => ipcRenderer.removeListener('overlay:state', listener);
    },
    onBounds: (callback) => {
      const listener = (_event, b) => {
        try { callback(b); } catch { /* ignore */ }
      };
      ipcRenderer.on('camOverlay:bounds', listener);
      return () => ipcRenderer.removeListener('camOverlay:bounds', listener);
    },
    getConfig: () => ipcRenderer.invoke('overlay:getConfig'),
    setSize: (w, h, anchor) => ipcRenderer.send('overlay:setSize', { w, h, anchor })
  },

  // ---- أحداث 4.3 (تتبع الماوس + الاختصارات العامة) ----
  onMouseTick: (callback) => {
    const listener = (_event, data) => {
      try { callback(data); } catch { /* ignore */ }
    };
    ipcRenderer.on('mouse:tick', listener);
    return () => ipcRenderer.removeListener('mouse:tick', listener);
  },
  onHotkey: (callback) => {
    const listener = (_event, action) => {
      try { callback(action); } catch { /* ignore */ }
    };
    ipcRenderer.on('hotkey', listener);
    return () => ipcRenderer.removeListener('hotkey', listener);
  },

  // ---- التحكم بالنافذة ----
  window: {
    minimize: () => ipcRenderer.send('win:minimize'),
    close: () => ipcRenderer.send('win:close'),
    show: () => ipcRenderer.send('win:showMain'),
    hideToBackground: () => ipcRenderer.send('win:hideToBackground'),
    toggleMaximize: () => ipcRenderer.invoke('win:toggleMaximize'),
    isMaximized: () => ipcRenderer.invoke('win:isMaximized'),
    onStateChange: (callback) => {
      const listener = (_event, isMaximized) => {
        try { callback(!!isMaximized); } catch { /* ignore */ }
      };
      ipcRenderer.on('win:state', listener);
      return () => ipcRenderer.removeListener('win:state', listener);
    }
  }
});
