'use strict';

/**
 * NEXORA — themes.js (تحديث 1.2.0)
 * 1000 ثيم حقيقي مختلف: 20 عائلة أسلوبية × 50 درجة لكل عائلة.
 * كل عائلة لها هوية بصرية مختلفة فعلاً: خلفياتها، ألوانها، تباينها، توهجاتها
 * (ليست مجرد تدوير درجة اللون كما في الإصدار السابق).
 */
(function buildNexoraThemes() {
  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = Math.min(100, Math.max(0, s));
    l = Math.min(100, Math.max(0, l));
    const c = (1 - Math.abs((2 * l) / 100 - 1)) * (s / 100);
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l / 100 - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
    return '#' + to(r) + to(g) + to(b);
  }

  function makeVars(o) {
    return {
      '--bg': o.bg, '--bg-2': o.bg2,
      '--panel': o.panel, '--panel-2': o.panel2, '--panel-3': o.panel3,
      '--border': o.border, '--border-2': o.border2,
      '--text': o.text, '--text-2': o.text2, '--text-3': o.text3,
      '--blue': o.blue || o.acc2,
      '--ring': o.acc,
      '--hover-bg': o.hover || 'rgba(255,255,255,.06)',
      '--stage': o.stage || '#070b11',
      '--app-bg': o.appBg,
      '--mode-active-bg': o.modeBg,
      '--mode-active-ico': o.modeIco,
      '--red': o.acc, '--red-2': o.acc2, '--red-deep': o.accDeep,
      '--red-soft': o.accSoft, '--red-border': o.accBorder,
      '--yellow': o.acc, '--yellow-2': o.acc2, '--yellow-deep': o.accDeep,
      '--yellow-soft': o.accSoft, '--yellow-border': o.accBorder
    };
  }

  const STYLES = [];

  /* 1) نيون الليل — أسود عميق بألوان نيون متوهجة (الطيف الكامل عبر الدرجات) */
  STYLES.push({ id: 'neon', ar: 'نيون الليل', en: 'Night Neon', dark: true, fn: (v) => {
    const h = (v * 7.3) % 360;
    const h2 = (h + 40) % 360;
    const bg = hsl(240, 40, 4 + (v % 5));
    const acc = hsl(h, 100, 58);
    return makeVars({
      bg, bg2: hsl(240, 35, 9),
      panel: hsl(240, 30, 8), panel2: hsl(240, 28, 12), panel3: hsl(240, 26, 17),
      border: hsl(h, 45, 24), border2: hsl(h, 65, 35),
      text: hsl(h, 15, 96), text2: hsl(220, 14, 72), text3: hsl(220, 12, 54),
      acc, acc2: hsl(h2, 100, 64), accDeep: hsl(h, 90, 42), accSoft: hsl(h, 60, 14), accBorder: hsl(h, 70, 32),
      hover: 'rgba(255,255,255,.07)', blue: hsl((h + 180) % 360, 85, 60),
      appBg: 'radial-gradient(900px 480px at 85% -10%, ' + hsl(h, 85, 22) + ', transparent 60%), radial-gradient(800px 480px at 0% 110%, ' + hsl(h2, 80, 20) + ', transparent 60%), ' + bg,
      modeBg: 'linear-gradient(180deg, ' + hsl(h, 55, 16) + ', ' + hsl(h, 55, 11) + ')',
      modeIco: hsl(h, 70, 26)
    });
  } });

  /* 2) غروب — تدرّج دافئ (برتقالي/وردي/ذهبي) على بنفسجي داكن */
  STYLES.push({ id: 'sunset', ar: 'غروب', en: 'Sunset', dark: true, fn: (v) => {
    const h = 8 + (v % 30) + Math.floor(v / 10) * 7;
    const h2 = h + 28;
    const t = (v % 10) / 9;
    const bg = hsl(280, 38, 9 + t * 4);
    const acc = hsl(h, 94, 56 + (v % 4) * 3);
    return makeVars({
      bg, bg2: hsl(h2, 45, 16),
      panel: hsl(285, 30, 12), panel2: hsl(285, 28, 16), panel3: hsl(285, 26, 22),
      border: hsl(h2, 35, 26), border2: hsl(h2, 48, 36),
      text: hsl(32, 45, 95), text2: hsl(300, 15, 75), text3: hsl(300, 12, 57),
      acc, acc2: hsl(h2, 96, 62), accDeep: hsl(h - 6, 88, 42), accSoft: hsl(h2, 55, 17), accBorder: hsl(h2, 62, 35),
      hover: 'rgba(255,255,255,.07)', blue: hsl((h2 + 130) % 360, 70, 60),
      appBg: 'linear-gradient(200deg, ' + hsl(280, 45, 14) + ' 0%, ' + hsl(h, 60, 20) + ' 55%, ' + hsl(h2, 72, 25) + ' 100%)',
      modeBg: 'linear-gradient(180deg, ' + hsl(h, 60, 20) + ', ' + hsl(h, 55, 14) + ')',
      modeIco: hsl(h, 72, 30)
    });
  } });

  /* 3) محيط — أعماق زرقاء/تركوازية بتدرّج عمودي */
  STYLES.push({ id: 'ocean', ar: 'محيط', en: 'Ocean', dark: true, fn: (v) => {
    const h = 180 + (v % 42);
    const h2 = (h + 18) % 360;
    const bg = hsl(215, 58, 6 + (v % 5));
    const acc = hsl(h, 92, 52 + (v % 4) * 3);
    return makeVars({
      bg, bg2: hsl(210, 55, 11),
      panel: hsl(214, 52, 10), panel2: hsl(214, 50, 14), panel3: hsl(212, 46, 20),
      border: hsl(200, 45, 24), border2: hsl(h, 55, 36),
      text: hsl(195, 40, 94), text2: hsl(205, 22, 72), text3: hsl(205, 18, 55),
      acc, acc2: hsl(h2, 95, 60), accDeep: hsl(h - 10, 85, 38), accSoft: hsl(215, 55, 16), accBorder: hsl(h, 60, 34),
      hover: 'rgba(255,255,255,.07)', blue: hsl(h2, 95, 62),
      appBg: 'linear-gradient(180deg, ' + hsl(218, 62, 12) + ', ' + hsl(h, 70, 16) + ' 58%, ' + hsl(222, 66, 8) + ')',
      modeBg: 'linear-gradient(180deg, ' + hsl(h, 60, 18) + ', ' + hsl(218, 60, 13) + ')',
      modeIco: hsl(h, 72, 28)
    });
  } });

  /* 4) غابة — أخضر داكن وطحلبي بهوية طبيعية */
  STYLES.push({ id: 'forest', ar: 'غابة', en: 'Forest', dark: true, fn: (v) => {
    const h = 96 + (v % 52);
    const h2 = (h + 24) % 360;
    const bg = hsl(140, 32, 6 + (v % 5));
    const acc = hsl(h, 62, 48 + (v % 4) * 3);
    return makeVars({
      bg, bg2: hsl(135, 30, 11),
      panel: hsl(140, 26, 11), panel2: hsl(140, 25, 15), panel3: hsl(138, 22, 21),
      border: hsl(h, 30, 24), border2: hsl(h, 42, 35),
      text: hsl(110, 25, 93), text2: hsl(120, 14, 72), text3: hsl(120, 10, 55),
      acc, acc2: hsl(h2, 70, 58), accDeep: hsl(h - 12, 60, 36), accSoft: hsl(h, 40, 15), accBorder: hsl(h, 45, 33),
      hover: 'rgba(255,255,255,.06)', blue: hsl((h + 160) % 360, 65, 58),
      appBg: 'radial-gradient(1000px 520px at 90% -10%, ' + hsl(h, 45, 16) + ', transparent 60%), linear-gradient(180deg, ' + hsl(145, 35, 10) + ', ' + hsl(135, 30, 7) + ')',
      modeBg: 'linear-gradient(180deg, ' + hsl(h, 42, 18) + ', ' + hsl(h, 40, 13) + ')',
      modeIco: hsl(h, 50, 28)
    });
  } });

  /* 5) حلوى — باستيل ناعم فاتح جداً (وردي/بنفسجي حلو) */
  STYLES.push({ id: 'candy', ar: 'حلوى', en: 'Candy', dark: false, fn: (v) => {
    const h = 310 + (v % 50);
    const h2 = (h + 45) % 360;
    const bg = hsl(h, 70, 95 - (v % 3));
    const acc = hsl(h2, 78, 55 + (v % 3) * 2);
    return makeVars({
      bg, bg2: hsl(h2, 80, 92),
      panel: '#ffffff', panel2: hsl(h, 60, 97), panel3: hsl(h, 55, 91),
      border: hsl(h, 45, 86), border2: hsl(h, 50, 76),
      text: hsl(h2, 45, 24), text2: hsl(h2, 25, 46), text3: hsl(h2, 20, 64),
      acc, acc2: hsl(h, 82, 62), accDeep: hsl(h2, 70, 44), accSoft: hsl(h, 85, 93), accBorder: hsl(h, 75, 78),
      hover: 'rgba(255,255,255,.75)', blue: hsl(h2 + 40, 80, 58),
      appBg: 'radial-gradient(900px 460px at 85% -10%, ' + hsl(h, 85, 90) + ', transparent 62%), linear-gradient(160deg, ' + hsl(h2, 75, 96) + ', ' + hsl(h, 70, 92) + ')',
      modeBg: 'linear-gradient(180deg, ' + hsl(h, 85, 95) + ', ' + hsl(h, 80, 88) + ')',
      modeIco: hsl(h, 80, 86)
    });
  } });

  /* 6) ملكي — أسود فاخر بذهب ملكي */
  STYLES.push({ id: 'royal', ar: 'ملكي', en: 'Royal', dark: true, fn: (v) => {
    const h = 40 + (v % 12) * 1.2;
    const t = (v % 10) / 9;
    const bg = hsl(38, 22, 4 + t * 3);
    const acc = hsl(h, 78, 54 + (v % 5) * 2);
    return makeVars({
      bg, bg2: hsl(38, 20, 8),
      panel: hsl(38, 18, 7), panel2: hsl(38, 18, 11), panel3: hsl(38, 16, 16),
      border: hsl(h, 45, 22), border2: hsl(h, 60, 32),
      text: hsl(44, 35, 93), text2: hsl(42, 18, 70), text3: hsl(42, 14, 52),
      acc, acc2: hsl(h + 8, 85, 66), accDeep: hsl(h - 4, 72, 36), accSoft: hsl(h, 45, 13), accBorder: hsl(h, 55, 32),
      hover: 'rgba(255,236,170,.06)', blue: hsl(210, 55, 58),
      appBg: 'radial-gradient(1000px 500px at 50% -20%, ' + hsl(h, 55, 16) + ', transparent 62%), linear-gradient(180deg, ' + hsl(38, 20, 6) + ', ' + hsl(38, 22, 4) + ')',
      modeBg: 'linear-gradient(180deg, ' + hsl(h, 45, 16) + ', ' + hsl(h, 45, 10) + ')',
      modeIco: hsl(h, 55, 24)
    });
  } });

  /* 7) سايبر — أسود بنفسجي بتباين سماوي/وردي نيون */
  STYLES.push({ id: 'cyber', ar: 'سايبر', en: 'Cyber', dark: true, fn: (v) => {
    const h = 175 + (v % 25);
    const h2 = 300 + (v % 40);
    const t = (v % 10) / 9;
    const bg = hsl(265, 45, 4 + t * 3);
    const acc = hsl(h, 100, 58);
    return makeVars({
      bg, bg2: hsl(280, 45, 10),
      panel: hsl(265, 40, 7), panel2: hsl(265, 38, 11), panel3: hsl(265, 34, 16),
      border: hsl(h, 55, 24), border2: hsl(h2, 65, 38),
      text: hsl(190, 45, 95), text2: hsl(260, 18, 74), text3: hsl(260, 14, 55),
      acc, acc2: hsl(h2, 100, 66), accDeep: hsl(h, 90, 42), accSoft: hsl(280, 55, 14), accBorder: hsl(h, 70, 32),
      hover: 'rgba(255,255,255,.08)', blue: hsl(h, 100, 60),
      appBg: 'linear-gradient(135deg, ' + hsl(265, 55, 9) + ' 0%, ' + hsl(290, 60, 13) + ' 50%, ' + hsl(200, 55, 9) + ' 100%)',
      modeBg: 'linear-gradient(180deg, ' + hsl(h, 60, 16) + ', ' + hsl(280, 55, 11) + ')',
      modeIco: hsl(h2, 70, 26)
    });
  } });

  /* 8) ورق — كريمي دافئ بلمسة ورق قديمة (فاتح) */
  STYLES.push({ id: 'paper', ar: 'ورق', en: 'Paper', dark: false, fn: (v) => {
    const h = 26 + (v % 22);
    const bg = hsl(42, 55, 92 - (v % 4));
    const acc = hsl(h, 60, 42 + (v % 4) * 2);
    return makeVars({
      bg, bg2: hsl(46, 55, 96),
      panel: '#fffdf6', panel2: hsl(44, 50, 95), panel3: hsl(42, 45, 89),
      border: hsl(40, 35, 82), border2: hsl(38, 32, 72),
      text: hsl(28, 45, 18), text2: hsl(30, 28, 42), text3: hsl(32, 22, 60),
      acc, acc2: hsl(h + 14, 70, 52), accDeep: hsl(h - 8, 55, 32), accSoft: hsl(42, 60, 90), accBorder: hsl(38, 45, 72),
      hover: 'rgba(120,90,50,.08)', blue: hsl(205, 50, 48),
      appBg: 'radial-gradient(1000px 500px at 20% -10%, ' + hsl(46, 70, 96) + ', transparent 60%), linear-gradient(160deg, ' + hsl(42, 55, 93) + ', ' + hsl(38, 50, 88) + ')',
      modeBg: 'linear-gradient(180deg, ' + hsl(44, 60, 96) + ', ' + hsl(40, 55, 88) + ')',
      modeIco: hsl(40, 55, 84)
    });
  } });

  /* 9) اسكندنافي — رمادي/أزرق هادئ بلمسة بسيطة (فاتح) */
  STYLES.push({ id: 'nordic', ar: 'اسكندنافي', en: 'Nordic', dark: false, fn: (v) => {
    const h = 200 + (v % 40);
    const bg = hsl(210, 28, 95 - (v % 3));
    const acc = hsl(h, 55, 44 + (v % 4) * 2);
    return makeVars({
      bg, bg2: hsl(210, 30, 97),
      panel: '#ffffff', panel2: hsl(210, 32, 96), panel3: hsl(210, 28, 90),
      border: hsl(210, 25, 86), border2: hsl(210, 25, 76),
      text: hsl(215, 35, 20), text2: hsl(215, 20, 44), text3: hsl(215, 16, 62),
      acc, acc2: hsl((h + 35) % 360, 65, 55), accDeep: hsl(h, 55, 34), accSoft: hsl(210, 45, 91), accBorder: hsl(210, 45, 76),
      hover: 'rgba(30,60,90,.07)', blue: acc,
      appBg: 'linear-gradient(180deg, ' + hsl(210, 32, 96) + ', ' + hsl(212, 28, 92) + ')',
      modeBg: 'linear-gradient(180deg, ' + hsl(210, 45, 97) + ', ' + hsl(210, 40, 89) + ')',
      modeIco: hsl(210, 45, 86)
    });
  } });

  /* 10) قهوة — بني داكن دافئ بلمسة كراميل */
  STYLES.push({ id: 'coffee', ar: 'قهوة', en: 'Coffee', dark: true, fn: (v) => {
    const h = 18 + (v % 20);
    const bg = hsl(24, 30, 8 + (v % 4));
    const acc = hsl(h + 10, 62, 56 + (v % 4) * 2);
    return makeVars({
      bg, bg2: hsl(24, 28, 12),
      panel: hsl(24, 26, 11), panel2: hsl(24, 25, 15), panel3: hsl(24, 22, 21),
      border: hsl(26, 28, 24), border2: hsl(26, 32, 35),
      text: hsl(38, 40, 93), text2: hsl(30, 18, 72), text3: hsl(30, 14, 55),
      acc, acc2: hsl(h + 22, 70, 62), accDeep: hsl(h, 55, 36), accSoft: hsl(24, 40, 15), accBorder: hsl(26, 40, 33),
      hover: 'rgba(255,240,220,.06)', blue: hsl(200, 45, 56),
      appBg: 'radial-gradient(1000px 520px at 80% -10%, ' + hsl(28, 45, 16) + ', transparent 62%), linear-gradient(180deg, ' + hsl(24, 30, 10) + ', ' + hsl(24, 32, 7) + ')',
      modeBg: 'linear-gradient(180deg, ' + hsl(26, 42, 18) + ', ' + hsl(24, 40, 13) + ')',
      modeIco: hsl(26, 48, 28)
    });
  } });

  /* 11) لافندر — بنفسجي باستيل فاتح */
  STYLES.push({ id: 'lavender', ar: 'لافندر', en: 'Lavender', dark: false, fn: (v) => {
    const h = 255 + (v % 35);
    const bg = hsl(262, 48, 95 - (v % 3));
    const acc = hsl(h, 68, 54 + (v % 4) * 2);
    return makeVars({
      bg, bg2: hsl(266, 52, 92),
      panel: '#fefcff', panel2: hsl(262, 50, 97), panel3: hsl(262, 45, 91),
      border: hsl(262, 40, 86), border2: hsl(262, 42, 76),
      text: hsl(260, 40, 22), text2: hsl(260, 22, 46), text3: hsl(260, 18, 64),
      acc, acc2: hsl((h + 30) % 360, 75, 64), accDeep: hsl(h, 58, 42), accSoft: hsl(262, 70, 93), accBorder: hsl(262, 60, 78),
      hover: 'rgba(90,70,160,.07)', blue: hsl(210, 70, 58),
      appBg: 'radial-gradient(900px 460px at 85% -10%, ' + hsl(266, 70, 91) + ', transparent 62%), linear-gradient(160deg, ' + hsl(258, 60, 96) + ', ' + hsl(268, 55, 90) + ')',
      modeBg: 'linear-gradient(180deg, ' + hsl(262, 70, 96) + ', ' + hsl(262, 65, 88) + ')',
      modeIco: hsl(262, 65, 85)
    });
  } });

  /* 12) نعناع — أخضر منعش فاتح */
  STYLES.push({ id: 'mint', ar: 'نعناع', en: 'Mint', dark: false, fn: (v) => {
    const h = 148 + (v % 34);
    const bg = hsl(160, 42, 94 - (v % 3));
    const acc = hsl(h, 62, 38 + (v % 4) * 2);
    return makeVars({
      bg, bg2: hsl(155, 45, 91),
      panel: '#fbfefc', panel2: hsl(155, 40, 96), panel3: hsl(155, 36, 89),
      border: hsl(155, 30, 84), border2: hsl(155, 32, 74),
      text: hsl(160, 42, 16), text2: hsl(160, 20, 40), text3: hsl(160, 16, 58),
      acc, acc2: hsl((h + 28) % 360, 66, 48), accDeep: hsl(h, 55, 28), accSoft: hsl(155, 55, 90), accBorder: hsl(155, 45, 74),
      hover: 'rgba(20,90,60,.07)', blue: hsl(195, 70, 48),
      appBg: 'linear-gradient(180deg, ' + hsl(152, 48, 95) + ', ' + hsl(162, 42, 89) + ')',
      modeBg: 'linear-gradient(180deg, ' + hsl(155, 60, 96) + ', ' + hsl(155, 52, 87) + ')',
      modeIco: hsl(155, 52, 84)
    });
  } });

  /* 13) قرمزي — أسود بلمسة حمراء قوية */
  STYLES.push({ id: 'crimson', ar: 'قرمزي', en: 'Crimson', dark: true, fn: (v) => {
    const h = 350 + (v % 22);
    const bg = hsl(0, 32, 5 + (v % 4));
    const acc = hsl(h, 86, 52 + (v % 4) * 2);
    return makeVars({
      bg, bg2: hsl(0, 30, 9),
      panel: hsl(0, 28, 8), panel2: hsl(0, 26, 12), panel3: hsl(0, 24, 17),
      border: hsl(h, 40, 22), border2: hsl(h, 55, 34),
      text: hsl(20, 25, 94), text2: hsl(0, 14, 72), text3: hsl(0, 12, 54),
      acc, acc2: hsl((h + 20) % 360, 92, 62), accDeep: hsl(h, 78, 38), accSoft: hsl(0, 45, 14), accBorder: hsl(h, 55, 32),
      hover: 'rgba(255,255,255,.07)', blue: hsl(205, 60, 58),
      appBg: 'radial-gradient(1000px 520px at 85% -10%, ' + hsl(h, 60, 18) + ', transparent 62%), linear-gradient(180deg, ' + hsl(0, 30, 8) + ', ' + hsl(0, 34, 5) + ')',
      modeBg: 'linear-gradient(180deg, ' + hsl(h, 50, 16) + ', ' + hsl(h, 50, 11) + ')',
      modeIco: hsl(h, 58, 26)
    });
  } });

  /* 14) جليد — أزرق ثلجي فاتح */
  STYLES.push({ id: 'ice', ar: 'جليد', en: 'Ice', dark: false, fn: (v) => {
    const h = 188 + (v % 32);
    const bg = hsl(200, 55, 96 - (v % 3));
    const acc = hsl(h, 80, 42 + (v % 4) * 2);
    return makeVars({
      bg, bg2: hsl(196, 60, 94),
      panel: '#ffffff', panel2: hsl(200, 55, 97), panel3: hsl(200, 45, 91),
      border: hsl(200, 40, 86), border2: hsl(200, 40, 76),
      text: hsl(210, 50, 16), text2: hsl(208, 25, 42), text3: hsl(208, 20, 60),
      acc, acc2: hsl((h + 25) % 360, 85, 55), accDeep: hsl(h, 70, 30), accSoft: hsl(200, 70, 92), accBorder: hsl(200, 60, 76),
      hover: 'rgba(30,100,150,.07)', blue: acc,
      appBg: 'radial-gradient(1000px 500px at 80% -10%, ' + hsl(195, 80, 94) + ', transparent 62%), linear-gradient(180deg, ' + hsl(200, 58, 97) + ', ' + hsl(204, 52, 91) + ')',
      modeBg: 'linear-gradient(180deg, ' + hsl(200, 70, 97) + ', ' + hsl(200, 60, 88) + ')',
      modeIco: hsl(200, 60, 85)
    });
  } });

  /* 15) صحراء — رملي دافئ */
  STYLES.push({ id: 'desert', ar: 'صحراء', en: 'Desert', dark: false, fn: (v) => {
    const h = 16 + (v % 26);
    const bg = hsl(36, 52, 91 - (v % 4));
    const acc = hsl(h, 82, 46 + (v % 4) * 2);
    return makeVars({
      bg, bg2: hsl(40, 55, 94),
      panel: '#fffaf0', panel2: hsl(38, 50, 94), panel3: hsl(36, 45, 87),
      border: hsl(34, 38, 80), border2: hsl(32, 36, 69),
      text: hsl(24, 45, 18), text2: hsl(26, 28, 42), text3: hsl(28, 22, 58),
      acc, acc2: hsl(h + 18, 85, 54), accDeep: hsl(h - 6, 70, 33), accSoft: hsl(38, 65, 88), accBorder: hsl(32, 50, 70),
      hover: 'rgba(120,80,30,.08)', blue: hsl(200, 55, 46),
      appBg: 'radial-gradient(1000px 520px at 15% -10%, ' + hsl(45, 75, 95) + ', transparent 60%), linear-gradient(160deg, ' + hsl(38, 55, 92) + ', ' + hsl(30, 52, 85) + ')',
      modeBg: 'linear-gradient(180deg, ' + hsl(38, 65, 95) + ', ' + hsl(34, 58, 86) + ')',
      modeIco: hsl(34, 58, 83)
    });
  } });

  /* 16) وردي — رمادي وردي ناعم (فاتح) */
  STYLES.push({ id: 'rose', ar: 'وردي', en: 'Rose', dark: false, fn: (v) => {
    const h = 334 + (v % 26);
    const bg = hsl(340, 34, 94 - (v % 3));
    const acc = hsl(h, 72, 50 + (v % 4) * 2);
    return makeVars({
      bg, bg2: hsl(342, 40, 92),
      panel: '#fffbfc', panel2: hsl(340, 38, 96), panel3: hsl(340, 32, 90),
      border: hsl(340, 28, 85), border2: hsl(340, 30, 75),
      text: hsl(338, 40, 20), text2: hsl(338, 22, 44), text3: hsl(338, 18, 62),
      acc, acc2: hsl((h + 30) % 360, 78, 58), accDeep: hsl(h, 62, 38), accSoft: hsl(340, 60, 92), accBorder: hsl(340, 52, 77),
      hover: 'rgba(150,40,80,.07)', blue: hsl(210, 65, 55),
      appBg: 'radial-gradient(900px 460px at 85% -10%, ' + hsl(340, 60, 92) + ', transparent 62%), linear-gradient(160deg, ' + hsl(336, 38, 95) + ', ' + hsl(346, 34, 90) + ')',
      modeBg: 'linear-gradient(180deg, ' + hsl(340, 60, 96) + ', ' + hsl(340, 52, 88) + ')',
      modeIco: hsl(340, 52, 85)
    });
  } });

  /* 17) ماتريكس — أخضر طرفية على أسود مطلق */
  STYLES.push({ id: 'matrix', ar: 'ماتريكس', en: 'Matrix', dark: true, fn: (v) => {
    const h = 112 + (v % 18);
    const bg = hsl(130, 40, 2 + (v % 3));
    const acc = hsl(h, 100, 48 + (v % 4) * 3);
    return makeVars({
      bg, bg2: hsl(130, 40, 6),
      panel: hsl(130, 34, 5), panel2: hsl(130, 32, 9), panel3: hsl(130, 30, 14),
      border: hsl(h, 55, 20), border2: hsl(h, 70, 30),
      text: hsl(h, 60, 88), text2: hsl(h, 30, 64), text3: hsl(h, 22, 46),
      acc, acc2: hsl(h + 14, 100, 56), accDeep: hsl(h, 90, 34), accSoft: hsl(h, 60, 10), accBorder: hsl(h, 70, 26),
      hover: 'rgba(120,255,150,.07)', blue: hsl(h, 90, 52),
      appBg: 'radial-gradient(1000px 520px at 50% -20%, ' + hsl(h, 80, 12) + ', transparent 62%), linear-gradient(180deg, ' + hsl(130, 45, 4) + ', #010401)',
      modeBg: 'linear-gradient(180deg, ' + hsl(h, 65, 13) + ', ' + hsl(h, 65, 8) + ')',
      modeIco: hsl(h, 75, 20)
    });
  } });

  /* 18) فيبورويف — تدرّج بنفسجي/وردي/سماوي مع نيون */
  STYLES.push({ id: 'vapor', ar: 'فيبورويف', en: 'Vaporwave', dark: true, fn: (v) => {
    const h = 305 + (v % 30);
    const h2 = 180 + (v % 30);
    const t = (v % 10) / 9;
    const bg = hsl(265, 55, 8 + t * 4);
    const acc = hsl(h, 100, 66);
    return makeVars({
      bg, bg2: hsl(h2, 60, 16),
      panel: hsl(268, 45, 11), panel2: hsl(268, 42, 15), panel3: hsl(266, 38, 22),
      border: hsl(h, 55, 28), border2: hsl(h2, 65, 38),
      text: hsl(300, 30, 96), text2: hsl(270, 20, 78), text3: hsl(270, 16, 60),
      acc, acc2: hsl(h2, 100, 62), accDeep: hsl(h, 88, 46), accSoft: hsl(268, 60, 16), accBorder: hsl(h2, 70, 34),
      hover: 'rgba(255,255,255,.08)', blue: hsl(h2, 100, 62),
      appBg: 'linear-gradient(120deg, #1b0b33 0%, ' + hsl(h, 70, 22) + ' 45%, ' + hsl(h2, 75, 20) + ' 100%)',
      modeBg: 'linear-gradient(180deg, ' + hsl(h, 65, 20) + ', ' + hsl(268, 60, 13) + ')',
      modeIco: hsl(h2, 70, 28)
    });
  } });

  /* 19) أحادي — تدرّجات رمادية خالصة (بدون ألوان) */
  STYLES.push({ id: 'mono', ar: 'أحادي', en: 'Mono', dark: false, fn: (v) => {
    const dark = v < 25;
    const t = (v % 25) / 24;
    if (dark) {
      const bgL = 4 + t * 8;
      const acc = hsl(0, 0, 78 - t * 20);
      return makeVars({
        bg: hsl(0, 0, bgL), bg2: hsl(0, 0, bgL + 4),
        panel: hsl(0, 0, bgL + 4), panel2: hsl(0, 0, bgL + 8), panel3: hsl(0, 0, bgL + 14),
        border: hsl(0, 0, bgL + 18), border2: hsl(0, 0, bgL + 28),
        text: hsl(0, 0, 95), text2: hsl(0, 0, 70), text3: hsl(0, 0, 52),
        acc, acc2: hsl(0, 0, 88 - t * 18), accDeep: hsl(0, 0, 45), accSoft: hsl(0, 0, bgL + 12), accBorder: hsl(0, 0, bgL + 30),
        hover: 'rgba(255,255,255,.07)', blue: hsl(0, 0, 72),
        appBg: 'linear-gradient(180deg, ' + hsl(0, 0, bgL + 3) + ', ' + hsl(0, 0, bgL) + ')',
        modeBg: 'linear-gradient(180deg, ' + hsl(0, 0, bgL + 14) + ', ' + hsl(0, 0, bgL + 9) + ')',
        modeIco: hsl(0, 0, bgL + 22)
      });
    }
    const bgL = 97 - t * 6;
    const acc = hsl(0, 0, 18 + t * 22);
    return makeVars({
      bg: hsl(0, 0, bgL), bg2: hsl(0, 0, bgL + 1),
      panel: '#ffffff', panel2: hsl(0, 0, bgL + 1), panel3: hsl(0, 0, bgL - 6),
      border: hsl(0, 0, bgL - 10), border2: hsl(0, 0, bgL - 20),
      text: hsl(0, 0, 12), text2: hsl(0, 0, 38), text3: hsl(0, 0, 58),
      acc, acc2: hsl(0, 0, 34 + t * 22), accDeep: hsl(0, 0, 10), accSoft: hsl(0, 0, bgL - 4), accBorder: hsl(0, 0, bgL - 24),
      hover: 'rgba(0,0,0,.06)', blue: hsl(0, 0, 40),
      appBg: 'linear-gradient(180deg, ' + hsl(0, 0, bgL + 2) + ', ' + hsl(0, 0, bgL - 3) + ')',
      modeBg: 'linear-gradient(180deg, #ffffff, ' + hsl(0, 0, bgL - 6) + ')',
      modeIco: hsl(0, 0, bgL - 10)
    });
  } });

  /* 20) كهرماني — أسود دافئ بوهج كهرماني/عسلي */
  STYLES.push({ id: 'amber', ar: 'كهرماني', en: 'Amber', dark: true, fn: (v) => {
    const h = 28 + (v % 20);
    const t = (v % 10) / 9;
    const bg = hsl(30, 26, 5 + t * 4);
    const acc = hsl(h, 92, 54 + (v % 4) * 2);
    return makeVars({
      bg, bg2: hsl(30, 26, 9),
      panel: hsl(30, 24, 8), panel2: hsl(30, 22, 12), panel3: hsl(30, 20, 17),
      border: hsl(h, 45, 23), border2: hsl(h, 60, 34),
      text: hsl(42, 35, 94), text2: hsl(36, 20, 72), text3: hsl(36, 16, 54),
      acc, acc2: hsl(h + 14, 96, 64), accDeep: hsl(h, 82, 38), accSoft: hsl(30, 45, 13), accBorder: hsl(h, 60, 32),
      hover: 'rgba(255,220,150,.07)', blue: hsl(205, 60, 58),
      appBg: 'radial-gradient(1000px 520px at 50% -20%, ' + hsl(h, 70, 18) + ', transparent 62%), linear-gradient(180deg, ' + hsl(30, 26, 7) + ', ' + hsl(30, 30, 4) + ')',
      modeBg: 'linear-gradient(180deg, ' + hsl(h, 55, 17) + ', ' + hsl(h, 52, 11) + ')',
      modeIco: hsl(h, 60, 26)
    });
  } });

  /* =========================================================================
   *  تنويع قوي + أسماء فريدة لكل الثيمات (1000 اسم مختلف)
   * ========================================================================= */

  // تحويل hex → HSL والعكس لتوزيع الألوان
  function hexToHsl(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return null;
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return [h * 360, s * 100, l * 100];
  }
  function adj(hex, dh, ds, dl) {
    const c = hexToHsl(hex);
    if (!c) return hex;
    return hsl(c[0] + dh, c[1] + ds, c[2] + dl);
  }
  function adjBgString(str, dh, ds, dl) {
    if (typeof str !== 'string') return str;
    return str.replace(/#[0-9a-fA-F]{6}/g, (m) => adj(m, dh, ds, dl));
  }
  function tuneVars(vars, v) {
    const tp = (v - 24.5) / 24.5;          // -1..1
    const dhAcc = tp * 70;                  // توزيع لوني واسع (حتى ±70 درجة) لتمييز الدرجات
    const dhBg = dhAcc * 0.72;
    const dhPanel = dhAcc * 0.55;
    const dsA = ((v % 7) - 3) * 5;
    const dlA = ((v % 5) - 2) * 3.2;
    const dlBg = ((v % 9) - 4) * 1.1;
    const out = {};
    for (const k of Object.keys(vars)) {
      if (k === '--app-bg' || k === '--mode-active-bg') {
        out[k] = adjBgString(vars[k], dhBg, dsA * 0.25, dlBg * 0.4);
      } else if (k === '--red' || k === '--yellow' || k === '--red-2' || k === '--yellow-2' || k === '--ring' || k === '--blue') {
        out[k] = adj(vars[k], dhAcc, dsA, dlA);
      } else if (k === '--red-deep' || k === '--yellow-deep' || k === '--red-soft' || k === '--yellow-soft' || k === '--red-border' || k === '--yellow-border' || k === '--mode-active-ico') {
        out[k] = adj(vars[k], dhAcc, dsA * 0.8, dlA * 0.8);
      } else if (k === '--bg' || k === '--bg-2' || k === '--panel' || k === '--panel-2' || k === '--panel-3' || k === '--border' || k === '--border-2') {
        out[k] = adj(vars[k], k.indexOf('border') >= 0 ? dhBg : dhPanel, 0, dlBg);
      } else if (k === '--text' || k === '--text-2' || k === '--text-3') {
        out[k] = adj(vars[k], dhBg * 0.6, 0, 0);
      } else {
        out[k] = vars[k];
      }
    }
    return out;
  }

  // أسماء فريدة: 25 × 40 = 1000 اسم مختلف (لا يتكرر أي اسم)
  const NAME_NOUNS = ['فجر', 'غسق', 'ليل', 'سحر', 'شفق', 'أفق', 'محيط', 'موج', 'برق', 'رعد', 'نجم', 'قمر', 'سحاب', 'ظل', 'نسيم', 'ياقوت', 'عقيق', 'زمرد', 'لؤلؤ', 'مرجان', 'كثيب', 'وادي', 'شاطئ', 'نهر', 'فضاء'];
  const NAME_ADJS = ['أزرق', 'أرجواني', 'زمردي', 'ياقوتي', 'ذهبي', 'فضي', 'نحاسي', 'سماوي', 'بحري', 'ناري', 'ثلجي', 'زهري', 'ربيعي', 'خريفي', 'صيفي', 'شتوي', 'ليلي', 'نهاري', 'فجري', 'غسقي', 'ناعم', 'حاد', 'هادئ', 'ساطع', 'خافت', 'عميق', 'لامع', 'مطفي', 'دافئ', 'بارد', 'ملكي', 'ساحر', 'براق', 'حالم', 'غامض', 'سينمائي', 'حريري', 'مخملي', 'ندي', 'عتيق'];

  // الأسماء الإنجليزية (نفس التوليد: 25 × 40 = 1000 اسم فريد)
  const NAME_NOUNS_EN = ["Dawn","Dusk","Night","Magic","Twilight","Horizon","Ocean","Wave","Lightning","Thunder","Star","Moon","Cloud","Shade","Breeze","Ruby","Agate","Emerald","Pearl","Coral","Dune","Valley","Beach","River","Space"];
  const NAME_ADJS_EN = ["Blue","Purple","Emerald","Ruby","Golden","Silver","Copper","Sky","Marine","Fiery","Icy","Floral","Spring","Autumn","Summer","Winter","Nightly","Daily","Dawn","Dusk","Soft","Sharp","Calm","Bright","Dim","Deep","Glossy","Matte","Warm","Cold","Royal","Magical","Shiny","Dreamy","Mysterious","Cinematic","Silky","Velvety","Dewy","Vintage"];

  const themes = [];
  let ti = 0;
  for (const st of STYLES) {
    for (let v = 0; v < 50; v++) {
      const vars = tuneVars(st.fn(v), v);
      const noun = NAME_NOUNS[Math.floor(ti / NAME_ADJS.length) % NAME_NOUNS.length];
      const adjective = NAME_ADJS[ti % NAME_ADJS.length];
      themes.push({
        id: st.id + '-' + (v + 1),
        name: noun + ' ' + adjective,
        en: NAME_NOUNS_EN[Math.floor(ti / NAME_ADJS_EN.length) % NAME_NOUNS_EN.length] + ' ' + NAME_ADJS_EN[ti % NAME_ADJS_EN.length],
        dark: !!st.dark,
        style: st.id,
        styleAr: st.ar,
        styleEn: st.en || '',
        vars
      });
      ti++;
    }
  }
  window.NX_THEMES = themes;
  window.NX_THEME_STYLES = STYLES.map((s) => ({ id: s.id, ar: s.ar, en: s.en || '' }));
})();
