'use strict';

/**
 * NEXORA — fx.js  (تحديث 4.6)
 * محرك أشكال وإطارات الفيس كام:
 *  - 100 شكل كمسار قصّ (clip) يُستخدم في المعاينة وفي التسجيل معاً.
 *  - 93 إطاراً عاماً + 200 إطار خاص لكل شكل (100 × 200 = 20,000) = 20,093 إطاراً.
 *  - الإطارات الخاصة تُرسم بألوان قابلة للتحكم (أساسي + ثانوي) لكل شكل.
 *  - كل الأشكال تُولَّد كنقاط محيطية (outline) تسمح للإطارات بالالتفاف حولها
 *    (سلاسل، حبال، أزهار، شرارات، HUD ... إلخ).
 */

/* ============================ الأشكال (100) ============================ */

const SHAPES = [
  { id: 'circle', ar: 'دائرة', en: 'Circle', aspect: 1 },
  { id: 'rounded-square', ar: 'مربع بحواف دائرية', en: 'Rounded Square', aspect: 1 },
  { id: 'rectangle', ar: 'مستطيل', en: 'Rectangle', aspect: 16 / 9 },
  { id: 'square', ar: 'مربع', en: 'Square', aspect: 1 },
  { id: 'hexagon', ar: 'سداسي', en: 'Hexagon', aspect: 1 },
  { id: 'diamond', ar: 'معيّن', en: 'Diamond', aspect: 1 },
  { id: 'oval', ar: 'بيضاوي', en: 'Oval', aspect: 0.78 },
  { id: 'heart', ar: 'قلب', en: 'Heart', aspect: 1 },
  { id: 'star', ar: 'نجمة', en: 'Star', aspect: 1 },
  { id: 'triangle', ar: 'مثلث', en: 'Triangle', aspect: 1.12 },
  { id: 'pentagon', ar: 'خماسي', en: 'Pentagon', aspect: 1 },
  { id: 'octagon', ar: 'ثماني', en: 'Octagon', aspect: 1 },
  { id: 'cross', ar: 'صليب', en: 'Cross', aspect: 1 },
  { id: 'shield', ar: 'درع', en: 'Shield', aspect: 0.92 },
  { id: 'teardrop', ar: 'قطرة', en: 'Teardrop', aspect: 0.84 },
  { id: 'cloud', ar: 'سحابة', en: 'Cloud', aspect: 1 },
  { id: 'blob', ar: 'فقاعة', en: 'Blob', aspect: 1 },
  { id: 'arch', ar: 'قوس', en: 'Arch', aspect: 0.82 },
  { id: 'parallelogram', ar: 'متوازي أضلاع', en: 'Parallelogram', aspect: 1.05 },
  { id: 'badge', ar: 'شارة', en: 'Badge', aspect: 1 },
  { id: 'squircle', ar: 'مربع ناعم', en: 'Squircle', aspect: 1 },
  { id: 'capsule', ar: 'كبسولة', en: 'Capsule', aspect: 1.55 },
  { id: 'trapezoid', ar: 'شبه منحرف', en: 'Trapezoid', aspect: 1.15 },
  { id: 'crescent', ar: 'هلال', en: 'Crescent', aspect: 1 },
  { id: 'flower', ar: 'زهرة', en: 'Flower', aspect: 1 },
  { id: 'clover', ar: 'برسيم', en: 'Clover', aspect: 1 },
  { id: 'leaf', ar: 'ورقة', en: 'Leaf', aspect: 1.15 },
  { id: 'gear', ar: 'ترس', en: 'Gear', aspect: 1 },
  { id: 'egg', ar: 'بيضة', en: 'Egg', aspect: 0.78 },
  { id: 'speech', ar: 'فقاعة كلام', en: 'Speech Bubble', aspect: 1.15 },
  { id: 'crown', ar: 'تاج', en: 'Crown', aspect: 1.15 },
  { id: 'butterfly', ar: 'فراشة', en: 'Butterfly', aspect: 1.1 },
  { id: 'house', ar: 'منزل', en: 'House', aspect: 1 },
  { id: 'arrow', ar: 'سهم', en: 'Arrow', aspect: 1.1 },
  { id: 'bolt', ar: 'صاعقة', en: 'Bolt', aspect: 0.8 },
  { id: 'burst', ar: 'انفجار', en: 'Burst', aspect: 1 },
  { id: 'bowtie', ar: 'فيونكة', en: 'Bowtie', aspect: 1.2 },
  { id: 'kite', ar: 'طائرة ورقية', en: 'Kite', aspect: 0.85 },
  { id: 'star6', ar: 'نجمة سداسية', en: 'Six-Star', aspect: 1 },
  { id: 'banner', ar: 'لافتة', en: 'Banner', aspect: 1.35 }
];

/* ============================ الإطارات (93) ============================ */

const FRAME_GROUPS = [
  ['الأساسية', 'Basic', [
    ['none', 'بدون إطار', 'None'],
    ['thin-white', 'أبيض رفيع', 'Thin White'],
    ['thin-black', 'أسود رفيع', 'Thin Black'],
    ['thick-white', 'أبيض سميك', 'Thick White'],
    ['thick-black', 'أسود سميك', 'Thick Black'],
    ['matte-black', 'أسود مطفي عريض', 'Matte Black'],
    ['matte-white', 'أبيض مطفي عريض', 'Matte White'],
    ['sticker', 'ملصق', 'Sticker'],
    ['offset-outline', 'حدّ مزاح', 'Offset Outline'],
    ['double-white', 'حلقة مزدوجة بيضاء', 'Double White']
  ]],
  ['المعدنية', 'Metallic', [
    ['gold', 'ذهبي', 'Gold'],
    ['silver', 'فضي', 'Silver'],
    ['rose-gold', 'ذهبي وردي', 'Rose Gold'],
    ['copper', 'نحاسي', 'Copper'],
    ['chrome', 'كروم', 'Chrome'],
    ['bronze', 'برونزي', 'Bronze'],
    ['pearl', 'لؤلؤي', 'Pearl'],
    ['holographic', 'هولوغرافي', 'Holographic'],
    ['double-gold', 'ذهبي مزدوج', 'Double Gold'],
    ['double-silver', 'فضي مزدوج', 'Double Silver']
  ]],
  ['النيون والتدرّجات', 'Neon & Gradients', [
    ['neon-cyan', 'نيون سماوي', 'Neon Cyan'],
    ['neon-magenta', 'نيون وردي', 'Neon Magenta'],
    ['neon-green', 'نيون أخضر', 'Neon Green'],
    ['neon-violet', 'نيون بنفسجي', 'Neon Violet'],
    ['neon-red', 'نيون أحمر', 'Neon Red'],
    ['neon-yellow', 'نيون أصفر', 'Neon Yellow'],
    ['white-glow', 'توهج أبيض', 'White Glow'],
    ['gradient-violet-pink', 'تدرّج بنفسجي-وردي', 'Gradient Violet-Pink'],
    ['gradient-blue-cyan', 'تدرّج أزرق-سماوي', 'Gradient Blue-Cyan'],
    ['gradient-sunset', 'تدرّج غروب', 'Gradient Sunset'],
    ['gradient-rainbow', 'تدرّج قوس قزح', 'Gradient Rainbow'],
    ['gradient-ocean', 'تدرّج محيط', 'Gradient Ocean'],
    ['gradient-fire', 'تدرّج ناري', 'Gradient Fire']
  ]],
  ['الأنماط', 'Patterns', [
    ['diagonal-stripes', 'خطوط قطرية', 'Diagonal Stripes'],
    ['polka-dots', 'نقاط', 'Polka Dots'],
    ['checkered', 'مربّعات', 'Checkered'],
    ['stars', 'نجوم', 'Stars'],
    ['hearts', 'قلوب', 'Hearts'],
    ['confetti', 'قصاصات', 'Confetti'],
    ['glitter', 'برّاق', 'Glitter'],
    ['dashed', 'متقطّع', 'Dashed'],
    ['dotted', 'منقّط', 'Dotted'],
    ['waves-line', 'موجات', 'Waves Line']
  ]],
  ['الخامات', 'Textures', [
    ['wood', 'خشب', 'Wood'],
    ['marble', 'رخام', 'Marble'],
    ['carbon-fiber', 'كربون', 'Carbon Fiber'],
    ['leather', 'جلد', 'Leather'],
    ['denim', 'جينز', 'Denim'],
    ['brick', 'طوب', 'Brick'],
    ['stone', 'حجر', 'Stone'],
    ['bamboo', 'خيزران', 'Bamboo'],
    ['paper', 'ورق', 'Paper'],
    ['frosted-glass', 'زجاج مصنفر', 'Frosted Glass']
  ]]
];

FRAME_GROUPS.push(
  ['الموضوعات', 'Themes', [
    ['flames', 'لهب', 'Flames'],
    ['ice', 'جليد', 'Ice'],
    ['lightning', 'برق', 'Lightning'],
    ['water-waves', 'أمواج ماء', 'Water Waves'],
    ['leaves', 'أوراق شجر', 'Leaves'],
    ['flowers', 'ورود', 'Flowers'],
    ['clouds', 'غيوم', 'Clouds'],
    ['galaxy', 'مجرّة', 'Galaxy'],
    ['pixel-retro', 'بكسل', 'Pixel Retro'],
    ['halftone', 'كوميكس', 'Halftone']
  ]],
  ['التقنية HUD', 'Tech HUD', [
    ['hud-corners', 'زوايا HUD', 'HUD Corners'],
    ['full-hud', 'إطار HUD كامل', 'Full HUD'],
    ['focus-brackets', 'أقواس تركيز', 'Focus Brackets'],
    ['scanlines', 'خطوط مسح', 'Scanlines'],
    ['circuit', 'دوائر إلكترونية', 'Circuit'],
    ['cyber-grid', 'شبكة سايبر', 'Cyber Grid'],
    ['crosshair', 'زوايا تصويب', 'Crosshair'],
    ['rec-ring', 'حلقة تسجيل حمراء', 'REC Ring'],
    ['viewfinder', 'عدسة تصوير', 'Viewfinder'],
    ['blueprint', 'مخطط', 'Blueprint']
  ]],
  ['الأخيرة', 'Final', [
    ['rope', 'حبل', 'Rope'],
    ['chain', 'سلسلة', 'Chain'],
    ['film-strip', 'شريط فيلم', 'Film Strip'],
    ['polaroid', 'بولارويد', 'Polaroid']
  ]]
);

FRAME_GROUPS.push(
  ['جديدة ومميزة', 'New & Special', [
    ['amber-glow', 'توهج كهرماني', 'Amber Glow'],
    ['sun-gold', 'ذهبي مشمس', 'Sun Gold'],
    ['triple-line', 'خط ثلاثي', 'Triple Line'],
    ['dashed-amber', 'متقطّع كهرماني', 'Dashed Amber'],
    ['rainbow-dash', 'قوس قزح متقطّع', 'Rainbow Dash'],
    ['sunburst', 'أشعة الشمس', 'Sunburst'],
    ['candy-cane', 'حلوى القصب', 'Candy Cane'],
    ['zebra', 'مخطّط', 'Zebra'],
    ['sparkle', 'بريق', 'Sparkle'],
    ['fireflies', 'يراعات', 'Fireflies'],
    ['bubbles', 'فقاعات', 'Bubbles'],
    ['petals', 'بتلات', 'Petals'],
    ['snow', 'ثلج', 'Snow'],
    ['gold-corners', 'زوايا ذهبية', 'Gold Corners'],
    ['scan-beam', 'شعاع ماسح', 'Scan Beam'],
    ['aurora', 'شفق', 'Aurora']
  ]]
);

const FRAMES = [];
for (const [groupAr, groupEn, items] of FRAME_GROUPS) {
  for (const [id, ar, en] of items) {
    FRAMES.push({ id, ar, en, groupAr, groupEn });
  }
}

function nxShapeInfo(shapeId) {
  return SHAPES.find((s) => s.id === shapeId) || SHAPES[0];
}

function nxFrameInfo(frameId) {
  return FRAMES.find((f) => f.id === frameId)
    || (typeof SHAPE_FRAMES !== 'undefined' ? SHAPE_FRAMES.find((f) => f.id === frameId) : null)
    || FRAMES[0];
}

/* =========================================================================
 *  أدوات هندسية
 * ========================================================================= */
const NX_TAU = Math.PI * 2;

function nxClamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

function nxSeeded(seed) {
  let s = (seed | 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function nxNorm(raw, pad = 0.02) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of raw) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const w = maxX - minX || 1;
  const h = maxY - minY || 1;
  const span = 1 - pad * 2;
  // نحافظ على النسبة داخل المربع مع توسيط
  const k = Math.min(span / w, span / h);
  const ox = (1 - w * k) / 2;
  const oy = (1 - h * k) / 2;
  return raw.map(([x, y]) => [ox + (x - minX) * k, oy + (y - minY) * k]);
}

function nxArc(cx, cy, rx, ry, a0, a1, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return out;
}

function nxLine(x1, y1, x2, y2, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = i / n;
    out.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
  }
  return out;
}

function nxQuad(p0, c, p1, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]);
  }
  return out;
}

function nxCubic(p0, c1, c2, p1, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
      u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1]
    ]);
  }
  return out;
}

function nxPoly(verts, sub = 12) {
  const out = [];
  for (let i = 0; i < verts.length; i++) {
    const [x1, y1] = verts[i];
    const [x2, y2] = verts[(i + 1) % verts.length];
    for (let k = 0; k < sub; k++) {
      const t = k / sub;
      out.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
    }
  }
  return out;
}

function nxRegular(n, rotDeg = 0, rx = 0.5, ry = 0.5) {
  const verts = [];
  for (let i = 0; i < n; i++) {
    const a = (rotDeg * Math.PI) / 180 + (i * NX_TAU) / n;
    verts.push([0.5 + rx * Math.cos(a), 0.5 + ry * Math.sin(a)]);
  }
  return nxPoly(verts, 14);
}

function nxRoundRect(x0, y0, x1, y1, r, seg = 10) {
  const w = x1 - x0;
  const h = y1 - y0;
  const rr = Math.min(r, w / 2, h / 2);
  if (rr <= 0.0001) {
    return nxPoly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 14);
  }
  const out = [];
  const push = (pts) => { for (const p of pts) out.push(p); };
  push(nxArc(x1 - rr, y0 + rr, rr, rr, -Math.PI / 2, 0, seg));          // أعلى يمين
  push(nxArc(x1 - rr, y1 - rr, rr, rr, 0, Math.PI / 2, seg));            // أسفل يمين
  push(nxArc(x0 + rr, y1 - rr, rr, rr, Math.PI / 2, Math.PI, seg));      // أسفل يسار
  push(nxArc(x0 + rr, y0 + rr, rr, rr, Math.PI, Math.PI * 1.5, seg));    // أعلى يسار
  // إضافة نقاط على الحواف المستقيمة الطويلة لضمان كثافة كافية
  const dense = [];
  for (let i = 0; i < out.length; i++) {
    const a = out[i];
    const b = out[(i + 1) % out.length];
    dense.push(a);
    const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (dist > 0.05) {
      const extra = Math.min(10, Math.ceil(dist / 0.04));
      for (let k = 1; k < extra; k++) {
        const t = k / extra;
        dense.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
  }
  return dense;
}

/* =========================================================================
 *  توليد المحيط لكل شكل (نقاط وحدة داخل مربع 0..1)
 * ========================================================================= */
const _nxUnitCache = {};

function nxUnitPoints(shapeId) {
  if (_nxUnitCache[shapeId]) return _nxUnitCache[shapeId];
  const extraGen = NX_EXTRA_SHAPE_PTS[shapeId];
  if (extraGen) {
    const extraPts = extraGen();
    _nxUnitCache[shapeId] = extraPts;
    return extraPts;
  }
  let pts = null;

  switch (shapeId) {
    case 'circle':
      pts = nxArc(0.5, 0.5, 0.5, 0.5, -Math.PI / 2, Math.PI * 1.5, 250);
      break;
    case 'rounded-square':
      pts = nxRoundRect(0.02, 0.02, 0.98, 0.98, 0.22, 12);
      break;
    case 'rectangle':
      pts = nxRoundRect(0.02, 0.02, 0.98, 0.98, 0.07, 10);
      break;
    case 'square':
      pts = nxRoundRect(0.02, 0.02, 0.98, 0.98, 0.02, 4);
      break;
    case 'hexagon':
      pts = nxRegular(6, 0);
      break;
    case 'diamond':
      pts = nxRegular(4, 0);
      break;
    case 'oval':
      pts = nxRoundRect(0.02, 0.02, 0.98, 0.98, 0.5, 16);
      break;
    case 'heart': {
      const raw = [];
      for (let i = 0; i < 240; i++) {
        const t = (i / 240) * NX_TAU;
        const x = 16 * Math.pow(Math.sin(t), 3);
        const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        raw.push([x, y]);
      }
      pts = nxNorm(raw, 0.035);
      break;
    }
    case 'star': {
      const verts = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 0.49 : 0.2;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        verts.push([0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]);
      }
      pts = nxPoly(verts, 14);
      break;
    }
    case 'triangle':
      pts = nxPoly([[0.5, 0.03], [0.97, 0.95], [0.03, 0.95]], 26);
      break;
    case 'pentagon':
      pts = nxRegular(5, -90);
      break;
    case 'octagon':
      pts = nxRegular(8, 22.5);
      break;
    case 'cross': {
      const arm = 0.16;
      const a = 0.03;
      const b = 0.5 - arm;
      const c = 0.5 + arm;
      const d = 0.97;
      pts = nxPoly([
        [b, a], [c, a], [c, b], [d, b], [d, c], [c, c],
        [c, d], [b, d], [b, c], [a, c], [a, b], [b, b]
      ], 12);
      break;
    }
    case 'shield': {
      const raw = [];
      for (const p of nxLine(0.07, 0.05, 0.93, 0.05, 16)) raw.push(p);
      for (const p of nxCubic([0.93, 0.05], [0.93, 0.44], [0.84, 0.79], [0.5, 0.98], 40)) raw.push(p);
      for (const p of nxCubic([0.5, 0.98], [0.16, 0.79], [0.07, 0.44], [0.07, 0.05], 40)) raw.push(p);
      pts = nxNorm(raw, 0.025);
      break;
    }
    case 'teardrop': {
      const raw = [];
      for (const p of nxArc(0.5, 0.63, 0.47, 0.34, -55 * Math.PI / 180, 235 * Math.PI / 180, 180)) raw.push(p);
      const lx = 0.5 + 0.47 * Math.cos(235 * Math.PI / 180);
      const ly = 0.63 + 0.34 * Math.sin(235 * Math.PI / 180);
      const rx = 0.5 + 0.47 * Math.cos(-55 * Math.PI / 180);
      const ry = 0.63 + 0.34 * Math.sin(-55 * Math.PI / 180);
      for (const p of nxQuad([lx, ly], [0.2, 0.2], [0.5, 0.02], 40)) raw.push(p);
      for (const p of nxQuad([0.5, 0.02], [0.8, 0.2], [rx, ry], 40)) raw.push(p);
      pts = nxNorm(raw, 0.03);
      break;
    }
    case 'cloud': {
      const raw = [];
      for (let i = 0; i < 280; i++) {
        const th = (i / 280) * NX_TAU - Math.PI / 2;
        const r = 1 + 0.17 * Math.pow(Math.abs(Math.sin(th * 4.5 + 0.4)), 0.55);
        raw.push([0.5 + 0.415 * r * Math.cos(th), 0.5 + 0.415 * r * Math.sin(th)]);
      }
      pts = nxNorm(raw, 0.025);
      break;
    }
    case 'blob': {
      const raw = [];
      for (let i = 0; i < 260; i++) {
        const th = (i / 260) * NX_TAU - Math.PI / 2;
        const r = 1 + 0.12 * Math.sin(3 * th + 0.7) + 0.07 * Math.sin(5 * th + 2.1) + 0.045 * Math.sin(8 * th + 0.3);
        raw.push([0.5 + 0.41 * r * Math.cos(th), 0.5 + 0.41 * r * Math.sin(th)]);
      }
      pts = nxNorm(raw, 0.025);
      break;
    }
    case 'arch': {
      const raw = [];
      for (const p of nxLine(0.06, 0.97, 0.06, 0.5, 16)) raw.push(p);
      for (const p of nxArc(0.5, 0.5, 0.44, 0.44, Math.PI, Math.PI * 2, 80)) raw.push(p);
      for (const p of nxLine(0.94, 0.5, 0.94, 0.97, 16)) raw.push(p);
      for (const p of nxLine(0.94, 0.97, 0.06, 0.97, 16)) raw.push(p);
      pts = nxNorm(raw, 0.025);
      break;
    }
    case 'parallelogram':
      pts = nxPoly([[0.27, 0.05], [0.97, 0.05], [0.73, 0.95], [0.03, 0.95]], 20);
      break;
    case 'badge': {
      const raw = [];
      for (let i = 0; i < 340; i++) {
        const th = (i / 340) * NX_TAU - Math.PI / 2;
        const r = 1 + 0.075 * Math.cos(th * 16);
        raw.push([0.5 + 0.46 * r * Math.cos(th), 0.5 + 0.46 * r * Math.sin(th)]);
      }
      pts = nxNorm(raw, 0.02);
      break;
    }
    case 'squircle': {
      // مربع ناعم (سوبر-إليبس بقوة 4)
      const raw = [];
      for (let i = 0; i < 260; i++) {
        const t = (i / 260) * NX_TAU;
        const c = Math.cos(t), s = Math.sin(t);
        raw.push([
          0.5 + 0.47 * Math.sign(c) * Math.pow(Math.abs(c), 0.5),
          0.5 + 0.47 * Math.sign(s) * Math.pow(Math.abs(s), 0.5)
        ]);
      }
      pts = nxNorm(raw, 0.02);
      break;
    }
    case 'capsule':
      pts = nxRoundRect(0.02, 0.02, 0.98, 0.98, 0.5, 18);
      break;
    case 'trapezoid':
      pts = nxPoly([[0.24, 0.06], [0.76, 0.06], [0.97, 0.94], [0.03, 0.94]], 22);
      break;
    case 'crescent': {
      // هلال: قوسان متقاطعان (دائرة كبيرة تُطرح منها دائرة أصغر)
      const Ra = 0.47, Rb = 0.42, bx = 0.72;
      const d = bx - 0.5;
      const xr = (d * d + Ra * Ra - Rb * Rb) / (2 * d);
      const yh = Math.sqrt(Math.max(0, Ra * Ra - xr * xr));
      const angA = Math.atan2(yh, xr);
      const angB = Math.atan2(yh, xr - d);
      const raw = [];
      for (const p of nxArc(0.5, 0.5, Ra, Ra, angA, NX_TAU - angA, 160)) raw.push(p);
      for (const p of nxArc(bx, 0.5, Rb, Rb, NX_TAU - angB, angB, 120)) raw.push(p);
      pts = nxNorm(raw, 0.03);
      break;
    }
    case 'flower': {
      const raw = [];
      for (let i = 0; i < 300; i++) {
        const th = (i / 300) * NX_TAU;
        const rr = 1 + 0.22 * Math.cos(6 * th);
        raw.push([0.5 + 0.40 * rr * Math.cos(th), 0.5 + 0.40 * rr * Math.sin(th)]);
      }
      pts = nxNorm(raw, 0.025);
      break;
    }
    case 'clover': {
      const raw = [];
      for (let i = 0; i < 300; i++) {
        const th = (i / 300) * NX_TAU;
        const rr = 1 + 0.30 * Math.cos(4 * th);
        raw.push([0.5 + 0.375 * rr * Math.cos(th), 0.5 + 0.375 * rr * Math.sin(th)]);
      }
      pts = nxNorm(raw, 0.025);
      break;
    }
    case 'leaf': {
      const raw = [];
      for (const p of nxQuad([0.5, 0.04], [0.03, 0.34], [0.5, 0.96], 70)) raw.push(p);
      for (const p of nxQuad([0.5, 0.96], [0.97, 0.34], [0.5, 0.04], 70)) raw.push(p);
      pts = nxNorm(raw, 0.02);
      break;
    }
    case 'gear': {
      const raw = [];
      const teeth = 8;
      for (let i = 0; i < 480; i++) {
        const th = (i / 480) * NX_TAU - Math.PI / 2;
        const f = ((((th * teeth) / NX_TAU) % 1) + 1) % 1;
        let rr;
        if (f < 0.42) rr = 0.95;
        else if (f < 0.5) rr = 0.95 - ((f - 0.42) / 0.08) * 0.19;
        else if (f < 0.92) rr = 0.76;
        else rr = 0.76 + ((f - 0.92) / 0.08) * 0.19;
        raw.push([0.5 + 0.485 * rr * Math.cos(th), 0.5 + 0.485 * rr * Math.sin(th)]);
      }
      pts = nxNorm(raw, 0.02);
      break;
    }
    case 'egg': {
      const raw = [];
      for (let i = 0; i < 260; i++) {
        const t = (i / 260) * NX_TAU;
        raw.push([
          0.5 + 0.42 * Math.cos(t),
          0.5 + 0.45 * Math.sin(t) * (1 + 0.16 * Math.sin(t))
        ]);
      }
      pts = nxNorm(raw, 0.025);
      break;
    }
    case 'speech': {
      // فقاعة كلام مع ذيل سفلي
      const R = 0.14;
      const raw = [];
      for (const p of nxArc(0.18, 0.19, R, R, Math.PI, Math.PI * 1.5, 14)) raw.push(p);
      for (const p of nxLine(0.18, 0.05, 0.82, 0.05, 10)) raw.push(p);
      for (const p of nxArc(0.82, 0.19, R, R, Math.PI * 1.5, Math.PI * 2, 14)) raw.push(p);
      for (const p of nxLine(0.96, 0.19, 0.96, 0.62, 10)) raw.push(p);
      for (const p of nxArc(0.82, 0.62, R, R, 0, Math.PI / 2, 14)) raw.push(p);
      for (const p of nxLine(0.82, 0.76, 0.46, 0.76, 8)) raw.push(p);
      raw.push([0.30, 0.97]);
      for (const p of nxLine(0.24, 0.76, 0.18, 0.76, 4)) raw.push(p);
      for (const p of nxArc(0.18, 0.62, R, R, Math.PI / 2, Math.PI, 14)) raw.push(p);
      for (const p of nxLine(0.04, 0.62, 0.04, 0.19, 10)) raw.push(p);
      pts = nxNorm(raw, 0.025);
      break;
    }
    case 'crown':
      pts = nxPoly([
        [0.04, 0.88], [0.07, 0.30], [0.28, 0.55], [0.5, 0.12],
        [0.72, 0.55], [0.93, 0.30], [0.96, 0.88]
      ], 20);
      break;
    case 'butterfly': {
      // منحنى الفراشة الكلاسيكي
      const raw = [];
      for (let i = 0; i < 1100; i++) {
        const t = (i / 1100) * 12 * Math.PI;
        const e = Math.exp(Math.cos(t)) - 2 * Math.cos(4 * t) - Math.pow(Math.sin(t / 12), 5);
        raw.push([Math.sin(t) * e, Math.cos(t) * e]);
      }
      pts = nxNorm(raw, 0.025);
      break;
    }
    case 'house':
      pts = nxPoly([[0.5, 0.04], [0.95, 0.38], [0.95, 0.95], [0.05, 0.95], [0.05, 0.38]], 22);
      break;
    case 'arrow':
      pts = nxPoly([
        [0.06, 0.34], [0.6, 0.34], [0.6, 0.1], [0.96, 0.5],
        [0.6, 0.9], [0.6, 0.66], [0.06, 0.66]
      ], 18);
      break;
    case 'bolt':
      pts = nxPoly([
        [0.58, 0.03], [0.18, 0.56], [0.44, 0.56],
        [0.34, 0.97], [0.82, 0.42], [0.55, 0.42]
      ], 20);
      break;
    case 'burst': {
      const verts = [];
      for (let i = 0; i < 40; i++) {
        const r = i % 2 === 0 ? 0.49 : 0.29;
        const a = -Math.PI / 2 + (i * Math.PI) / 20;
        verts.push([0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]);
      }
      pts = nxPoly(verts, 8);
      break;
    }
    case 'bowtie':
      pts = nxPoly([
        [0.04, 0.12], [0.96, 0.12], [0.58, 0.5],
        [0.96, 0.88], [0.04, 0.88], [0.42, 0.5]
      ], 18);
      break;
    case 'kite':
      pts = nxPoly([[0.5, 0.03], [0.9, 0.34], [0.5, 0.97], [0.1, 0.34]], 22);
      break;
    case 'star6': {
      const verts = [];
      for (let i = 0; i < 12; i++) {
        const r = i % 2 === 0 ? 0.49 : 0.22;
        const a = -Math.PI / 2 + (i * Math.PI) / 6;
        verts.push([0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]);
      }
      pts = nxPoly(verts, 12);
      break;
    }
    case 'banner':
      pts = nxPoly([
        [0.13, 0.14], [0.87, 0.14], [0.99, 0.5],
        [0.87, 0.86], [0.13, 0.86], [0.01, 0.5]
      ], 20);
      break;

    default:
      pts = nxArc(0.5, 0.5, 0.5, 0.5, -Math.PI / 2, Math.PI * 1.5, 250);
  }

  _nxUnitCache[shapeId] = pts;
  return pts;
}

/* =========================================================================
 *  أشكال إضافية (60 شكلاً) — مولّدة برمجياً → المجموع 100 شكل
 * ========================================================================= */
const NX_EXTRA_SHAPE_PTS = {};
const NX_EXTRA_SHAPES = [];
function nxAddExtraShape(id, ar, en, aspect, gen) {
  NX_EXTRA_SHAPES.push({ id, ar, en, aspect });
  NX_EXTRA_SHAPE_PTS[id] = gen;
}
const nxStarVerts = (points, inner) => {
  const arr = [];
  for (let i = 0; i < points * 2; i++) {
    const rr = i % 2 === 0 ? 0.49 : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    arr.push([0.5 + rr * Math.cos(a), 0.5 + rr * Math.sin(a)]);
  }
  return nxPoly(arr, 12);
};
const nxFlowerVerts = (petals, amp) => {
  const raw = [];
  for (let i = 0; i < 320; i++) {
    const th = (i / 320) * NX_TAU;
    const rr = 1 + amp * Math.cos(petals * th);
    raw.push([0.5 + 0.4 * rr * Math.cos(th), 0.5 + 0.4 * rr * Math.sin(th)]);
  }
  return nxNorm(raw, 0.025);
};
const nxBlobVerts = (p1, p2, p3) => {
  const raw = [];
  for (let i = 0; i < 260; i++) {
    const th = (i / 260) * NX_TAU - Math.PI / 2;
    const r = 1 + 0.12 * Math.sin(3 * th + p1) + 0.07 * Math.sin(5 * th + p2) + 0.045 * Math.sin(8 * th + p3);
    raw.push([0.5 + 0.41 * r * Math.cos(th), 0.5 + 0.41 * r * Math.sin(th)]);
  }
  return nxNorm(raw, 0.025);
};
const nxCloudVerts = (k, ph) => {
  const raw = [];
  for (let i = 0; i < 300; i++) {
    const th = (i / 300) * NX_TAU - Math.PI / 2;
    const r = 1 + 0.17 * Math.pow(Math.abs(Math.sin(th * k + ph)), 0.55);
    raw.push([0.5 + 0.415 * r * Math.cos(th), 0.5 + 0.415 * r * Math.sin(th)]);
  }
  return nxNorm(raw, 0.025);
};
const nxWaveVerts = (k, amp) => {
  const raw = [];
  for (let i = 0; i < 340; i++) {
    const th = (i / 340) * NX_TAU - Math.PI / 2;
    const r = 1 + amp * Math.sin(k * th);
    raw.push([0.5 + 0.45 * r * Math.cos(th), 0.5 + 0.45 * r * Math.sin(th)]);
  }
  return nxNorm(raw, 0.025);
};
const nxRotateRaw = (raw, deg) => {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a), s = Math.sin(a);
  return raw.map(([x, y]) => {
    const dx = x - 0.5, dy = y - 0.5;
    return [0.5 + dx * c - dy * s, 0.5 + dx * s + dy * c];
  });
};

/* ---- مضلعات منتظمة 7..24 ضلعاً (10) ---- */
for (const n of [7, 9, 10, 11, 12, 14, 16, 18, 20, 24]) {
  nxAddExtraShape('ngon-' + n, 'مضلع ' + n + ' ضلعاً', n + '-gon', 1, () => nxRegular(n, -90));
}
/* ---- نجوم متنوعة (10) ---- */
nxAddExtraShape('star4', 'نجمة رباعية', 'Star 4', 1, () => nxStarVerts(4, 0.24));
nxAddExtraShape('star7', 'نجمة سباعية', 'Star 7', 1, () => nxStarVerts(7, 0.42));
nxAddExtraShape('star8', 'نجمة ثمانية', 'Star 8', 1, () => nxStarVerts(8, 0.45));
nxAddExtraShape('star9', 'نجمة تساعية', 'Star 9', 1, () => nxStarVerts(9, 0.44));
nxAddExtraShape('star10', 'نجمة عشرية', 'Star 10', 1, () => nxStarVerts(10, 0.46));
nxAddExtraShape('star12', 'نجمة 12', 'Star 12', 1, () => nxStarVerts(12, 0.48));
nxAddExtraShape('star16', 'نجمة 16', 'Star 16', 1, () => nxStarVerts(16, 0.52));
nxAddExtraShape('star20', 'نجمة 20', 'Star 20', 1, () => nxStarVerts(20, 0.56));
nxAddExtraShape('star6-sharp', 'نجمة حادة', 'Sharp Star', 1, () => nxStarVerts(6, 0.2));
nxAddExtraShape('star8-soft', 'نجمة ناعمة', 'Soft Star', 1, () => nxStarVerts(8, 0.66));
/* ---- زهور متنوعة (6) ---- */
nxAddExtraShape('flower4', 'زهرة رباعية', 'Flower 4', 1, () => nxFlowerVerts(4, 0.28));
nxAddExtraShape('flower5', 'زهرة خماسية', 'Flower 5', 1, () => nxFlowerVerts(5, 0.26));
nxAddExtraShape('flower7', 'زهرة سباعية', 'Flower 7', 1, () => nxFlowerVerts(7, 0.24));
nxAddExtraShape('flower8', 'زهرة ثمانية', 'Flower 8', 1, () => nxFlowerVerts(8, 0.22));
nxAddExtraShape('flower10', 'زهرة عشرية', 'Flower 10', 1, () => nxFlowerVerts(10, 0.2));
nxAddExtraShape('flower12', 'زهرة 12', 'Flower 12', 1, () => nxFlowerVerts(12, 0.18));
/* ---- فقاعات متنوعة (6) ---- */
nxAddExtraShape('blob-2', 'فقاعة 2', 'Blob 2', 1, () => nxBlobVerts(1.8, 0.4, 2.6));
nxAddExtraShape('blob-3', 'فقاعة 3', 'Blob 3', 1, () => nxBlobVerts(2.9, 1.7, 0.9));
nxAddExtraShape('blob-4', 'فقاعة 4', 'Blob 4', 1, () => nxBlobVerts(0.6, 3.1, 1.4));
nxAddExtraShape('blob-5', 'فقاعة 5', 'Blob 5', 1, () => nxBlobVerts(3.6, 2.3, 3.0));
nxAddExtraShape('blob-6', 'فقاعة 6', 'Blob 6', 1, () => nxBlobVerts(1.2, 4.2, 0.2));
nxAddExtraShape('blob-7', 'فقاعة 7', 'Blob 7', 1, () => nxBlobVerts(4.4, 0.8, 2.0));
/* ---- سحابات متنوعة (3) ---- */
nxAddExtraShape('cloud-2', 'سحابة 2', 'Cloud 2', 1, () => nxCloudVerts(5.2, 0.9));
nxAddExtraShape('cloud-3', 'سحابة 3', 'Cloud 3', 1, () => nxCloudVerts(6.4, 0.2));
nxAddExtraShape('cloud-4', 'سحابة 4', 'Cloud 4', 1, () => nxCloudVerts(3.6, 1.6));
/* ---- موجات وأمواج (4) ---- */
nxAddExtraShape('wave-6', 'موجة 6', 'Wave 6', 1, () => nxWaveVerts(6, 0.085));
nxAddExtraShape('wave-8', 'موجة 8', 'Wave 8', 1, () => nxWaveVerts(8, 0.075));
nxAddExtraShape('wave-10', 'موجة 10', 'Wave 10', 1, () => nxWaveVerts(10, 0.065));
nxAddExtraShape('scallop', 'إكليل', 'Scallop', 1, () => {
  const raw = [];
  for (let i = 0; i < 320; i++) {
    const th = (i / 320) * NX_TAU - Math.PI / 2;
    const r = 0.86 + 0.24 * Math.pow(Math.abs(Math.sin(th * 2.5 + 0.4)), 0.7);
    raw.push([0.5 + 0.45 * r * Math.cos(th), 0.5 + 0.45 * r * Math.sin(th)]);
  }
  return nxNorm(raw, 0.025);
});
/* ---- أسهم (5) ---- */
const nxArrowRaw = [[0.06, 0.34], [0.6, 0.34], [0.6, 0.1], [0.96, 0.5], [0.6, 0.9], [0.6, 0.66], [0.06, 0.66]];
nxAddExtraShape('arrow-up', 'سهم أعلى', 'Arrow Up', 0.85, () => nxNorm(nxRotateRaw(nxArrowRaw, -90), 0.02));
nxAddExtraShape('arrow-down', 'سهم أسفل', 'Arrow Down', 0.85, () => nxNorm(nxRotateRaw(nxArrowRaw, 90), 0.02));
nxAddExtraShape('arrow-left', 'سهم يسار', 'Arrow Left', 1.1, () => nxNorm(nxRotateRaw(nxArrowRaw, 180), 0.02));
nxAddExtraShape('double-arrow', 'سهم مزدوج', 'Double Arrow', 1.25, () => nxPoly([[0.04, 0.5], [0.26, 0.14], [0.26, 0.36], [0.74, 0.36], [0.74, 0.14], [0.96, 0.5], [0.74, 0.86], [0.74, 0.64], [0.26, 0.64], [0.26, 0.86]], 14));
nxAddExtraShape('chevron', 'رأس سهم', 'Chevron', 1.15, () => nxPoly([[0.08, 0.14], [0.6, 0.14], [0.94, 0.5], [0.6, 0.86], [0.08, 0.86], [0.42, 0.5]], 16));
/* ---- أشكال مركّبة وحروف (10) ---- */
const nxCrossRaw = [[0.34, 0.03], [0.66, 0.03], [0.66, 0.34], [0.97, 0.34], [0.97, 0.66], [0.66, 0.66], [0.66, 0.97], [0.34, 0.97], [0.34, 0.66], [0.03, 0.66], [0.03, 0.34], [0.34, 0.34]];
nxAddExtraShape('shape-l', 'شكل L', 'L Shape', 1, () => nxPoly([[0.08, 0.06], [0.4, 0.06], [0.4, 0.62], [0.94, 0.62], [0.94, 0.94], [0.08, 0.94]], 16));
nxAddExtraShape('step', 'درج', 'Step', 1, () => nxPoly([[0.06, 0.94], [0.06, 0.54], [0.38, 0.54], [0.38, 0.3], [0.66, 0.3], [0.66, 0.08], [0.94, 0.08], [0.94, 0.94]], 14));
nxAddExtraShape('shape-t', 'حرف T', 'T Shape', 1, () => nxPoly([[0.26, 0.06], [0.74, 0.06], [0.74, 0.34], [0.94, 0.34], [0.94, 0.62], [0.74, 0.62], [0.74, 0.94], [0.26, 0.94], [0.26, 0.62], [0.06, 0.62], [0.06, 0.34], [0.26, 0.34]], 12));
nxAddExtraShape('shape-u', 'حرف U', 'U Shape', 1, () => nxPoly([[0.08, 0.06], [0.36, 0.06], [0.36, 0.64], [0.64, 0.64], [0.64, 0.06], [0.92, 0.06], [0.92, 0.94], [0.08, 0.94]], 16));
nxAddExtraShape('shape-h', 'حرف H', 'H Shape', 1, () => nxPoly([[0.08, 0.06], [0.34, 0.06], [0.34, 0.36], [0.66, 0.36], [0.66, 0.06], [0.92, 0.06], [0.92, 0.94], [0.66, 0.94], [0.66, 0.64], [0.34, 0.64], [0.34, 0.94], [0.08, 0.94]], 12));
nxAddExtraShape('shape-x', 'إكس', 'X Shape', 1, () => nxNorm(nxRotateRaw(nxCrossRaw, 45), 0.02));
nxAddExtraShape('trapezoid-wide', 'شبه منحرف عريض', 'Wide Trapezoid', 1.5, () => nxPoly([[0.26, 0.08], [0.74, 0.08], [0.97, 0.92], [0.03, 0.92]], 22));
nxAddExtraShape('diamond-soft', 'معين ناعم', 'Soft Diamond', 1, () => {
  const raw = [];
  for (let i = 0; i < 260; i++) {
    const t = (i / 260) * NX_TAU;
    const c = Math.cos(t), s = Math.sin(t);
    raw.push([
      0.5 + 0.47 * Math.sign(c) * Math.pow(Math.abs(c), 1.35),
      0.5 + 0.47 * Math.sign(s) * Math.pow(Math.abs(s), 1.35)
    ]);
  }
  return nxNorm(raw, 0.02);
});
nxAddExtraShape('oval-tall', 'بيضاوي طويل', 'Tall Oval', 0.62, () => nxRoundRect(0.02, 0.02, 0.98, 0.98, 0.5, 18));
nxAddExtraShape('oval-wide', 'بيضاوي عريض', 'Wide Oval', 1.5, () => nxRoundRect(0.02, 0.02, 0.98, 0.98, 0.5, 18));
/* ---- أشكال متنوعة (6) ---- */
const nxCrescentPts = (Rb, bx) => {
  const Ra = 0.47;
  const d = bx - 0.5;
  const xr = (d * d + Ra * Ra - Rb * Rb) / (2 * d);
  const yh = Math.sqrt(Math.max(0, Ra * Ra - xr * xr));
  const angA = Math.atan2(yh, xr);
  const angB = Math.atan2(yh, xr - d);
  const raw = [];
  for (const p of nxArc(0.5, 0.5, Ra, Ra, angA, NX_TAU - angA, 170)) raw.push(p);
  for (const p of nxArc(bx, 0.5, Rb, Rb, NX_TAU - angB, angB, 130)) raw.push(p);
  return raw;
};
nxAddExtraShape('crescent-thin', 'هلال رفيع', 'Thin Crescent', 1, () => nxNorm(nxCrescentPts(0.4, 0.68), 0.03));
nxAddExtraShape('crescent-flip', 'هلال معكوس', 'Flipped Crescent', 1, () => nxNorm(nxCrescentPts(0.42, 0.72).map(([x, y]) => [1 - x, y]), 0.03));
nxAddExtraShape('leaf-wide', 'ورقة عريضة', 'Wide Leaf', 0.9, () => {
  const raw = [];
  for (const p of nxQuad([0.5, 0.04], [0.0, 0.42], [0.5, 0.96], 70)) raw.push(p);
  for (const p of nxQuad([0.5, 0.96], [1.0, 0.42], [0.5, 0.04], 70)) raw.push(p);
  return nxNorm(raw, 0.02);
});
nxAddExtraShape('leaf-tall', 'ورقة طويلة', 'Tall Leaf', 1.5, () => {
  const raw = [];
  for (const p of nxQuad([0.5, 0.04], [0.03, 0.34], [0.5, 0.96], 70)) raw.push(p);
  for (const p of nxQuad([0.5, 0.96], [0.97, 0.34], [0.5, 0.04], 70)) raw.push(p);
  return nxNorm(raw, 0.02);
});
nxAddExtraShape('kite-wide', 'طائرة ورقية عريضة', 'Wide Kite', 1.35, () => nxPoly([[0.5, 0.03], [0.9, 0.34], [0.5, 0.97], [0.1, 0.34]], 22));
nxAddExtraShape('kite-tall', 'طائرة ورقية طويلة', 'Tall Kite', 0.68, () => nxPoly([[0.5, 0.03], [0.9, 0.34], [0.5, 0.97], [0.1, 0.34]], 22));

/* إضافة الأشكال الإضافية إلى قائمة الأشكال الرئيسية (المجموع 100 شكل) */
for (const s of NX_EXTRA_SHAPES) SHAPES.push(s);

/** تحويل نقاط الشكل إلى إحداثيات داخل box {x,y,w,h}. */
function nxShapePoints(shapeId, box) {
  const unit = nxUnitPoints(shapeId);
  const out = new Array(unit.length);
  for (let i = 0; i < unit.length; i++) {
    out[i] = [box.x + unit[i][0] * box.w, box.y + unit[i][1] * box.h];
  }
  return out;
}

function nxPointsToPath(pts) {
  const p = new Path2D();
  if (!pts.length) return p;
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
  p.closePath();
  return p;
}

/** إزاحة النقاط للداخل بمقدار px (تقريب بالتحجيم حول المركز). */
function nxInsetPoints(pts, box, px) {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const minSide = Math.min(box.w, box.h);
  const k = Math.max(0.05, 1 - (2 * px) / minSide);
  const out = new Array(pts.length);
  for (let i = 0; i < pts.length; i++) {
    out[i] = [cx + (pts[i][0] - cx) * k, cy + (pts[i][1] - cy) * k];
  }
  return out;
}

/** إزاحة النقاط للخارج (px موجب = للخارج). */
function nxOffsetPoints(pts, box, px) {
  return nxInsetPoints(pts, box, -px);
}

function nxPerimeter(pts) {
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return total;
}

/** نقطة على المحيط عند نسبة frac مع اتجاه مماس واتجاه خارجي. */
function nxPointAt(env, frac) {
  const pts = env.pts;
  const n = pts.length;
  const f = ((frac % 1) + 1) % 1;
  const i = Math.floor(f * n) % n;
  const p = pts[i];
  const a = pts[(i - 1 + n) % n];
  const b = pts[(i + 1) % n];
  let tx = b[0] - a[0];
  let ty = b[1] - a[1];
  const tl = Math.hypot(tx, ty) || 1;
  tx /= tl;
  ty /= tl;
  const cx = env.box.x + env.box.w / 2;
  const cy = env.box.y + env.box.h / 2;
  let nx = p[0] - cx;
  let ny = p[1] - cy;
  const nl = Math.hypot(nx, ny) || 1;
  nx /= nl;
  ny /= nl;
  return { x: p[0], y: p[1], tx, ty, nx, ny, ang: Math.atan2(ty, tx) };
}

/* =========================================================================
 *  أدوات رسم مشتركة للإطارات
 * ========================================================================= */
function nxLinearGrad(ctx, box, stops, angleDeg = 45) {
  const a = (angleDeg * Math.PI) / 180;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const r = Math.hypot(box.w, box.h) / 2;
  const dx = Math.cos(a) * r;
  const dy = Math.sin(a) * r;
  const g = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

function nxStrokeP(ctx, path, style, width, opts) {
  ctx.save();
  if (opts) {
    if (opts.cap) ctx.lineCap = opts.cap;
    if (opts.join) ctx.lineJoin = opts.join;
    if (opts.dash) ctx.setLineDash(opts.dash);
    if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
    if (opts.shadow) { ctx.shadowColor = opts.shadow; ctx.shadowBlur = opts.blur || 0; }
  }
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.stroke(path);
  ctx.restore();
}

/** قصّ حزام الإطار (بين المسار الخارجي والداخلي) ثم تنفيذ الرسم. */
function nxBandClip(ctx, env, fn) {
  ctx.save();
  ctx.clip(env.band, 'evenodd');
  fn();
  ctx.restore();
}

/** قصّ حزام بعرض مخصص ثم تنفيذ الرسم (يعيد المسار الداخلي). */
function nxCustomBandClip(ctx, env, widthPx, fn) {
  const innerPts = nxInsetPoints(env.pts, env.box, widthPx);
  const inner = nxPointsToPath(innerPts);
  const band = new Path2D();
  band.addPath(env.outer);
  band.addPath(inner);
  ctx.save();
  ctx.clip(band, 'evenodd');
  fn();
  ctx.restore();
  return inner;
}

function nxMiniStar(ctx, cx, cy, r, points = 5, inner = 0.45, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rr = i % 2 === 0 ? r : r * inner;
    const a = rot + (i * Math.PI) / points;
    const x = cx + rr * Math.cos(a);
    const y = cy + rr * Math.sin(a);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function nxMiniHeart(ctx, cx, cy, s) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.9);
  ctx.bezierCurveTo(cx - s * 1.25, cy + s * 0.1, cx - s * 0.85, cy - s * 0.85, cx, cy - s * 0.25);
  ctx.bezierCurveTo(cx + s * 0.85, cy - s * 0.85, cx + s * 1.25, cy + s * 0.1, cx, cy + s * 0.9);
  ctx.closePath();
}

function nxMiniFlower(ctx, cx, cy, r, petal, center) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const px = cx + Math.cos(a) * r * 0.55;
    const py = cy + Math.sin(a) * r * 0.55;
    ctx.fillStyle = petal;
    ctx.beginPath();
    ctx.arc(px, py, r * 0.46, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
}

function nxMiniLeaf(ctx, cx, cy, len, wid, ang, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0);
  ctx.quadraticCurveTo(0, -wid, len / 2, 0);
  ctx.quadraticCurveTo(0, wid, -len / 2, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.25)';
  ctx.lineWidth = Math.max(0.6, len * 0.045);
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0);
  ctx.lineTo(len / 2, 0);
  ctx.stroke();
  ctx.restore();
}

function nxCornerBrackets(ctx, box, len, lw, color, expand, shadow, blur) {
  const b = box;
  const e = expand || 0;
  const x0 = b.x - e;
  const y0 = b.y - e;
  const x1 = b.x + b.w + e;
  const y1 = b.y + b.h + e;
  const L = Math.min(len, b.w / 2.4, b.h / 2.4);
  const corners = [
    [x0, y0, 1, 1],
    [x1, y0, -1, 1],
    [x0, y1, 1, -1],
    [x1, y1, -1, -1]
  ];
  ctx.save();
  if (shadow) { ctx.shadowColor = shadow; ctx.shadowBlur = blur || 0; }
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * L, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * L);
    ctx.stroke();
  }
  ctx.restore();
}

function nxCoverMetrics(video, tw, th) {
  const sw = video.videoWidth || 1;
  const sh = video.videoHeight || 1;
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
  return { sx, sy, sw: cw, sh: ch };
}

/* =========================================================================
 *  رسّامو الإطارات (93)
 *  env: { box, pts, outer, inner, band, lw, w1, scale, glow01, time, video, hasVideo }
 * ========================================================================= */
const NX_FRAME_DRAWERS = {};

/* ---------- الأساسية (1-10) ---------- */

NX_FRAME_DRAWERS['none'] = () => {};

NX_FRAME_DRAWERS['thin-white'] = (ctx, e) => nxStrokeP(ctx, e.outer, '#ffffff', 2 * e.w1);

NX_FRAME_DRAWERS['thin-black'] = (ctx, e) => nxStrokeP(ctx, e.outer, '#0a0a0c', 2 * e.w1);

NX_FRAME_DRAWERS['thick-white'] = (ctx, e) => nxStrokeP(ctx, e.outer, '#ffffff', 8 * e.w1);

NX_FRAME_DRAWERS['thick-black'] = (ctx, e) => nxStrokeP(ctx, e.outer, '#0a0a0c', 8 * e.w1);

NX_FRAME_DRAWERS['matte-black'] = (ctx, e) => nxStrokeP(ctx, e.outer, '#17191d', 14 * e.w1, { join: 'round' });

NX_FRAME_DRAWERS['matte-white'] = (ctx, e) => nxStrokeP(ctx, e.outer, '#f3f3f0', 14 * e.w1, { join: 'round' });

NX_FRAME_DRAWERS['sticker'] = (ctx, e) => {
  nxStrokeP(ctx, e.outer, '#ffffff', 10 * e.w1, {
    join: 'round', cap: 'round', shadow: 'rgba(0,0,0,.45)', blur: 9 * e.w1
  });
  nxStrokeP(ctx, e.outer, 'rgba(0,0,0,.06)', 1.2 * e.w1);
};

NX_FRAME_DRAWERS['offset-outline'] = (ctx, e) => {
  const off = 6 * e.w1;
  ctx.save();
  ctx.translate(off, off);
  nxStrokeP(ctx, e.outer, '#f5c241', 3.5 * e.w1, { join: 'round' });
  ctx.restore();
  nxStrokeP(ctx, e.outer, '#ffffff', 3.5 * e.w1, { join: 'round' });
};

NX_FRAME_DRAWERS['double-white'] = (ctx, e) => {
  nxStrokeP(ctx, e.outer, '#ffffff', 2 * e.w1);
  nxStrokeP(ctx, e.inner, '#ffffff', 2 * e.w1);
};

/* ---------- المعدنية (11-20) ---------- */

const NX_METALS = {
  'gold': [[0, '#fff3b0'], [0.28, '#f6c945'], [0.5, '#b8860b'], [0.72, '#7a5408'], [1, '#e9c04a']],
  'silver': [[0, '#ffffff'], [0.3, '#dfe4ea'], [0.52, '#9aa3ae'], [0.74, '#6b7280'], [1, '#e5e9ef']],
  'rose-gold': [[0, '#ffe8dc'], [0.3, '#f4bda8'], [0.55, '#cf8a72'], [0.78, '#95594a'], [1, '#eeb49e']],
  'copper': [[0, '#ffd9b0'], [0.3, '#e89a5c'], [0.55, '#b25a22'], [0.78, '#7a3a14'], [1, '#d07b3e']],
  'chrome': [[0, '#ffffff'], [0.18, '#e8eef4'], [0.34, '#8b96a3'], [0.48, '#f8fbff'], [0.6, '#4a5561'], [0.78, '#c6d0da'], [1, '#ffffff']],
  'bronze': [[0, '#f3c896'], [0.3, '#cc9053'], [0.55, '#946031'], [0.8, '#5d3a1a'], [1, '#b9834d']],
  'pearl': [[0, '#ffffff'], [0.25, '#f7f0ff'], [0.5, '#e9f6ff'], [0.75, '#fff3ea'], [1, '#ffffff']]
};

function nxMetalFrame(ctx, e, key, mul = 8) {
  const g = nxLinearGrad(ctx, e.box, NX_METALS[key], 45);
  nxStrokeP(ctx, e.outer, g, mul * e.w1, { join: 'round' });
  nxStrokeP(ctx, e.inner, 'rgba(255,255,255,.5)', 1.1 * e.w1);
}

for (const key of Object.keys(NX_METALS)) {
  NX_FRAME_DRAWERS[key] = (ctx, e) => nxMetalFrame(ctx, e, key, 8);
}

NX_FRAME_DRAWERS['pearl'] = (ctx, e) => {
  nxMetalFrame(ctx, e, 'pearl', 8);
  // لمعة قوسية خفيفة
  const pts = nxPointAt(e, 0.13);
  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.6 * e.w1;
  ctx.beginPath();
  ctx.arc(e.box.x + e.box.w / 2, e.box.y + e.box.h / 2, Math.min(e.box.w, e.box.h) * 0.46, -2.4, -1.55);
  ctx.stroke();
  ctx.restore();
  void pts;
};

NX_FRAME_DRAWERS['holographic'] = (ctx, e) => {
  const cx = e.box.x + e.box.w / 2;
  const cy = e.box.y + e.box.h / 2;
  let g;
  if (typeof ctx.createConicGradient === 'function') {
    g = ctx.createConicGradient(e.time * 0.0004, cx, cy);
    const stops = ['#ff004c', '#ff7a00', '#ffe600', '#36ff6e', '#00e5ff', '#3d6bff', '#b14bff', '#ff2fd6', '#ff004c'];
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  } else {
    g = nxLinearGrad(ctx, e.box, [[0, '#ff004c'], [0.25, '#ffe600'], [0.5, '#00e5ff'], [0.75, '#b14bff'], [1, '#ff004c']], 30);
  }
  nxStrokeP(ctx, e.outer, g, 8 * e.w1, { join: 'round' });
  nxStrokeP(ctx, e.inner, 'rgba(255,255,255,.35)', 1 * e.w1);
};

NX_FRAME_DRAWERS['double-gold'] = (ctx, e) => {
  const g = nxLinearGrad(ctx, e.box, NX_METALS['gold'], 45);
  nxStrokeP(ctx, e.outer, g, 5 * e.w1, { join: 'round' });
  nxStrokeP(ctx, e.inner, g, 2.4 * e.w1, { join: 'round' });
};

NX_FRAME_DRAWERS['double-silver'] = (ctx, e) => {
  const g = nxLinearGrad(ctx, e.box, NX_METALS['silver'], 45);
  nxStrokeP(ctx, e.outer, g, 5 * e.w1, { join: 'round' });
  nxStrokeP(ctx, e.inner, g, 2.4 * e.w1, { join: 'round' });
};

/* ---------- النيون والتدرّجات (21-33) ---------- */

function nxNeonFrame(ctx, e, color) {
  const blur = (12 + e.glow01 * 34) * e.scale;
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.strokeStyle = color;
  ctx.lineWidth = 5 * e.w1;
  ctx.lineJoin = 'round';
  ctx.stroke(e.outer);
  ctx.shadowBlur = blur * 0.5;
  ctx.stroke(e.outer);
  ctx.restore();
  nxStrokeP(ctx, e.outer, 'rgba(255,255,255,.92)', 1.6 * e.w1);
}

NX_FRAME_DRAWERS['neon-cyan'] = (ctx, e) => nxNeonFrame(ctx, e, '#22e4ff');
NX_FRAME_DRAWERS['neon-magenta'] = (ctx, e) => nxNeonFrame(ctx, e, '#ff3df2');
NX_FRAME_DRAWERS['neon-green'] = (ctx, e) => nxNeonFrame(ctx, e, '#3dff8a');
NX_FRAME_DRAWERS['neon-violet'] = (ctx, e) => nxNeonFrame(ctx, e, '#b26bff');
NX_FRAME_DRAWERS['neon-red'] = (ctx, e) => nxNeonFrame(ctx, e, '#ff3b4e');
NX_FRAME_DRAWERS['neon-yellow'] = (ctx, e) => nxNeonFrame(ctx, e, '#ffe63d');

NX_FRAME_DRAWERS['white-glow'] = (ctx, e) => {
  const blur = (16 + e.glow01 * 42) * e.scale;
  ctx.save();
  ctx.shadowColor = 'rgba(255,255,255,.95)';
  ctx.shadowBlur = blur;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5 * e.w1;
  ctx.lineJoin = 'round';
  ctx.stroke(e.outer);
  ctx.shadowBlur = blur * 0.55;
  ctx.stroke(e.outer);
  ctx.restore();
  nxStrokeP(ctx, e.outer, '#ffffff', 2 * e.w1);
};

function nxGradFrame(ctx, e, stops, angle, mul = 8) {
  const g = nxLinearGrad(ctx, e.box, stops, angle);
  nxStrokeP(ctx, e.outer, g, mul * e.w1, { join: 'round' });
  nxStrokeP(ctx, e.inner, 'rgba(255,255,255,.22)', 1 * e.w1);
}

NX_FRAME_DRAWERS['gradient-violet-pink'] = (ctx, e) =>
  nxGradFrame(ctx, e, [[0, '#8b5cf6'], [1, '#ec4899']], 45);

NX_FRAME_DRAWERS['gradient-blue-cyan'] = (ctx, e) =>
  nxGradFrame(ctx, e, [[0, '#1d3fbf'], [1, '#38d9f0']], 45);

NX_FRAME_DRAWERS['gradient-sunset'] = (ctx, e) =>
  nxGradFrame(ctx, e, [[0, '#f97316'], [0.5, '#ec4899'], [1, '#7c3aed']], 45);

NX_FRAME_DRAWERS['gradient-rainbow'] = (ctx, e) =>
  nxGradFrame(ctx, e, [
    [0, '#ff2b2b'], [0.17, '#ff8c00'], [0.33, '#ffe600'], [0.5, '#2ee65a'],
    [0.66, '#00d0ff'], [0.83, '#3d5afe'], [1, '#b23bff']
  ], 30);

NX_FRAME_DRAWERS['gradient-ocean'] = (ctx, e) =>
  nxGradFrame(ctx, e, [[0, '#0a2540'], [0.55, '#0e7490'], [1, '#2dd4bf']], 45);

NX_FRAME_DRAWERS['gradient-fire'] = (ctx, e) =>
  nxGradFrame(ctx, e, [[0, '#dc2626'], [0.5, '#f97316'], [1, '#fde047']], -90);

/* ---------- الأنماط (34-43) ---------- */

NX_FRAME_DRAWERS['diagonal-stripes'] = (ctx, e) => {
  const b = e.box;
  const step = Math.max(2, e.lw * 1.05);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
    ctx.rotate(-Math.PI / 4);
    const R = Math.hypot(b.w, b.h) / 2 + step * 3;
    ctx.fillStyle = '#111114';
    for (let x = -R; x < R; x += step * 2) ctx.fillRect(x, -R, step, R * 2);
    ctx.restore();
  });
  nxStrokeP(ctx, e.outer, 'rgba(17,17,20,.9)', 1.5 * e.w1);
};

NX_FRAME_DRAWERS['polka-dots'] = (ctx, e) => {
  const b = e.box;
  const step = Math.max(4, e.lw * 1.5);
  const r = Math.max(1.2, e.lw * 0.42);
  const colors = ['#ef4444', '#f59e0b', '#2563eb'];
  let ci = 0;
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    for (let row = 0, y = b.y; y < b.y + b.h + step; row++, y += step * 0.9) {
      for (let x = b.x + (row % 2 ? step / 2 : 0); x < b.x + b.w + step; x += step) {
        ctx.fillStyle = colors[ci++ % colors.length];
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  nxStrokeP(ctx, e.outer, 'rgba(20,20,24,.35)', 1.2 * e.w1);
};

NX_FRAME_DRAWERS['checkered'] = (ctx, e) => {
  const b = e.box;
  const cell = Math.max(2.5, e.lw * 1.1);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    ctx.fillStyle = '#101014';
    let iy = 0;
    for (let y = b.y - cell; y < b.y + b.h + cell; y += cell, iy++) {
      let ix = 0;
      for (let x = b.x - cell; x < b.x + b.w + cell; x += cell, ix++) {
        if ((ix + iy) % 2 === 0) ctx.fillRect(x, y, cell, cell);
      }
    }
  });
  nxStrokeP(ctx, e.outer, '#101014', 1.5 * e.w1);
};

NX_FRAME_DRAWERS['stars'] = (ctx, e) => {
  const b = e.box;
  const n = Math.max(8, Math.round(nxPerimeter(e.pts) / (e.lw * 2.6)));
  const r = Math.max(1.3, e.lw * 0.72);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#1c2a5e';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    for (let k = 0; k < n; k++) {
      const p = nxPointAt(e, k / n + 0.013);
      ctx.fillStyle = k % 2 ? '#ffd94d' : '#ffffff';
      nxMiniStar(ctx, p.x - p.nx * e.lw * 0.5, p.y - p.ny * e.lw * 0.5, r, 5, 0.45, k * 1.1);
      ctx.fill();
    }
  });
  nxStrokeP(ctx, e.outer, '#0e1638', 1.5 * e.w1);
};

NX_FRAME_DRAWERS['hearts'] = (ctx, e) => {
  const b = e.box;
  const n = Math.max(8, Math.round(nxPerimeter(e.pts) / (e.lw * 2.8)));
  const s = Math.max(1.4, e.lw * 0.6);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#ffb8cc';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    for (let k = 0; k < n; k++) {
      const p = nxPointAt(e, k / n + 0.02);
      ctx.fillStyle = k % 3 === 0 ? '#ff5c8a' : '#e11d48';
      nxMiniHeart(ctx, p.x - p.nx * e.lw * 0.5, p.y - p.ny * e.lw * 0.5, s);
      ctx.fill();
    }
  });
  nxStrokeP(ctx, e.outer, '#d67b93', 1.5 * e.w1);
};

NX_FRAME_DRAWERS['confetti'] = (ctx, e) => {
  const b = e.box;
  const rand = nxSeeded(77);
  const colors = ['#ff4d5a', '#ffd23f', '#4dd0e1', '#a78bfa', '#34d399', '#fb923c'];
  const n = Math.max(14, Math.round(nxPerimeter(e.pts) / (e.lw * 1.9)));
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#20242e';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    for (let k = 0; k < n * 2; k++) {
      const p = nxPointAt(e, rand());
      const off = (rand() - 0.5) * e.lw * 1.3;
      ctx.save();
      ctx.translate(p.x + p.nx * off, p.y + p.ny * off);
      ctx.rotate(rand() * Math.PI);
      ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
      const w = Math.max(2, e.lw * (0.35 + rand() * 0.45));
      ctx.fillRect(-w, -w * 0.4, w * 2, w * 0.8);
      ctx.restore();
    }
  });
  nxStrokeP(ctx, e.outer, '#11141c', 1.4 * e.w1);
};

NX_FRAME_DRAWERS['glitter'] = (ctx, e) => {
  const b = e.box;
  const rand = nxSeeded(1234);
  const n = Math.max(18, Math.round(nxPerimeter(e.pts) / (e.lw * 1.5)));
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = nxLinearGrad(ctx, b, [[0, '#f7d774'], [0.5, '#d8a52c'], [1, '#b07d14']], 60);
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    for (let k = 0; k < n; k++) {
      const p = nxPointAt(e, k / n + rand() * 0.03);
      const off = (rand() - 0.5) * e.lw * 1.2;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(e.time / 240 + k * 1.7));
      const gx = p.x + p.nx * off;
      const gy = p.y + p.ny * off;
      ctx.fillStyle = `rgba(255,250,220,${(0.35 + 0.6 * tw).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(gx, gy, Math.max(0.8, e.lw * (0.12 + rand() * 0.2)), 0, Math.PI * 2);
      ctx.fill();
      if (k % 5 === 0) {
        ctx.strokeStyle = `rgba(255,255,255,${(0.5 * tw).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.7, e.w1 * 1.1);
        const sr = e.lw * 0.55 * (0.6 + 0.4 * tw);
        ctx.beginPath();
        ctx.moveTo(gx - sr, gy); ctx.lineTo(gx + sr, gy);
        ctx.moveTo(gx, gy - sr); ctx.lineTo(gx, gy + sr);
        ctx.stroke();
      }
    }
  });
  nxStrokeP(ctx, e.outer, '#8a6410', 1.5 * e.w1);
};

NX_FRAME_DRAWERS['dashed'] = (ctx, e) => {
  nxStrokeP(ctx, e.outer, '#ffffff', 4 * e.w1, { dash: [e.lw * 2.1, e.lw * 1.7], cap: 'butt' });
};

NX_FRAME_DRAWERS['dotted'] = (ctx, e) => {
  nxStrokeP(ctx, e.outer, '#ffffff', 4.4 * e.w1, { dash: [0.01, e.lw * 2.1], cap: 'round' });
};

NX_FRAME_DRAWERS['waves-line'] = (ctx, e) => {
  const b = e.box;
  const wl = Math.max(8, e.lw * 5);
  const amp = Math.max(1.2, e.lw * 0.5);
  const gap = Math.max(3, e.lw * 1.05);
  nxBandClip(ctx, e, () => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.2, 1.9 * e.w1);
    const phase = e.time * 0.002;
    for (let y = b.y - gap; y < b.y + b.h + gap; y += gap) {
      ctx.beginPath();
      for (let x = b.x - 2; x <= b.x + b.w + 2; x += Math.max(3, wl / 12)) {
        const yy = y + Math.sin((x / wl) * Math.PI * 2 + phase) * amp;
        if (x === b.x - 2) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  });
  nxStrokeP(ctx, e.outer, 'rgba(255,255,255,.75)', 1.3 * e.w1);
};

/* ---------- الخامات (44-53) ---------- */

NX_FRAME_DRAWERS['wood'] = (ctx, e) => {
  const b = e.box;
  const rand = nxSeeded(31);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = nxLinearGrad(ctx, b, [[0, '#c08a52'], [0.5, '#a87040'], [1, '#845126']], 90);
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    ctx.strokeStyle = 'rgba(74,44,18,.42)';
    ctx.lineWidth = Math.max(1, 1.3 * e.w1);
    const lines = 14;
    const step = b.h / lines;
    for (let i = 0; i < lines; i++) {
      const y0 = b.y + step * (i + 0.5) + (rand() - 0.5) * step * 0.4;
      ctx.beginPath();
      for (let x = b.x - 2; x <= b.x + b.w + 2; x += 6) {
        const yy = y0 + Math.sin(x * 0.045 + i * 1.7) * step * 0.16 + Math.sin(x * 0.013 + i) * step * 0.12;
        if (x === b.x - 2) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    for (let k = 0; k < 3; k++) {
      const kx = b.x + rand() * b.w;
      const ky = b.y + rand() * b.h;
      ctx.strokeStyle = 'rgba(74,44,18,.5)';
      ctx.beginPath();
      ctx.ellipse(kx, ky, e.lw * 0.5, e.lw * 0.22, 0.3, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  nxStrokeP(ctx, e.outer, 'rgba(50,28,8,.7)', 1.5 * e.w1);
};

NX_FRAME_DRAWERS['marble'] = (ctx, e) => {
  const b = e.box;
  const rand = nxSeeded(47);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#f7f7f5';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    for (let v = 0; v < 9; v++) {
      const x0 = b.x + rand() * b.w;
      const y0 = b.y + rand() * b.h;
      const x1 = x0 + (rand() - 0.5) * b.w * 0.9;
      const y1 = y0 + (rand() - 0.5) * b.h * 0.9;
      const c1x = x0 + (rand() - 0.5) * b.w * 0.5;
      const c1y = y0 + (rand() - 0.5) * b.h * 0.5;
      const c2x = x1 + (rand() - 0.5) * b.w * 0.5;
      const c2y = y1 + (rand() - 0.5) * b.h * 0.5;
      ctx.strokeStyle = `rgba(120,126,140,${(0.3 + rand() * 0.35).toFixed(2)})`;
      ctx.lineWidth = Math.max(0.8, (0.6 + rand() * 0.9) * e.w1);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x1, y1);
      ctx.stroke();
    }
  });
  nxStrokeP(ctx, e.outer, 'rgba(160,164,172,.8)', 1.6 * e.w1);
};

NX_FRAME_DRAWERS['carbon-fiber'] = (ctx, e) => {
  const b = e.box;
  const gap = Math.max(2, e.lw * 0.72);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#16181c';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    ctx.save();
    ctx.beginPath();
    ctx.rect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    ctx.clip();
    ctx.lineWidth = Math.max(1, 1.1 * e.w1);
    ctx.strokeStyle = 'rgba(255,255,255,.085)';
    for (let d = -b.h; d < b.w + b.h; d += gap) {
      ctx.beginPath();
      ctx.moveTo(b.x + d, b.y - 2);
      ctx.lineTo(b.x + d + b.h + 4, b.y + b.h + 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.05)';
    for (let d = -b.h; d < b.w + b.h; d += gap) {
      ctx.beginPath();
      ctx.moveTo(b.x + d + b.h + 4, b.y - 2);
      ctx.lineTo(b.x + d, b.y + b.h + 2);
      ctx.stroke();
    }
    ctx.restore();
  });
  nxStrokeP(ctx, e.outer, 'rgba(255,255,255,.2)', 1.2 * e.w1);
};

NX_FRAME_DRAWERS['leather'] = (ctx, e) => {
  const b = e.box;
  const rand = nxSeeded(53);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = nxLinearGrad(ctx, b, [[0, '#7a4a2a'], [0.5, '#5d3418'], [1, '#3c2010']], 90);
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    for (let i = 0; i < 170; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(0,0,0,.16)' : 'rgba(255,230,200,.06)';
      ctx.beginPath();
      ctx.arc(b.x + rand() * b.w, b.y + rand() * b.h, Math.max(0.6, rand() * 1.6 * e.w1), 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const mid = nxInsetPoints(e.pts, e.box, e.lw * 0.5);
  nxStrokeP(ctx, nxPointsToPath(mid), 'rgba(234,217,176,.85)', 1.6 * e.w1, { dash: [e.lw * 0.7, e.lw * 0.55], cap: 'round' });
  nxStrokeP(ctx, e.outer, 'rgba(40,22,10,.75)', 1.5 * e.w1);
};

NX_FRAME_DRAWERS['denim'] = (ctx, e) => {
  const b = e.box;
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = nxLinearGrad(ctx, b, [[0, '#3f6088'], [0.5, '#33507a'], [1, '#283f63']], 90);
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    ctx.save();
    ctx.beginPath();
    ctx.rect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    ctx.clip();
    ctx.lineWidth = Math.max(0.8, e.w1);
    ctx.strokeStyle = 'rgba(255,255,255,.13)';
    for (let d = -b.h; d < b.w + b.h; d += Math.max(2.5, e.lw * 0.8)) {
      ctx.beginPath();
      ctx.moveTo(b.x + d, b.y - 2);
      ctx.lineTo(b.x + d + b.h + 4, b.y + b.h + 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(b.x + d + b.h + 4, b.y - 2);
      ctx.lineTo(b.x + d, b.y + b.h + 2);
      ctx.stroke();
    }
    ctx.restore();
  });
  const mid = nxInsetPoints(e.pts, e.box, e.lw * 0.5);
  nxStrokeP(ctx, nxPointsToPath(mid), 'rgba(245,158,11,.95)', 1.6 * e.w1, { dash: [e.lw * 0.75, e.lw * 0.5], cap: 'round' });
  nxStrokeP(ctx, e.outer, '#1c2f4d', 1.6 * e.w1);
};

NX_FRAME_DRAWERS['brick'] = (ctx, e) => {
  const b = e.box;
  const rh = Math.max(4, e.lw * 1.15);
  const bw = rh * 2.1;
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#a3472f';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    ctx.strokeStyle = '#9aa0a6';
    ctx.lineWidth = Math.max(1, 1.6 * e.w1);
    let row = 0;
    for (let y = b.y; y < b.y + b.h + rh; y += rh, row++) {
      ctx.beginPath();
      ctx.moveTo(b.x - 2, y);
      ctx.lineTo(b.x + b.w + 2, y);
      ctx.stroke();
      const off = row % 2 ? bw / 2 : 0;
      for (let x = b.x - bw + off; x < b.x + b.w + bw; x += bw) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rh);
        ctx.stroke();
      }
    }
  });
  nxStrokeP(ctx, e.outer, '#6d2f1f', 1.6 * e.w1);
};

NX_FRAME_DRAWERS['stone'] = (ctx, e) => {
  const b = e.box;
  const rand = nxSeeded(67);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#8f959c';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    for (let i = 0; i < 34; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(40,44,50,.22)' : 'rgba(255,255,255,.12)';
      ctx.beginPath();
      const rr = e.lw * (0.25 + rand() * 0.8);
      ctx.ellipse(b.x + rand() * b.w, b.y + rand() * b.h, rr, rr * (0.6 + rand() * 0.5), rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = 'rgba(30,32,36,.25)';
      ctx.fillRect(b.x + rand() * b.w, b.y + rand() * b.h, Math.max(1, e.w1), Math.max(1, e.w1));
    }
  });
  nxStrokeP(ctx, e.outer, '#63686f', 1.6 * e.w1);
};

NX_FRAME_DRAWERS['bamboo'] = (ctx, e) => {
  const b = e.box;
  const rand = nxSeeded(71);
  const sw = Math.max(3.5, e.lw * 1.5);
  const greens = ['#8fa85a', '#7c9a4b', '#a4b871', '#6f8b3e', '#93ad60'];
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#8fa85a';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    let idx = 0;
    for (let x = b.x - 2; x < b.x + b.w + sw; x += sw, idx++) {
      ctx.fillStyle = greens[idx % greens.length];
      ctx.fillRect(x, b.y - 2, sw - 0.5, b.h + 4);
      ctx.fillStyle = 'rgba(255,255,255,.14)';
      ctx.fillRect(x + sw * 0.18, b.y - 2, sw * 0.16, b.h + 4);
      ctx.fillStyle = 'rgba(40,50,20,.28)';
      ctx.fillRect(x + sw - 1, b.y - 2, 1.2, b.h + 4);
    }
    ctx.strokeStyle = 'rgba(52,62,26,.65)';
    ctx.lineWidth = Math.max(1, 2.1 * e.w1);
    const gapY = Math.max(7, e.lw * 3);
    for (let y = b.y + gapY * 0.5; y < b.y + b.h; y += gapY) {
      const jitter = (rand() - 0.5) * 3;
      ctx.beginPath();
      ctx.moveTo(b.x - 2, y + jitter);
      ctx.lineTo(b.x + b.w + 2, y + jitter + (rand() - 0.5) * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,220,.22)';
      ctx.beginPath();
      ctx.moveTo(b.x - 2, y + jitter + 1.6 * e.w1);
      ctx.lineTo(b.x + b.w + 2, y + jitter + 1.6 * e.w1);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(52,62,26,.65)';
    }
  });
  nxStrokeP(ctx, e.outer, '#4f6527', 1.6 * e.w1);
};

NX_FRAME_DRAWERS['paper'] = (ctx, e) => {
  const b = e.box;
  const rand = nxSeeded(83);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#f6f0e2';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    for (let i = 0; i < 70; i++) {
      ctx.strokeStyle = 'rgba(130,110,80,.14)';
      ctx.lineWidth = Math.max(0.5, e.w1 * 0.8);
      const x = b.x + rand() * b.w;
      const y = b.y + rand() * b.h;
      const a = rand() * Math.PI;
      const l = 2 + rand() * 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      ctx.stroke();
    }
  });
  nxStrokeP(ctx, e.outer, 'rgba(120,100,70,.45)', 1.5 * e.w1, { dash: [3, 2.2] });
  nxStrokeP(ctx, e.inner, 'rgba(255,255,255,.55)', 1 * e.w1);
};

NX_FRAME_DRAWERS['frosted-glass'] = (ctx, e) => {
  const b = e.box;
  nxBandClip(ctx, e, () => {
    if (e.hasVideo) {
      ctx.save();
      try { ctx.filter = `blur(${Math.max(2.5, e.lw * 0.8)}px) brightness(1.12)`; } catch { /* ignore */ }
      const m = nxCoverMetrics(e.video, b.w, b.h);
      ctx.drawImage(e.video, m.sx, m.sy, m.sw, m.sh, b.x, b.y, b.w, b.h);
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,.34)';
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.42)';
    }
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    const g = nxLinearGrad(ctx, b, [[0, 'rgba(255,255,255,.35)'], [0.35, 'rgba(255,255,255,.04)'], [1, 'rgba(255,255,255,.18)']], 60);
    ctx.fillStyle = g;
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
  });
  nxStrokeP(ctx, e.outer, 'rgba(255,255,255,.68)', 2 * e.w1);
  nxStrokeP(ctx, e.inner, 'rgba(255,255,255,.35)', 1.1 * e.w1);
};

/* ---------- الموضوعات (54-63) ---------- */

NX_FRAME_DRAWERS['flames'] = (ctx, e) => {
  nxStrokeP(ctx, e.outer, 'rgba(220,70,20,.95)', 4 * e.w1, { shadow: 'rgba(249,115,22,.8)', blur: 8 * e.scale });
  const N = 20;
  for (let k = 0; k < N; k++) {
    const p = nxPointAt(e, k / N + 0.01);
    const flick = 0.78 + 0.32 * Math.abs(Math.sin(e.time / 170 + k * 1.7));
    const len = e.lw * (2.2 + 1.4 * (k % 3 === 0 ? 1 : 0.6)) * flick;
    const halfW = e.lw * 0.62;
    const bx = p.x + p.nx * e.lw * 0.25;
    const by = p.y + p.ny * e.lw * 0.25;
    const sway = Math.sin(e.time / 140 + k) * len * 0.18;
    const tipX = bx + p.nx * len + p.tx * sway;
    const tipY = by + p.ny * len + p.ty * sway;
    const layer = (scale, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(bx - p.tx * halfW * scale, by - p.ty * halfW * scale);
      ctx.quadraticCurveTo(
        bx + p.nx * len * 0.55 * scale + p.tx * halfW * scale,
        by + p.ny * len * 0.55 * scale + p.ty * halfW * scale,
        tipX, tipY
      );
      ctx.quadraticCurveTo(
        bx + p.nx * len * 0.55 * scale - p.tx * halfW * scale,
        by + p.ny * len * 0.55 * scale - p.ty * halfW * scale,
        bx + p.tx * halfW * scale, by + p.ty * halfW * scale
      );
      ctx.closePath();
      ctx.fill();
    };
    ctx.save();
    ctx.shadowColor = 'rgba(249,115,22,.75)';
    ctx.shadowBlur = (4 + e.glow01 * 14) * e.scale;
    layer(1.15, '#dc2626');
    ctx.shadowBlur = 0;
    layer(0.8, '#f97316');
    layer(0.46, '#fde047');
    ctx.restore();
  }
};

NX_FRAME_DRAWERS['ice'] = (ctx, e) => {
  const b = e.box;
  const rand = nxSeeded(91);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = 'rgba(150,214,255,.45)';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    const g = nxLinearGrad(ctx, b, [[0, 'rgba(255,255,255,.55)'], [0.4, 'rgba(255,255,255,.05)'], [1, 'rgba(180,230,255,.4)']], 60);
    ctx.fillStyle = g;
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.beginPath();
      ctx.arc(b.x + rand() * b.w, b.y + rand() * b.h, Math.max(0.7, rand() * 1.6 * e.w1), 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const n = Math.max(8, Math.round(nxPerimeter(e.pts) / (e.lw * 4.2)));
  for (let k = 0; k < n; k++) {
    const p = nxPointAt(e, k / n + 0.03);
    const cx = p.x - p.nx * e.lw * 0.45;
    const cy = p.y - p.ny * e.lw * 0.45;
    const r = e.lw * 0.7;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = Math.max(0.8, 1.3 * e.w1);
    ctx.lineCap = 'round';
    for (let a = 0; a < 3; a++) {
      const ang = (a * Math.PI) / 3 + 0.4;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(ang) * r, cy - Math.sin(ang) * r);
      ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.shadowColor = '#9fd8ff';
  ctx.shadowBlur = (8 + e.glow01 * 22) * e.scale;
  nxStrokeP(ctx, e.outer, '#e8f7ff', 2.6 * e.w1);
  ctx.restore();
  nxStrokeP(ctx, e.inner, 'rgba(255,255,255,.5)', 1 * e.w1);
};

NX_FRAME_DRAWERS['lightning'] = (ctx, e) => {
  nxStrokeP(ctx, e.outer, '#14161c', 8 * e.w1, { join: 'round' });
  const rand = nxSeeded(5 + Math.floor(e.time / 700));
  const bolts = 7;
  for (let k = 0; k < bolts; k++) {
    const p = nxPointAt(e, k / bolts + 0.05);
    let x = p.x;
    let y = p.y;
    const segs = 5;
    const pts = [[x, y]];
    for (let s = 1; s <= segs; s++) {
      const d = (e.lw * 1.9 * s) / segs;
      const wob = (rand() - 0.5) * e.lw * 2.2;
      x += p.nx * d + p.tx * wob;
      y += p.ny * d + p.ty * wob;
      pts.push([x, y]);
    }
    ctx.save();
    ctx.shadowColor = '#ffe94d';
    ctx.shadowBlur = (6 + e.glow01 * 18) * e.scale;
    ctx.strokeStyle = '#fff8b0';
    ctx.lineWidth = Math.max(1.2, 2.3 * e.w1);
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const q of pts) ctx.lineTo(q[0], q[1]);
    ctx.stroke();
    ctx.restore();
  }
};

NX_FRAME_DRAWERS['water-waves'] = (ctx, e) => {
  const b = e.box;
  nxBandClip(ctx, e, () => {
    const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    g.addColorStop(0, 'rgba(56,189,248,.18)');
    g.addColorStop(0.55, 'rgba(30,100,200,.55)');
    g.addColorStop(1, 'rgba(12,90,180,.95)');
    ctx.fillStyle = g;
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    const wl = Math.max(10, e.lw * 4.2);
    const phase = e.time * 0.003;
    ctx.lineWidth = Math.max(1.2, 2 * e.w1);
    for (let i = 0; i < 3; i++) {
      const yy0 = b.y + b.h * (0.62 + i * 0.1);
      ctx.strokeStyle = i === 0 ? 'rgba(235,250,255,.95)' : 'rgba(210,240,255,.65)';
      ctx.beginPath();
      for (let x = b.x - 2; x <= b.x + b.w + 2; x += Math.max(3, wl / 14)) {
        const yy = yy0 + Math.sin((x / wl) * Math.PI * 2 + phase + i * 1.3) * e.lw * 0.55;
        if (x === b.x - 2) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    const rand = nxSeeded(19);
    for (let i = 0; i < 30; i++) {
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      ctx.beginPath();
      ctx.arc(b.x + rand() * b.w, b.y + b.h * 0.6 + rand() * b.h * 0.4, Math.max(0.8, rand() * 1.5 * e.w1), 0, Math.PI * 2);
      ctx.fill();
    }
  });
  nxStrokeP(ctx, e.outer, 'rgba(190,235,255,.7)', 1.6 * e.w1);
};

NX_FRAME_DRAWERS['leaves'] = (ctx, e) => {
  nxStrokeP(ctx, e.outer, '#5d4037', 3 * e.w1, { join: 'round' });
  const palette = ['#2f7d32', '#43a047', '#66bb6a', '#1b5e20', '#7cb342'];
  const rand = nxSeeded(37);
  const n = 22;
  for (let k = 0; k < n; k++) {
    const p = nxPointAt(e, k / n + 0.012);
    const off = (k % 2 ? 1 : -1) * e.lw * 0.35;
    const len = e.lw * (2.1 + rand() * 0.9);
    const wid = len * (0.3 + rand() * 0.12);
    const ang = p.ang + (k % 2 ? 1 : -1) * (0.9 + rand() * 0.5);
    nxMiniLeaf(ctx, p.x + p.nx * off, p.y + p.ny * off, len, wid, ang, palette[k % palette.length]);
  }
};

NX_FRAME_DRAWERS['flowers'] = (ctx, e) => {
  const petals = ['#ff8fb3', '#ffffff', '#ffc1d9', '#ffd1e0'];
  const rand = nxSeeded(41);
  const n = 14;
  for (let k = 0; k < n; k++) {
    const p = nxPointAt(e, k / n + 0.02);
    // ورقتان صغيرتان بين الورود
    if (k % 2 === 0) {
      const q = nxPointAt(e, (k + 0.5) / n);
      nxMiniLeaf(ctx, q.x, q.y, e.lw * 1.1, e.lw * 0.36, q.ang + 0.6, '#4caf50');
    }
    nxMiniFlower(ctx, p.x, p.y, e.lw * 1.25, petals[k % petals.length], '#ffd94d');
  }
  void rand;
};

NX_FRAME_DRAWERS['clouds'] = (ctx, e) => {
  nxStrokeP(ctx, e.outer, '#eef3f8', 7 * e.w1, { join: 'round', shadow: 'rgba(0,0,0,.22)', blur: 6 * e.scale });
  const rand = nxSeeded(61);
  const n = 18;
  for (let pass = 0; pass < 2; pass++) {
    for (let k = 0; k < n; k++) {
      const p = nxPointAt(e, k / n + 0.01);
      const depth = (p.y - e.box.y) / e.box.h;
      const r = e.lw * (0.85 + 0.75 * depth + rand() * 0.35);
      const cx = p.x + p.nx * r * 0.25;
      const cy = p.y + p.ny * r * 0.25;
      ctx.beginPath();
      ctx.arc(cx, cy + (pass === 0 ? 2 * e.w1 : 0), r, 0, Math.PI * 2);
      ctx.fillStyle = pass === 0 ? 'rgba(126,148,174,.45)' : '#ffffff';
      ctx.fill();
    }
  }
};

NX_FRAME_DRAWERS['galaxy'] = (ctx, e) => {
  const b = e.box;
  const rand = nxSeeded(97);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#0a0e24';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    const nebulas = [
      [0.16, 'rgba(124,58,237,.6)'],
      [0.47, 'rgba(37,99,235,.55)'],
      [0.78, 'rgba(236,72,153,.4)']
    ];
    for (const [f, col] of nebulas) {
      const p = nxPointAt(e, f);
      const rg = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, b.w * 0.3);
      rg.addColorStop(0, col);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    }
    for (let i = 0; i < 46; i++) {
      const p = nxPointAt(e, rand());
      const off = (rand() - 0.5) * e.lw * 2;
      const tw = 0.5 + 0.5 * Math.sin(e.time / 300 + i * 1.3);
      ctx.fillStyle = `rgba(255,255,255,${(0.35 + 0.6 * tw).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x + p.nx * off, p.y + p.ny * off, Math.max(0.6, rand() * 1.5 * e.w1), 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 3; i++) {
      const p = nxPointAt(e, 0.2 + i * 0.3);
      ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.lineWidth = Math.max(0.8, 1.1 * e.w1);
      const sr = e.lw * 0.9;
      ctx.beginPath();
      ctx.moveTo(p.x - sr, p.y); ctx.lineTo(p.x + sr, p.y);
      ctx.moveTo(p.x, p.y - sr); ctx.lineTo(p.x, p.y + sr);
      ctx.stroke();
    }
  });
  ctx.save();
  ctx.shadowColor = 'rgba(124,58,237,.7)';
  ctx.shadowBlur = (6 + e.glow01 * 14) * e.scale;
  nxStrokeP(ctx, e.outer, '#3b2f86', 1.8 * e.w1);
  ctx.restore();
};

NX_FRAME_DRAWERS['pixel-retro'] = (ctx, e) => {
  const b = e.box;
  const cell = Math.max(3, e.lw * 1.9);
  const rand = nxSeeded(9);
  const palette = ['#7c5cff', '#b388ff', '#4dd0e1', '#ffffff', '#5e35b1', '#2d1b69'];
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#1b1035';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    for (let y = b.y - cell; y < b.y + b.h + cell; y += cell) {
      for (let x = b.x - cell; x < b.x + b.w + cell; x += cell) {
        if (rand() < 0.8) {
          ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
          ctx.fillRect(x, y, cell - 1, cell - 1);
        }
      }
    }
  });
  nxStrokeP(ctx, e.outer, '#b388ff', e.lw * 1.15, { dash: [e.lw * 1.45, e.lw * 0.72], cap: 'butt' });
  nxStrokeP(ctx, e.inner, 'rgba(255,255,255,.35)', 1.1 * e.w1);
};

NX_FRAME_DRAWERS['halftone'] = (ctx, e) => {
  const b = e.box;
  const step = Math.max(3, e.lw * 1.05);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    ctx.fillStyle = '#e11d48';
    let row = 0;
    for (let y = b.y; y < b.y + b.h + step; y += step, row++) {
      const fy = clamp01((y - b.y) / b.h);
      for (let x = b.x + (row % 2 ? step / 2 : 0); x < b.x + b.w + step; x += step) {
        const fx = clamp01((x - b.x) / b.w);
        const f = 0.2 + 0.8 * fy * (0.55 + 0.45 * Math.abs(fx - 0.5) * 2);
        const r = step * 0.52 * f;
        if (r > 0.3) {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  });
  nxStrokeP(ctx, e.outer, '#141414', 2.6 * e.w1, { join: 'round' });
};

function clamp01(v) { return Math.min(1, Math.max(0, v)); }

/* ---------- التقنية HUD (64-73) ---------- */

const NX_HUD = '#35e0ff';

NX_FRAME_DRAWERS['hud-corners'] = (ctx, e) => {
  const b = e.box;
  const len = Math.min(b.w, b.h) * 0.2;
  ctx.save();
  ctx.shadowColor = NX_HUD;
  ctx.shadowBlur = (4 + e.glow01 * 12) * e.scale;
  nxCornerBrackets(ctx, b, len, 3 * e.w1, NX_HUD, 2 * e.w1);
  ctx.restore();
  // نقاط صغيرة عند أطراف الأقواس
  ctx.fillStyle = NX_HUD;
  const s = 2 * e.w1;
  ctx.fillRect(b.x - 3 * e.w1, b.y - 3 * e.w1, s, s);
  ctx.fillRect(b.x + b.w + e.w1, b.y - 3 * e.w1, s, s);
  ctx.fillRect(b.x - 3 * e.w1, b.y + b.h + e.w1, s, s);
  ctx.fillRect(b.x + b.w + e.w1, b.y + b.h + e.w1, s, s);
};

NX_FRAME_DRAWERS['full-hud'] = (ctx, e) => {
  ctx.save();
  ctx.shadowColor = NX_HUD;
  ctx.shadowBlur = (3 + e.glow01 * 10) * e.scale;
  nxStrokeP(ctx, e.outer, NX_HUD, 2.2 * e.w1, { alpha: 0.92 });
  ctx.restore();
  const outerPts = nxOffsetPoints(e.pts, e.box, 6 * e.w1);
  nxStrokeP(ctx, nxPointsToPath(outerPts), NX_HUD, 3 * e.w1, { dash: [1.5 * e.w1, 9 * e.w1], alpha: 0.75 });
  nxStrokeP(ctx, e.inner, 'rgba(53,224,255,.45)', 1 * e.w1);
  for (let k = 0; k < 4; k++) {
    const p = nxPointAt(e, k / 4);
    const ox = p.x + p.nx * 2.5 * e.lw;
    const oy = p.y + p.ny * 2.5 * e.lw;
    const l = 2.4 * e.lw;
    ctx.save();
    ctx.strokeStyle = NX_HUD;
    ctx.lineWidth = 2 * e.w1;
    ctx.beginPath();
    ctx.moveTo(ox - p.tx * l, oy - p.ty * l);
    ctx.lineTo(ox + p.tx * l, oy + p.ty * l);
    ctx.moveTo(ox - p.nx * l * 0.45, oy - p.ny * l * 0.45);
    ctx.lineTo(ox + p.nx * l * 0.45, oy + p.ny * l * 0.45);
    ctx.stroke();
    ctx.restore();
  }
};

NX_FRAME_DRAWERS['focus-brackets'] = (ctx, e) => {
  const b = e.box;
  nxCornerBrackets(ctx, b, Math.min(b.w, b.h) * 0.22, 5 * e.w1, '#ffffff', 3 * e.w1, 'rgba(0,0,0,.4)', 5 * e.scale);
  nxStrokeP(ctx, e.inner, 'rgba(255,255,255,.28)', 1 * e.w1);
};

NX_FRAME_DRAWERS['scanlines'] = (ctx, e) => {
  const b = e.box;
  const gap = Math.max(3, e.lw * 0.9);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = 'rgba(8,12,20,.58)';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    const off = (e.time / 45) % gap;
    ctx.fillStyle = 'rgba(120,220,255,.55)';
    for (let y = b.y - gap + off; y < b.y + b.h + gap; y += gap) {
      ctx.fillRect(b.x - 2, y, b.w + 4, Math.max(1, 1.3 * e.w1));
    }
  });
  nxStrokeP(ctx, e.outer, 'rgba(53,224,255,.85)', 1.6 * e.w1);
};

NX_FRAME_DRAWERS['circuit'] = (ctx, e) => {
  const b = e.box;
  const rand = nxSeeded(29);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#0c1a17';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
  });
  const n = Math.max(9, Math.round(nxPerimeter(e.pts) / (e.lw * 3.4)));
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let k = 0; k < n; k++) {
    const p = nxPointAt(e, k / n + 0.015);
    const d1 = e.lw * (0.7 + rand() * 1.1);
    const d2 = e.lw * (0.9 + rand() * 1.6) * (rand() > 0.5 ? 1 : -1);
    // مسار بزوايا قائمة: للداخل ثم انعطاف مماسي
    const x1 = p.x - p.nx * d1;
    const y1 = p.y - p.ny * d1;
    const x2 = x1 + p.tx * d2;
    const y2 = y1 + p.ty * d2;
    ctx.strokeStyle = '#37e59b';
    ctx.lineWidth = Math.max(1, 1.9 * e.w1);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    const align = Math.abs(p.tx) > Math.abs(p.ty);
    const x3 = align ? x2 : x2 - p.nx * e.lw * 0.8;
    const y3 = align ? y2 - p.ny * e.lw * 0.8 : y2;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.stroke();
    // عقدة الدائرة
    ctx.fillStyle = '#7cf0c0';
    ctx.beginPath();
    ctx.arc(x3, y3, Math.max(1.4, 2.3 * e.w1), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0c1a17';
    ctx.lineWidth = Math.max(0.8, 1 * e.w1);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.shadowColor = '#2dd4bf';
  ctx.shadowBlur = (3 + e.glow01 * 10) * e.scale;
  nxStrokeP(ctx, e.outer, '#2dd4bf', 1.9 * e.w1);
  ctx.restore();
};

NX_FRAME_DRAWERS['cyber-grid'] = (ctx, e) => {
  const b = e.box;
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#130a2d';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    const gapY = Math.max(4, e.lw * 1.25);
    ctx.lineWidth = Math.max(1, 1.15 * e.w1);
    ctx.strokeStyle = 'rgba(139,92,246,.6)';
    for (let y = b.y; y < b.y + b.h + gapY; y += gapY) {
      ctx.beginPath();
      ctx.moveTo(b.x - 2, y);
      ctx.lineTo(b.x + b.w + 2, y);
      ctx.stroke();
    }
    const gapX = Math.max(6, e.lw * 2.2);
    ctx.strokeStyle = 'rgba(34,211,238,.55)';
    for (let x = b.x - b.h * 0.3; x < b.x + b.w + b.h * 0.3; x += gapX) {
      ctx.beginPath();
      ctx.moveTo(x, b.y - 2);
      ctx.lineTo(x + b.h * 0.3, b.y + b.h + 2);
      ctx.stroke();
    }
  });
  ctx.save();
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = (5 + e.glow01 * 14) * e.scale;
  nxStrokeP(ctx, e.outer, '#22d3ee', 2.4 * e.w1);
  ctx.restore();
};

NX_FRAME_DRAWERS['crosshair'] = (ctx, e) => {
  nxStrokeP(ctx, e.outer, 'rgba(255,255,255,.72)', 2 * e.w1);
  for (let k = 0; k < 4; k++) {
    const p = nxPointAt(e, k / 4);
    const cx = p.x + p.nx * e.lw * 0.35;
    const cy = p.y + p.ny * e.lw * 0.35;
    const l = 3.1 * e.lw;
    ctx.save();
    ctx.shadowColor = NX_HUD;
    ctx.shadowBlur = (3 + e.glow01 * 10) * e.scale;
    ctx.strokeStyle = NX_HUD;
    ctx.lineWidth = 3 * e.w1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - l, cy); ctx.lineTo(cx + l, cy);
    ctx.moveTo(cx, cy - l); ctx.lineTo(cx, cy + l);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1.2, 1.7 * e.w1), 0, Math.PI * 2);
    ctx.fill();
  }
};

NX_FRAME_DRAWERS['rec-ring'] = (ctx, e) => {
  const pulse = 0.7 + 0.3 * Math.sin(e.time / 260);
  ctx.save();
  ctx.shadowColor = '#ff3b4e';
  ctx.shadowBlur = (8 + e.glow01 * 24) * e.scale;
  nxStrokeP(ctx, e.outer, `rgba(255,59,78,${(0.95 * pulse).toFixed(3)})`, 6 * e.w1, { join: 'round' });
  ctx.restore();
  nxStrokeP(ctx, e.inner, 'rgba(255,255,255,.35)', 1.2 * e.w1);
  // النقطة الحمراء أعلى الشكل
  let top = e.pts[0];
  for (const q of e.pts) if (q[1] < top[1]) top = q;
  const r = Math.max(2.2, e.lw * 1.05);
  ctx.save();
  ctx.shadowColor = '#ff3b4e';
  ctx.shadowBlur = (5 + e.glow01 * 12) * e.scale;
  ctx.fillStyle = '#ff3b4e';
  ctx.beginPath();
  ctx.arc(top[0], top[1] - r * 0.2, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1, 1.5 * e.w1);
  ctx.beginPath();
  ctx.arc(top[0], top[1] - r * 0.2, r, 0, Math.PI * 2);
  ctx.stroke();
};

NX_FRAME_DRAWERS['viewfinder'] = (ctx, e) => {
  const b = e.box;
  nxStrokeP(ctx, e.outer, '#ffffff', 2.2 * e.w1, { join: 'round' });
  nxCornerBrackets(ctx, b, Math.min(b.w, b.h) * 0.14, 2.6 * e.w1, 'rgba(255,255,255,.95)', 1.5 * e.w1);
  // مربع أعلى اليسار ودائرة أعلى اليمين
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6 * e.w1;
  ctx.strokeRect(b.x + b.w * 0.08, b.y + b.h * 0.08, 4.5 * e.w1, 4.5 * e.w1);
  ctx.beginPath();
  ctx.arc(b.x + b.w * 0.92 - 2 * e.w1, b.y + b.h * 0.08 + 2.4 * e.w1, 2.3 * e.w1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // مسطرة الزووم أسفل منتصف الشكل
  const cx = b.x + b.w / 2;
  const y = b.y + b.h + 4 * e.w1;
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.7 * e.w1;
  ctx.lineCap = 'round';
  for (let i = -3; i <= 3; i++) {
    const tx = cx + i * 3.4 * e.w1;
    const h = i % 3 === 0 ? 4.2 * e.w1 : 2.6 * e.w1;
    ctx.beginPath();
    ctx.moveTo(tx, y);
    ctx.lineTo(tx, y + h);
    ctx.stroke();
  }
  // مؤشر صغير فوق المسطرة
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx, y - 1.2 * e.w1);
  ctx.lineTo(cx - 1.6 * e.w1, y - 3.6 * e.w1);
  ctx.lineTo(cx + 1.6 * e.w1, y - 3.6 * e.w1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

NX_FRAME_DRAWERS['blueprint'] = (ctx, e) => {
  const b = e.box;
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = nxLinearGrad(ctx, b, [[0, '#1c3f7a'], [1, '#142a55']], 90);
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    const gap = Math.max(4, e.lw * 1.45);
    ctx.lineWidth = Math.max(0.8, 1 * e.w1);
    ctx.strokeStyle = 'rgba(255,255,255,.17)';
    for (let x = b.x; x < b.x + b.w + gap; x += gap) {
      ctx.beginPath();
      ctx.moveTo(x, b.y - 2);
      ctx.lineTo(x, b.y + b.h + 2);
      ctx.stroke();
    }
    for (let y = b.y; y < b.y + b.h + gap; y += gap) {
      ctx.beginPath();
      ctx.moveTo(b.x - 2, y);
      ctx.lineTo(b.x + b.w + 2, y);
      ctx.stroke();
    }
  });
  nxStrokeP(ctx, e.outer, '#dbeafe', 1.6 * e.w1);
  // خطوط قياس بعلامات طرفية
  ctx.save();
  ctx.strokeStyle = 'rgba(219,234,254,.85)';
  ctx.lineWidth = Math.max(1, 1.3 * e.w1);
  const y = b.y + b.h * 0.5;
  const x0 = b.x - 2.5 * e.lw;
  const x1 = b.x + b.w + 2.5 * e.lw;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.stroke();
  for (const xx of [x0, x1]) {
    ctx.beginPath();
    ctx.moveTo(xx, y - 5 * e.w1);
    ctx.lineTo(xx, y + 5 * e.w1);
    ctx.stroke();
  }
  for (let k = 0; k < 4; k++) {
    const p = nxPointAt(e, k / 4);
    const cx = p.x - p.nx * e.lw * 0.5;
    const cy = p.y - p.ny * e.lw * 0.5;
    const s = 2.3 * e.w1;
    ctx.beginPath();
    ctx.moveTo(cx - s, cy); ctx.lineTo(cx + s, cy);
    ctx.moveTo(cx, cy - s); ctx.lineTo(cx, cy + s);
    ctx.stroke();
  }
  ctx.restore();
};

/* ---------- الأخيرة (74-77) ---------- */

NX_FRAME_DRAWERS['rope'] = (ctx, e) => {
  const width = e.lw * 1.65;
  const inner = nxCustomBandClip(ctx, e, width, () => {
    const b = e.box;
    const g = nxLinearGrad(ctx, b, [[0, '#b07a42'], [0.5, '#8a5a2b'], [1, '#6a411c']], 90);
    ctx.fillStyle = g;
    ctx.fillRect(b.x - 40, b.y - 40, b.w + 80, b.h + 80);
    // جديلة ملتوية
    ctx.save();
    ctx.beginPath();
    ctx.rect(b.x - 40, b.y - 40, b.w + 80, b.h + 80);
    ctx.clip();
    const step = Math.max(3.5, width * 0.62);
    ctx.strokeStyle = 'rgba(60,35,12,.55)';
    ctx.lineWidth = Math.max(1, width * 0.16);
    for (let d = -b.h - 40; d < b.w + b.h + 80; d += step) {
      ctx.beginPath();
      ctx.moveTo(b.x + d, b.y - 40 - 20);
      ctx.lineTo(b.x + d + b.h + 120, b.y + b.h + 80);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(230,190,130,.35)';
    ctx.lineWidth = Math.max(0.8, width * 0.08);
    for (let d = -b.h - 40; d < b.w + b.h + 80; d += step) {
      ctx.beginPath();
      ctx.moveTo(b.x + d + step * 0.4, b.y - 40 - 20);
      ctx.lineTo(b.x + d + step * 0.4 + b.h + 120, b.y + b.h + 80);
      ctx.stroke();
    }
    ctx.restore();
  });
  nxStrokeP(ctx, e.outer, 'rgba(52,30,10,.8)', Math.max(1, width * 0.12));
  nxStrokeP(ctx, inner, 'rgba(52,30,10,.8)', Math.max(1, width * 0.12));
};

NX_FRAME_DRAWERS['chain'] = (ctx, e) => {
  const perim = nxPerimeter(e.pts);
  const linkL = Math.max(9, e.lw * 3.1);
  const count = Math.max(10, Math.round(perim / (linkL * 0.72)));
  const g = nxLinearGrad(ctx, e.box, NX_METALS['silver'], 45);
  for (let k = 0; k < count; k++) {
    const p = nxPointAt(e, k / count);
    const cx = p.x + p.nx * e.lw * 0.3;
    const cy = p.y + p.ny * e.lw * 0.3;
    const vertical = k % 2 === 0;
    const lwLink = Math.max(1.2, e.lw * 0.42);
    const w = vertical ? linkL * 0.52 : linkL;
    const h = vertical ? linkL : linkL * 0.52;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(p.ang);
    ctx.shadowColor = 'rgba(0,0,0,.45)';
    ctx.shadowBlur = 3 * e.scale;
    ctx.strokeStyle = g;
    ctx.lineWidth = lwLink;
    ctx.beginPath();
    const r = Math.min(w, h) / 2;
    if (ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, r);
    else ctx.rect(-w / 2, -h / 2, w, h);
    ctx.stroke();
    ctx.restore();
    // لمعة داخلية
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(p.ang);
    ctx.strokeStyle = 'rgba(255,255,255,.5)';
    ctx.lineWidth = Math.max(0.5, lwLink * 0.22);
    ctx.beginPath();
    const r2 = Math.min(w, h) / 2;
    if (ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, r2);
    else ctx.rect(-w / 2, -h / 2, w, h);
    ctx.stroke();
    ctx.restore();
  }
};

NX_FRAME_DRAWERS['film-strip'] = (ctx, e) => {
  const width = e.lw * 2.1;
  const inner = nxCustomBandClip(ctx, e, width, () => {
    const b = e.box;
    ctx.fillStyle = '#0d0d10';
    ctx.fillRect(b.x - 30, b.y - 30, b.w + 60, b.h + 60);
    // خطوط داخلية خفيفة
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    for (let y = b.y - 30; y < b.y + b.h + 30; y += 3) ctx.fillRect(b.x - 30, y, b.w + 60, 1);
  });
  const perim = nxPerimeter(e.pts);
  const step = Math.max(8, e.lw * 3.4);
  const count = Math.max(12, Math.round(perim / step));
  const holeW = Math.max(3.2, e.lw * 0.95);
  const holeH = Math.max(2.2, width * 0.32);
  const off = width * 0.29;
  for (let k = 0; k < count; k++) {
    const p = nxPointAt(e, k / count);
    for (const side of [-1, 1]) {
      const cx = p.x - p.nx * off * side;
      const cy = p.y - p.ny * off * side;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(p.ang);
      ctx.fillStyle = '#f5f5f5';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-holeW / 2, -holeH / 2, holeW, holeH, holeH * 0.3);
      else ctx.rect(-holeW / 2, -holeH / 2, holeW, holeH);
      ctx.fill();
      ctx.restore();
    }
  }
  nxStrokeP(ctx, e.outer, 'rgba(48,48,58,.95)', 1.4 * e.w1);
  nxStrokeP(ctx, inner, 'rgba(48,48,58,.95)', 1.4 * e.w1);
};

NX_FRAME_DRAWERS['polaroid'] = (ctx, e) => {
  const b = e.box;
  const ext = e.lw * 1.15;
  const bottom = ext + b.h * 0.16;
  const x = b.x - ext;
  const y = b.y - ext;
  const w = b.w + ext * 2;
  const h = b.h + ext + bottom;
  const radius = Math.max(2, 4 * e.w1);
  const card = new Path2D();
  if (card.roundRect) card.roundRect(x, y, w, h, radius);
  else card.rect(x, y, w, h);
  const hole = new Path2D();
  hole.rect(b.x, b.y, b.w, b.h);
  card.addPath(hole);

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)';
  ctx.shadowBlur = 10 * e.w1;
  ctx.shadowOffsetY = 3 * e.w1;
  ctx.fillStyle = '#f6f3ec';
  ctx.fill(card, 'evenodd');
  ctx.restore();

  // حد رفيع وظل داخلي لحافة الصورة
  nxStrokeP(ctx, (() => { const p = new Path2D(); if (p.roundRect) p.roundRect(x, y, w, h, radius); else p.rect(x, y, w, h); return p; })(), 'rgba(0,0,0,.22)', 1.2 * e.w1);
  nxStrokeP(ctx, e.outer, 'rgba(0,0,0,.22)', 1.2 * e.w1);

  // قلب صغير في مساحة الكتابة
  ctx.save();
  ctx.strokeStyle = 'rgba(120,116,108,.55)';
  ctx.lineWidth = Math.max(0.8, 1.2 * e.w1);
  const hs = Math.max(2, b.h * 0.035);
  nxMiniHeart(ctx, x + w - ext - hs * 2.2, y + h - bottom * 0.48, hs);
  ctx.stroke();
  ctx.restore();
};

/* ---------- الجديدة والمميزة (78-93) ---------- */

NX_FRAME_DRAWERS['amber-glow'] = (ctx, e) => nxNeonFrame(ctx, e, '#f5c241');

NX_FRAME_DRAWERS['sun-gold'] = (ctx, e) =>
  nxGradFrame(ctx, e, [[0, '#fff0b8'], [0.35, '#f5c241'], [0.7, '#d99a1f'], [1, '#f7d774']], 45);

NX_FRAME_DRAWERS['triple-line'] = (ctx, e) => {
  const g = nxLinearGrad(ctx, e.box, [[0, '#ffe9a8'], [0.5, '#f5c241'], [1, '#c98a12']], 45);
  nxStrokeP(ctx, e.outer, g, 7 * e.w1, { join: 'round' });
  nxStrokeP(ctx, e.inner, 'rgba(255,255,255,.9)', 2 * e.w1);
  const mid = nxPointsToPath(nxInsetPoints(e.pts, e.box, e.lw * 0.55));
  nxStrokeP(ctx, mid, 'rgba(255,255,255,.55)', 1.2 * e.w1);
};

NX_FRAME_DRAWERS['dashed-amber'] = (ctx, e) => {
  const g = nxLinearGrad(ctx, e.box, [[0, '#ffe9a8'], [0.5, '#f5c241'], [1, '#e7b443']], 45);
  const blur = (10 + e.glow01 * 30) * e.scale;
  ctx.save();
  ctx.shadowColor = 'rgba(245,194,65,.95)';
  ctx.shadowBlur = blur;
  nxStrokeP(ctx, e.outer, g, 5.4 * e.w1, { dash: [e.lw * 1.9, e.lw * 1.15], cap: 'round' });
  ctx.restore();
  nxStrokeP(ctx, e.outer, 'rgba(255,255,255,.75)', 1.5 * e.w1, { dash: [e.lw * 1.9, e.lw * 1.15], cap: 'round' });
};

NX_FRAME_DRAWERS['rainbow-dash'] = (ctx, e) => {
  const cx = e.box.x + e.box.w / 2;
  const cy = e.box.y + e.box.h / 2;
  let g;
  if (typeof ctx.createConicGradient === 'function') {
    g = ctx.createConicGradient(e.time * 0.0005, cx, cy);
    const stops = ['#ff4d4d', '#ff9f43', '#ffe63d', '#3ddc84', '#22e4ff', '#5b8cff', '#b26bff', '#ff4d4d'];
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  } else {
    g = nxLinearGrad(ctx, e.box, [[0, '#ff4d4d'], [0.3, '#ffe63d'], [0.6, '#22e4ff'], [1, '#b26bff']], 45);
  }
  nxStrokeP(ctx, e.outer, g, 5 * e.w1, { dash: [e.lw * 2.2, e.lw * 1.3], cap: 'round', join: 'round' });
};

NX_FRAME_DRAWERS['sunburst'] = (ctx, e) => {
  const b = e.box;
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const R = Math.hypot(b.w, b.h) / 2 + 8;
  const rays = 18;
  const rot = (e.time * 0.00012) % (Math.PI * 2);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#2a1f08';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    for (let i = 0; i < rays; i++) {
      const a0 = rot + (i / rays) * Math.PI * 2;
      const a1 = a0 + (Math.PI / rays) * 0.9;
      ctx.fillStyle = i % 2 ? '#f5c241' : '#ff9f1c';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.8);
    g.addColorStop(0, 'rgba(255,255,255,.28)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
  });
  nxStrokeP(ctx, e.outer, 'rgba(255,224,138,.9)', 1.4 * e.w1);
};

NX_FRAME_DRAWERS['candy-cane'] = (ctx, e) => {
  const b = e.box;
  const step = Math.max(2.4, e.lw * 1.05);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
    ctx.rotate(-Math.PI / 4);
    const R = Math.hypot(b.w, b.h) / 2 + step * 3;
    ctx.fillStyle = '#e63946';
    for (let x = -R; x < R; x += step * 2) ctx.fillRect(x, -R, step, R * 2);
    ctx.restore();
  });
  nxStrokeP(ctx, e.outer, 'rgba(120,20,28,.55)', 1.4 * e.w1);
};

NX_FRAME_DRAWERS['zebra'] = (ctx, e) => {
  const b = e.box;
  const step = Math.max(3, e.lw * 1.25);
  nxBandClip(ctx, e, () => {
    ctx.fillStyle = '#f7f7f5';
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    ctx.strokeStyle = '#141416';
    ctx.lineWidth = step * 0.62;
    ctx.lineCap = 'round';
    const amp = step * 0.5;
    const wl = step * 2.6;
    for (let x = b.x - step; x < b.x + b.w + step; x += step * 1.7) {
      ctx.beginPath();
      for (let y = b.y - 2; y <= b.y + b.h + 2; y += Math.max(2, step * 0.5)) {
        const xx = x + Math.sin((y / wl) * Math.PI * 2) * amp;
        if (y === b.y - 2) ctx.moveTo(xx, y); else ctx.lineTo(xx, y);
      }
      ctx.stroke();
    }
  });
  nxStrokeP(ctx, e.outer, '#141416', 1.4 * e.w1);
};

NX_FRAME_DRAWERS['sparkle'] = (ctx, e) => {
  nxStrokeP(ctx, e.outer, '#f5c241', 3 * e.w1, { join: 'round' });
  nxStrokeP(ctx, e.inner, 'rgba(255,255,255,.85)', 1.2 * e.w1);
  const n = 10;
  for (let k = 0; k < n; k++) {
    const p = nxPointAt(e, (k + 0.35) / n);
    const tw = 0.5 + 0.5 * Math.sin(e.time / 320 + k * 1.9);
    const r = e.lw * (0.45 + 0.75 * tw);
    const cx = p.x + p.nx * e.lw * 0.15;
    const cy = p.y + p.ny * e.lw * 0.15;
    ctx.save();
    ctx.strokeStyle = `rgba(255,236,170,${(0.35 + 0.65 * tw).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.8, e.w1 * 1.2);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
    ctx.moveTo(cx - r * 0.55, cy - r * 0.55); ctx.lineTo(cx + r * 0.55, cy + r * 0.55);
    ctx.moveTo(cx - r * 0.55, cy + r * 0.55); ctx.lineTo(cx + r * 0.55, cy - r * 0.55);
    ctx.stroke();
    ctx.restore();
  }
};

NX_FRAME_DRAWERS['fireflies'] = (ctx, e) => {
  nxStrokeP(ctx, e.outer, 'rgba(190,255,120,.35)', 1.4 * e.w1);
  const rand = nxSeeded(2024);
  const n = 16;
  for (let k = 0; k < n; k++) {
    const p = nxPointAt(e, k / n + rand() * 0.03);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(e.time / 420 + k * 1.3));
    const rr = Math.max(1, e.lw * (0.22 + 0.18 * rand()));
    const cx = p.x + p.nx * e.lw * (rand() * 0.5);
    const cy = p.y + p.ny * e.lw * (rand() * 0.5);
    ctx.save();
    ctx.globalAlpha *= 0.35 + 0.65 * tw;
    ctx.shadowColor = '#d4ff5e';
    ctx.shadowBlur = (8 + 16 * tw) * e.scale;
    ctx.fillStyle = '#e9ff9e';
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};

NX_FRAME_DRAWERS['bubbles'] = (ctx, e) => {
  const rand = nxSeeded(555);
  const n = 14;
  nxStrokeP(ctx, e.outer, 'rgba(140,220,255,.55)', 2 * e.w1);
  for (let k = 0; k < n; k++) {
    const p = nxPointAt(e, k / n + rand() * 0.04);
    const bob = Math.sin(e.time / 700 + k * 1.7) * e.lw * 0.14;
    const r = e.lw * (0.45 + rand() * 0.55);
    const cx = p.x + p.nx * (e.lw * 0.1 + bob);
    const cy = p.y + p.ny * (e.lw * 0.1 + bob);
    ctx.save();
    const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
    g.addColorStop(0, 'rgba(255,255,255,.85)');
    g.addColorStop(0.45, 'rgba(190,235,255,.25)');
    g.addColorStop(1, 'rgba(120,200,255,.35)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(210,240,255,.8)';
    ctx.lineWidth = Math.max(0.7, e.w1 * 0.9);
    ctx.stroke();
    ctx.restore();
  }
};

NX_FRAME_DRAWERS['petals'] = (ctx, e) => {
  nxStrokeP(ctx, e.outer, 'rgba(255,170,205,.75)', 2 * e.w1, { join: 'round' });
  const palette = ['#ff8fb3', '#ffc1d9', '#ffffff', '#f7a8c4', '#ffd6e6'];
  const rand = nxSeeded(88);
  const n = 16;
  for (let k = 0; k < n; k++) {
    const p = nxPointAt(e, k / n + 0.015);
    const len = e.lw * (1.9 + rand() * 0.7);
    const wid = len * 0.42;
    const ang = p.ang + (k % 2 ? 1 : -1) * (0.55 + rand() * 0.35);
    nxMiniLeaf(ctx, p.x + p.nx * e.lw * 0.2, p.y + p.ny * e.lw * 0.2, len, wid, ang, palette[k % palette.length]);
  }
};

NX_FRAME_DRAWERS['snow'] = (ctx, e) => {
  nxStrokeP(ctx, e.outer, 'rgba(220,244,255,.85)', 2.4 * e.w1, { join: 'round' });
  const flake = (cx, cy, r, rot, col) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(0.8, r * 0.22);
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ex = Math.cos(a) * r;
      const ey = Math.sin(a) * r;
      const bx = Math.cos(a) * r * 0.62;
      const by = Math.sin(a) * r * 0.62;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(ex, ey);
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a + 0.9) * r * 0.3, by + Math.sin(a + 0.9) * r * 0.3);
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a - 0.9) * r * 0.3, by + Math.sin(a - 0.9) * r * 0.3);
      ctx.stroke();
    }
    ctx.restore();
  };
  const n = 12;
  for (let k = 0; k < n; k++) {
    const p = nxPointAt(e, k / n + 0.018);
    flake(p.x, p.y, Math.max(2, e.lw * 0.78), e.time / 4000 + k, 'rgba(255,255,255,.95)');
  }
};

NX_FRAME_DRAWERS['gold-corners'] = (ctx, e) => {
  const g = nxLinearGrad(ctx, e.box, NX_METALS['gold'], 45);
  const len = Math.min(e.box.w, e.box.h) * 0.28;
  nxCornerBrackets(ctx, e.box, len, 5 * e.w1, g, e.lw * 0.25, 'rgba(0,0,0,.35)', 5 * e.scale);
  nxStrokeP(ctx, e.outer, 'rgba(245,194,65,.45)', 1.2 * e.w1);
};

NX_FRAME_DRAWERS['scan-beam'] = (ctx, e) => {
  nxStrokeP(ctx, e.outer, 'rgba(53,224,255,.75)', 2.4 * e.w1, { join: 'round' });
  const perim = nxPerimeter(e.pts);
  const seg = Math.max(16, perim * 0.18);
  const gap = Math.max(24, perim - seg);
  const blur = (10 + e.glow01 * 26) * e.scale;
  ctx.save();
  ctx.setLineDash([seg, gap]);
  ctx.lineDashOffset = -((e.time * 0.00032 * perim) % perim);
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(215,250,255,.98)';
  ctx.lineWidth = 4.6 * e.w1;
  ctx.shadowColor = 'rgba(120,235,255,.95)';
  ctx.shadowBlur = blur;
  ctx.stroke(e.outer);
  ctx.restore();
};

NX_FRAME_DRAWERS['aurora'] = (ctx, e) => {
  const cx = e.box.x + e.box.w / 2;
  const cy = e.box.y + e.box.h / 2;
  let g;
  if (typeof ctx.createConicGradient === 'function') {
    g = ctx.createConicGradient(e.time * 0.0003, cx, cy);
    g.addColorStop(0, '#5bf5c2');
    g.addColorStop(0.25, '#4f8dff');
    g.addColorStop(0.5, '#b26bff');
    g.addColorStop(0.75, '#5bf5c2');
    g.addColorStop(1, '#4f8dff');
  } else {
    g = nxLinearGrad(ctx, e.box, [[0, '#5bf5c2'], [0.5, '#4f8dff'], [1, '#b26bff']], 45);
  }
  const blur = (12 + e.glow01 * 32) * e.scale;
  ctx.save();
  ctx.shadowColor = 'rgba(90,220,255,.85)';
  ctx.shadowBlur = blur;
  ctx.strokeStyle = g;
  ctx.lineWidth = 4.6 * e.w1;
  ctx.lineJoin = 'round';
  ctx.stroke(e.outer);
  ctx.restore();
  nxStrokeP(ctx, e.outer, 'rgba(255,255,255,.45)', 1.2 * e.w1);
};

/* =========================================================================
 *  إطارات خاصة بكل شكل (50 إطاراً لكل شكل = 2000 إطار)
 *  - كل إطار يُولَّد لكل شكل بمعرّف: "shapeId::recipeId"
 *  - تُرسم بألوان قابلة للتحكم: e.colors.c1 (أساسي) و e.colors.c2 (ثانوي)
 * ========================================================================= */

const NX_COLOR_RECIPES = [
  { id: 'line', ar: 'خط', en: 'Line', draw: (ctx, e, c1) => { nxStrokeP(ctx, e.outer, c1, 4 * e.w1, { join: 'round' }); } },
  { id: 'line2', ar: 'خط ثانوي', en: 'Line 2', draw: (ctx, e, c1, c2) => { nxStrokeP(ctx, e.outer, c2, 4 * e.w1, { join: 'round' }); } },
  { id: 'double', ar: 'مزدوج', en: 'Double', draw: (ctx, e, c1, c2) => { nxStrokeP(ctx, e.outer, c1, 4.4 * e.w1, { join: 'round' }); nxStrokeP(ctx, e.inner, c2, 2.4 * e.w1, { join: 'round' }); } },
  { id: 'triple', ar: 'ثلاثي', en: 'Triple', draw: (ctx, e, c1, c2) => { nxStrokeP(ctx, e.outer, c1, 5 * e.w1, { join: 'round' }); nxStrokeP(ctx, e.inner, c1, 2 * e.w1); const mid = nxPointsToPath(nxInsetPoints(e.pts, e.box, e.lw * 0.55)); nxStrokeP(ctx, mid, c2, 1.4 * e.w1); } },
  { id: 'neon', ar: 'نيون', en: 'Neon', draw: (ctx, e, c1) => nxNeonFrame(ctx, e, c1) },
  { id: 'neon2', ar: 'نيون ثانوي', en: 'Neon 2', draw: (ctx, e, c1, c2) => nxNeonFrame(ctx, e, c2) },
  { id: 'neon-dual', ar: 'نيون مزدوج', en: 'Dual Neon', draw: (ctx, e, c1, c2) => {
      const blur = (10 + e.glow01 * 26) * e.scale;
      ctx.save();
      ctx.shadowColor = c1;
      ctx.shadowBlur = blur;
      ctx.strokeStyle = c1;
      ctx.lineWidth = 4.5 * e.w1;
      ctx.lineJoin = 'round';
      ctx.stroke(e.outer);
      ctx.restore();
      nxStrokeP(ctx, e.inner, c2, 2.2 * e.w1);
    } },
  { id: 'gradient', ar: 'تدرّج', en: 'Gradient', draw: (ctx, e, c1, c2) => nxGradFrame(ctx, e, [[0, c1], [1, c2]], 45) },
  { id: 'gradient-rev', ar: 'تدرّج معكوس', en: 'Gradient Reverse', draw: (ctx, e, c1, c2) => nxGradFrame(ctx, e, [[0, c2], [1, c1]], -45) },
  { id: 'gradient-glow', ar: 'تدرّج متوهج', en: 'Glow Gradient', draw: (ctx, e, c1, c2) => {
      const g = nxLinearGrad(ctx, e.box, [[0, c1], [1, c2]], 45);
      ctx.save();
      ctx.shadowColor = c1;
      ctx.shadowBlur = (10 + e.glow01 * 24) * e.scale;
      ctx.strokeStyle = g;
      ctx.lineWidth = 5 * e.w1;
      ctx.lineJoin = 'round';
      ctx.stroke(e.outer);
      ctx.restore();
      nxStrokeP(ctx, e.inner, 'rgba(255,255,255,.35)', 1.1 * e.w1);
    } },
  { id: 'dashed', ar: 'متقطّع', en: 'Dashed', draw: (ctx, e, c1) => { nxStrokeP(ctx, e.outer, c1, 4.4 * e.w1, { dash: [e.lw * 2, e.lw * 1.4], cap: 'round' }); } },
  { id: 'dashed2', ar: 'متقطّع ثانوي', en: 'Dashed 2', draw: (ctx, e, c1, c2) => { nxStrokeP(ctx, e.outer, c2, 4.4 * e.w1, { dash: [e.lw * 2, e.lw * 1.4], cap: 'round' }); } },
  { id: 'dotted', ar: 'منقّط', en: 'Dotted', draw: (ctx, e, c1) => { nxStrokeP(ctx, e.outer, c1, 4.6 * e.w1, { dash: [0.01, e.lw * 2], cap: 'round' }); } },
  { id: 'dotted2', ar: 'منقّط ثانوي', en: 'Dotted 2', draw: (ctx, e, c1, c2) => { nxStrokeP(ctx, e.outer, c2, 4.6 * e.w1, { dash: [0.01, e.lw * 2], cap: 'round' }); } },
  { id: 'dash-dot', ar: 'شرطة ونقطة', en: 'Dash Dot', draw: (ctx, e, c1) => { nxStrokeP(ctx, e.outer, c1, 3.8 * e.w1, { dash: [e.lw * 2.3, e.lw * 1.1, 0.01, e.lw * 1.1], cap: 'round' }); } },
  { id: 'halo', ar: 'هالة', en: 'Halo', draw: (ctx, e, c1) => {
      nxBandClip(ctx, e, () => {
        const b = e.box;
        ctx.globalAlpha *= 0.32;
        ctx.fillStyle = c1;
        ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
      });
      nxStrokeP(ctx, e.outer, c1, 1.8 * e.w1, { join: 'round' });
      nxStrokeP(ctx, e.inner, c1, 1.2 * e.w1);
    } },
  { id: 'glow-in', ar: 'توهج داخلي', en: 'Inner Glow', draw: (ctx, e, c1) => {
      const blur = (9 + e.glow01 * 22) * e.scale;
      ctx.save();
      ctx.shadowColor = c1;
      ctx.shadowBlur = blur;
      ctx.strokeStyle = c1;
      ctx.lineWidth = 3.4 * e.w1;
      ctx.stroke(e.inner);
      ctx.restore();
    } },
  { id: 'glow-out', ar: 'توهج خارجي', en: 'Outer Glow', draw: (ctx, e, c1, c2) => {
      const blur = (9 + e.glow01 * 22) * e.scale;
      ctx.save();
      ctx.shadowColor = c2;
      ctx.shadowBlur = blur;
      ctx.strokeStyle = c2;
      ctx.lineWidth = 3.6 * e.w1;
      ctx.stroke(e.outer);
      ctx.restore();
    } },
  { id: 'rings', ar: 'حلقات', en: 'Rings', draw: (ctx, e, c1, c2) => {
      nxStrokeP(ctx, e.outer, c1, 3 * e.w1, { join: 'round' });
      nxStrokeP(ctx, nxPointsToPath(nxInsetPoints(e.pts, e.box, e.lw * 1.4)), c2, 1.7 * e.w1);
      nxStrokeP(ctx, nxPointsToPath(nxInsetPoints(e.pts, e.box, e.lw * 2.6)), c1, 1.2 * e.w1);
    } },
  { id: 'pulse', ar: 'نبض', en: 'Pulse', draw: (ctx, e, c1) => {
      const p = 0.5 + 0.5 * Math.sin(e.time / 380);
      nxStrokeP(ctx, e.outer, c1, (3 + 2.2 * p) * e.w1, { join: 'round', alpha: 0.45 + 0.5 * p });
    } },
  { id: 'ticks', ar: 'شرطات', en: 'Ticks', draw: (ctx, e, c1, c2) => {
      const n = Math.max(14, Math.round(nxPerimeter(e.pts) / (e.lw * 2.2)));
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.2 * e.w1;
      for (let k = 0; k < n; k++) {
        const p = nxPointAt(e, k / n);
        ctx.strokeStyle = k % 2 ? c2 : c1;
        ctx.beginPath();
        ctx.moveTo(p.x - p.nx * e.lw * 0.9, p.y - p.ny * e.lw * 0.9);
        ctx.lineTo(p.x + p.nx * e.lw * 0.9, p.y + p.ny * e.lw * 0.9);
        ctx.stroke();
      }
      ctx.restore();
    } },
  { id: 'dots-around', ar: 'نقاط محيطية', en: 'Dots Around', draw: (ctx, e, c1, c2) => {
      const n = Math.max(10, Math.round(nxPerimeter(e.pts) / (e.lw * 2.4)));
      const r = Math.max(1.5, e.lw * 0.5);
      for (let k = 0; k < n; k++) {
        const p = nxPointAt(e, (k + 0.2) / n);
        ctx.fillStyle = k % 2 ? c2 : c1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, NX_TAU);
        ctx.fill();
      }
    } },
  { id: 'beads', ar: 'خرزات', en: 'Beads', draw: (ctx, e, c1, c2) => {
      const n = Math.max(8, Math.round(nxPerimeter(e.pts) / (e.lw * 2.9)));
      const r = Math.max(1.8, e.lw * 0.62);
      for (let k = 0; k < n; k++) {
        const p = nxPointAt(e, (k + 0.15) / n);
        ctx.fillStyle = k % 3 === 0 ? c2 : c1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, NX_TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.75)';
        ctx.beginPath();
        ctx.arc(p.x - r * 0.32, p.y - r * 0.32, r * 0.34, 0, NX_TAU);
        ctx.fill();
      }
    } },
  { id: 'dash-glow', ar: 'متقطّع متوهج', en: 'Glow Dash', draw: (ctx, e, c1) => {
      const blur = (9 + e.glow01 * 24) * e.scale;
      ctx.save();
      ctx.shadowColor = c1;
      ctx.shadowBlur = blur;
      nxStrokeP(ctx, e.outer, c1, 4.6 * e.w1, { dash: [e.lw * 2, e.lw * 1.3], cap: 'round' });
      ctx.restore();
      nxStrokeP(ctx, e.outer, 'rgba(255,255,255,.7)', 1.3 * e.w1, { dash: [e.lw * 2, e.lw * 1.3], cap: 'round' });
    } },
  { id: 'gradient-dash', ar: 'تدرّج متقطّع', en: 'Gradient Dash', draw: (ctx, e, c1, c2) => {
      const g = nxLinearGrad(ctx, e.box, [[0, c1], [1, c2]], 45);
      nxStrokeP(ctx, e.outer, g, 4.6 * e.w1, { dash: [e.lw * 2.3, e.lw * 1.4], cap: 'round' });
    } },
  { id: 'stars', ar: 'نجوم', en: 'Stars', draw: (ctx, e, c1, c2) => {
      const n = Math.max(8, Math.round(nxPerimeter(e.pts) / (e.lw * 2.7)));
      const r = Math.max(1.6, e.lw * 0.75);
      for (let k = 0; k < n; k++) {
        const p = nxPointAt(e, (k + 0.3) / n);
        ctx.fillStyle = k % 2 ? c2 : c1;
        nxMiniStar(ctx, p.x, p.y, r, 5, 0.45, k * 1.1);
        ctx.fill();
      }
    } },
  { id: 'sparkles', ar: 'بريق', en: 'Sparkles', draw: (ctx, e, c1, c2) => {
      const n = 10;
      for (let k = 0; k < n; k++) {
        const p = nxPointAt(e, (k + 0.35) / n);
        const tw = 0.5 + 0.5 * Math.sin(e.time / 320 + k * 1.9);
        const r = e.lw * (0.5 + 0.8 * tw);
        ctx.save();
        ctx.strokeStyle = k % 2 ? c2 : c1;
        ctx.globalAlpha *= 0.35 + 0.65 * tw;
        ctx.lineWidth = Math.max(0.8, e.w1 * 1.2);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x - r, p.y); ctx.lineTo(p.x + r, p.y);
        ctx.moveTo(p.x, p.y - r); ctx.lineTo(p.x, p.y + r);
        ctx.stroke();
        ctx.restore();
      }
    } },
  { id: 'hearts', ar: 'قلوب', en: 'Hearts', draw: (ctx, e, c1, c2) => {
      const n = Math.max(8, Math.round(nxPerimeter(e.pts) / (e.lw * 2.8)));
      const s = Math.max(1.5, e.lw * 0.68);
      for (let k = 0; k < n; k++) {
        const p = nxPointAt(e, (k + 0.02) / n);
        ctx.fillStyle = k % 3 === 0 ? c2 : c1;
        nxMiniHeart(ctx, p.x, p.y, s);
        ctx.fill();
      }
    } },
  { id: 'petals', ar: 'بتلات', en: 'Petals', draw: (ctx, e, c1, c2) => {
      const n = 16;
      for (let k = 0; k < n; k++) {
        const p = nxPointAt(e, (k + 0.015) / n);
        const len = e.lw * (1.9 + (k % 3) * 0.25);
        const ang = p.ang + (k % 2 ? 1 : -1) * 0.6;
        nxMiniLeaf(ctx, p.x + p.nx * e.lw * 0.2, p.y + p.ny * e.lw * 0.2, len, len * 0.42, ang, k % 2 ? c2 : c1);
      }
    } },
  { id: 'flowers', ar: 'ورود', en: 'Flowers', draw: (ctx, e, c1, c2) => {
      const n = 14;
      for (let k = 0; k < n; k++) {
        const p = nxPointAt(e, (k + 0.02) / n);
        nxMiniFlower(ctx, p.x, p.y, e.lw * 1.25, c1, c2);
      }
    } },
  { id: 'leaves', ar: 'أوراق', en: 'Leaves', draw: (ctx, e, c1, c2) => {
      const n = 20;
      for (let k = 0; k < n; k++) {
        const p = nxPointAt(e, (k + 0.012) / n);
        const off = (k % 2 ? 1 : -1) * e.lw * 0.35;
        const len = e.lw * (2 + (k % 4) * 0.2);
        const ang = p.ang + (k % 2 ? 1 : -1) * 1.1;
        nxMiniLeaf(ctx, p.x + p.nx * off, p.y + p.ny * off, len, len * 0.34, ang, k % 2 ? c2 : c1);
      }
    } },
  { id: 'zigzag', ar: 'متعرّج', en: 'Zigzag', draw: (ctx, e, c1) => {
      const perim = nxPerimeter(e.pts);
      const steps = Math.max(18, Math.min(160, Math.round(perim / (e.lw * 1.6))));
      ctx.save();
      ctx.strokeStyle = c1;
      ctx.lineWidth = 2.3 * e.w1;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let k = 0; k <= steps; k++) {
        const p = nxPointAt(e, k / steps);
        const off = (k % 2 ? 1 : -1) * e.lw * 0.62;
        const x = p.x + p.nx * off, y = p.y + p.ny * off;
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    } },
  { id: 'waves', ar: 'موجات', en: 'Waves', draw: (ctx, e, c1) => {
      const pts = e.pts;
      const n = pts.length;
      const cycles = Math.max(6, Math.round(nxPerimeter(pts) / (e.lw * 1.7)));
      const cx = e.box.x + e.box.w / 2, cy = e.box.y + e.box.h / 2;
      ctx.save();
      ctx.strokeStyle = c1;
      ctx.lineWidth = 2.3 * e.w1;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const pr = pts[i];
        let nx = pr[0] - cx, ny = pr[1] - cy;
        const nl = Math.hypot(nx, ny) || 1;
        nx /= nl; ny /= nl;
        const off = Math.sin((i / n) * cycles * NX_TAU) * e.lw * 0.45;
        const x = pr[0] + nx * off, y = pr[1] + ny * off;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    } },
  { id: 'waves-dual', ar: 'موجات مزدوجة', en: 'Dual Waves', draw: (ctx, e, c1, c2) => {
      const pts = e.pts;
      const n = pts.length;
      const cycles = Math.max(6, Math.round(nxPerimeter(pts) / (e.lw * 1.9)));
      const cx = e.box.x + e.box.w / 2, cy = e.box.y + e.box.h / 2;
      for (const pair of [[c1, 0], [c2, Math.PI]]) {
        ctx.save();
        ctx.strokeStyle = pair[0];
        ctx.lineWidth = 2 * e.w1;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const pr = pts[i];
          let nx = pr[0] - cx, ny = pr[1] - cy;
          const nl = Math.hypot(nx, ny) || 1;
          nx /= nl; ny /= nl;
          const off = Math.sin((i / n) * cycles * NX_TAU + pair[1]) * e.lw * 0.5;
          const x = pr[0] + nx * off, y = pr[1] + ny * off;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
    } },
  { id: 'stripes', ar: 'حزام مخطط', en: 'Stripes', draw: (ctx, e, c1, c2) => {
      nxBandClip(ctx, e, () => {
        const b = e.box;
        const step = Math.max(3, e.lw * 1.05);
        ctx.fillStyle = c2;
        ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
        ctx.save();
        ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
        ctx.rotate(-Math.PI / 4);
        const R = Math.hypot(b.w, b.h) / 2 + step * 3;
        ctx.fillStyle = c1;
        for (let x = -R; x < R; x += step * 2) ctx.fillRect(x, -R, step, R * 2);
        ctx.restore();
      });
      nxStrokeP(ctx, e.outer, 'rgba(0,0,0,.25)', 1.2 * e.w1);
    } },
  { id: 'checks', ar: 'حزام مربعات', en: 'Checks', draw: (ctx, e, c1, c2) => {
      nxBandClip(ctx, e, () => {
        const b = e.box;
        const cell = Math.max(3, e.lw * 1.1);
        ctx.fillStyle = c2;
        ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
        ctx.fillStyle = c1;
        let iy = 0;
        for (let y = b.y - cell; y < b.y + b.h + cell; y += cell, iy++) {
          let ix = 0;
          for (let x = b.x - cell; x < b.x + b.w + cell; x += cell, ix++) {
            if ((ix + iy) % 2 === 0) ctx.fillRect(x, y, cell, cell);
          }
        }
      });
      nxStrokeP(ctx, e.outer, 'rgba(0,0,0,.3)', 1.3 * e.w1);
    } },
  { id: 'dots-band', ar: 'حزام منقّط', en: 'Dotted Band', draw: (ctx, e, c1, c2) => {
      nxBandClip(ctx, e, () => {
        const b = e.box;
        const step = Math.max(4, e.lw * 1.4);
        const r = Math.max(1.2, e.lw * 0.4);
        ctx.fillStyle = c2;
        ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
        ctx.fillStyle = c1;
        let row = 0;
        for (let y = b.y; y < b.y + b.h + step; y += step * 0.9, row++) {
          for (let x = b.x + (row % 2 ? step / 2 : 0); x < b.x + b.w + step; x += step) {
            ctx.beginPath();
            ctx.arc(x, y, r, 0, NX_TAU);
            ctx.fill();
          }
        }
      });
      nxStrokeP(ctx, e.outer, 'rgba(0,0,0,.25)', 1.2 * e.w1);
    } },
  { id: 'confetti', ar: 'قصاصات', en: 'Confetti', draw: (ctx, e, c1, c2) => {
      const b = e.box;
      const rand = nxSeeded(313);
      const cols = [c1, c2, '#ffffff'];
      const n = Math.max(14, Math.round(nxPerimeter(e.pts) / (e.lw * 1.9)));
      nxBandClip(ctx, e, () => {
        ctx.fillStyle = 'rgba(10, 14, 22, .55)';
        ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
        for (let k = 0; k < n * 2; k++) {
          const p = nxPointAt(e, rand());
          const off = (rand() - 0.5) * e.lw * 1.3;
          ctx.save();
          ctx.translate(p.x + p.nx * off, p.y + p.ny * off);
          ctx.rotate(rand() * Math.PI);
          ctx.fillStyle = cols[Math.floor(rand() * cols.length)];
          const w = Math.max(2, e.lw * (0.35 + rand() * 0.45));
          ctx.fillRect(-w, -w * 0.4, w * 2, w * 0.8);
          ctx.restore();
        }
      });
      nxStrokeP(ctx, e.outer, c1, 1.2 * e.w1);
    } },
  { id: 'glitter', ar: 'لمعان', en: 'Glitter', draw: (ctx, e, c1, c2) => {
      const b = e.box;
      const rand = nxSeeded(419);
      const n = Math.max(18, Math.round(nxPerimeter(e.pts) / (e.lw * 1.5)));
      nxBandClip(ctx, e, () => {
        const g = nxLinearGrad(ctx, b, [[0, c2], [1, c1]], 60);
        ctx.fillStyle = g;
        ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
        for (let k = 0; k < n; k++) {
          const p = nxPointAt(e, k / n + rand() * 0.03);
          const off = (rand() - 0.5) * e.lw * 1.2;
          const tw = 0.45 + 0.55 * Math.abs(Math.sin(e.time / 240 + k * 1.7));
          const gx = p.x + p.nx * off;
          const gy = p.y + p.ny * off;
          ctx.fillStyle = `rgba(255,255,255,${(0.35 + 0.6 * tw).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(gx, gy, Math.max(0.8, e.lw * (0.12 + rand() * 0.2)), 0, NX_TAU);
          ctx.fill();
        }
      });
      nxStrokeP(ctx, e.outer, 'rgba(0,0,0,.35)', 1.4 * e.w1);
    } },
  { id: 'corners', ar: 'زوايا', en: 'Corners', draw: (ctx, e, c1, c2) => {
      const len = Math.min(e.box.w, e.box.h) * 0.26;
      nxCornerBrackets(ctx, e.box, len, 4.6 * e.w1, c1, e.lw * 0.25, 'rgba(0,0,0,.35)', 4 * e.scale);
      nxStrokeP(ctx, e.outer, c2, 1.4 * e.w1, { join: 'round' });
    } },
  { id: 'corners-glow', ar: 'زوايا متوهجة', en: 'Glow Corners', draw: (ctx, e, c1, c2) => {
      const len = Math.min(e.box.w, e.box.h) * 0.28;
      const blur = (10 + e.glow01 * 22) * e.scale;
      nxCornerBrackets(ctx, e.box, len, 5 * e.w1, c1, e.lw * 0.25, c2, blur);
      nxStrokeP(ctx, e.inner, c2, 1.1 * e.w1, { alpha: 0.7 });
    } },
  { id: 'circuit', ar: 'دوائر إلكترونية', en: 'Circuit', draw: (ctx, e, c1, c2) => {
      const n = 10;
      ctx.save();
      ctx.lineWidth = 1.6 * e.w1;
      ctx.lineCap = 'round';
      for (let k = 0; k < n; k++) {
        const p = nxPointAt(e, (k + 0.15) / n);
        const col = k % 2 ? c2 : c1;
        const ex = p.x + p.nx * e.lw * 1.05;
        const ey = p.y + p.ny * e.lw * 1.05;
        ctx.strokeStyle = col;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(ex, ey, Math.max(1.5, e.lw * 0.3), 0, NX_TAU);
        ctx.fill();
      }
      ctx.restore();
      nxStrokeP(ctx, e.outer, c1, 1.3 * e.w1, { alpha: 0.45 });
    } },
  { id: 'scan', ar: 'شعاع ماسح', en: 'Scan Beam', draw: (ctx, e, c1) => {
      nxStrokeP(ctx, e.outer, 'rgba(255,255,255,.16)', 1.6 * e.w1);
      const perim = nxPerimeter(e.pts);
      const seg = Math.max(16, perim * 0.2);
      ctx.save();
      ctx.setLineDash([seg, Math.max(24, perim - seg)]);
      ctx.lineDashOffset = -((e.time * 0.00032 * perim) % perim);
      ctx.lineCap = 'round';
      ctx.strokeStyle = c1;
      ctx.lineWidth = 4.4 * e.w1;
      ctx.shadowColor = c1;
      ctx.shadowBlur = (10 + e.glow01 * 24) * e.scale;
      ctx.stroke(e.outer);
      ctx.restore();
    } },
  { id: 'segments', ar: 'مقاطع', en: 'Segments', draw: (ctx, e, c1, c2) => {
      const perim = nxPerimeter(e.pts);
      const n = 4;
      const seg = (perim / n) * 0.72;
      const gap = (perim / n) * 0.28;
      nxStrokeP(ctx, e.inner, c2, 1.6 * e.w1, { alpha: 0.8 });
      nxStrokeP(ctx, e.outer, c1, 5 * e.w1, { dash: [seg, gap], cap: 'butt', join: 'round' });
    } },
  { id: 'scan2', ar: 'شعاع مزدوج', en: 'Dual Scan', draw: (ctx, e, c1, c2) => {
      const perim = nxPerimeter(e.pts);
      const seg = Math.max(14, perim * 0.16);
      const gap = Math.max(22, perim - seg);
      const beam = (col, shift) => {
        ctx.save();
        ctx.setLineDash([seg, gap]);
        ctx.lineDashOffset = -(((e.time * 0.0003 + shift) * perim) % perim);
        ctx.lineCap = 'round';
        ctx.strokeStyle = col;
        ctx.lineWidth = 4 * e.w1;
        ctx.shadowColor = col;
        ctx.shadowBlur = (8 + e.glow01 * 20) * e.scale;
        ctx.stroke(e.outer);
        ctx.restore();
      };
      beam(c1, 0);
      beam(c2, 0.5);
    } },
  { id: 'inner-dash', ar: 'داخلي متقطّع', en: 'Inner Dash', draw: (ctx, e, c1, c2) => {
      nxStrokeP(ctx, e.outer, c1, 1.8 * e.w1, { join: 'round', alpha: 0.85 });
      nxStrokeP(ctx, e.inner, c2, 3.6 * e.w1, { dash: [e.lw * 1.5, e.lw * 1.2], cap: 'round' });
    } },
  { id: 'ribbon', ar: 'شريط', en: 'Ribbon', draw: (ctx, e, c1, c2) => {
      nxStrokeP(ctx, nxPointsToPath(nxOffsetPoints(e.pts, e.box, e.lw * 0.45)), c1, 2.2 * e.w1, { join: 'round' });
      nxStrokeP(ctx, nxPointsToPath(nxInsetPoints(e.pts, e.box, e.lw * 0.45)), c2, 2.2 * e.w1, { join: 'round' });
    } },
  { id: 'halo-dots', ar: 'هالة منقّطة', en: 'Halo Dots', draw: (ctx, e, c1, c2) => {
      nxBandClip(ctx, e, () => {
        const b = e.box;
        ctx.globalAlpha *= 0.28;
        ctx.fillStyle = c2;
        ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
      });
      nxStrokeP(ctx, e.outer, c1, 1.6 * e.w1, { join: 'round' });
      const n = Math.max(10, Math.round(nxPerimeter(e.pts) / (e.lw * 2.1)));
      const r = Math.max(1.4, e.lw * 0.42);
      for (let k = 0; k < n; k++) {
        const p = nxPointAt(e, (k + 0.2) / n);
        ctx.fillStyle = k % 2 ? '#ffffff' : c1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, NX_TAU);
        ctx.fill();
      }
    } },
  { id: 'tri-beads', ar: 'خرز ثلاثي', en: 'Tri Beads', draw: (ctx, e, c1, c2) => {
      const n = Math.max(8, Math.round(nxPerimeter(e.pts) / (e.lw * 3.4)));
      const r = Math.max(2, e.lw * 0.72);
      const cols = [c1, c2, '#ffffff'];
      for (let k = 0; k < n; k++) {
        const p = nxPointAt(e, (k + 0.12) / n);
        ctx.fillStyle = cols[k % 3];
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * (k % 2 ? 0.75 : 1), 0, NX_TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,.3)';
        ctx.lineWidth = Math.max(0.7, e.w1 * 0.8);
        ctx.stroke();
      }
    } },
  { id: 'royal', ar: 'ملكي', en: 'Royal', draw: (ctx, e, c1, c2) => {
      const g = nxLinearGrad(ctx, e.box, [[0, c1], [0.5, c2], [1, c1]], 45);
      nxStrokeP(ctx, e.outer, g, 8 * e.w1, { join: 'round' });
      nxStrokeP(ctx, e.inner, 'rgba(255,255,255,.55)', 1.2 * e.w1);
      const len = Math.min(e.box.w, e.box.h) * 0.24;
      nxCornerBrackets(ctx, e.box, len, 3 * e.w1, c1, e.lw * 0.5, 'rgba(0,0,0,.3)', 4 * e.scale);
      const n = 8;
      const r = Math.max(1.5, e.lw * 0.55);
      for (let k = 0; k < n; k++) {
        const p = nxPointAt(e, (k + 0.5) / n);
        ctx.fillStyle = k % 2 ? c1 : '#ffffff';
        nxMiniStar(ctx, p.x, p.y, r, 5, 0.45, k);
        ctx.fill();
      }
    } }
];

/* ---- إضافة 150 نمطاً مشتقاً: ألوان معكوسة / عريض / معكوس عريض → 200 نمط لكل شكل ---- */
(function expandColorRecipes() {
  const base = NX_COLOR_RECIPES.slice();
  const boldEnv = (e, k) => {
    const c = Object.assign({}, e);
    c.w1 = (e.w1 || 1) * k;
    c.lw = (e.lw || 6) * k;
    c.scale = (e.scale || 1) * k;
    return c;
  };
  for (const r of base) {
    NX_COLOR_RECIPES.push({ id: r.id + '-swap', ar: r.ar + ' (معكوس)', en: r.en + ' Swap', draw: (ctx, e, c1, c2) => r.draw(ctx, e, c2, c1) });
  }
  for (const r of base) {
    NX_COLOR_RECIPES.push({ id: r.id + '-bold', ar: r.ar + ' (عريض)', en: r.en + ' Bold', draw: (ctx, e, c1, c2) => r.draw(ctx, boldEnv(e, 1.6), c1, c2) });
  }
  for (const r of base) {
    NX_COLOR_RECIPES.push({ id: r.id + '-swap-bold', ar: r.ar + ' (معكوس عريض)', en: r.en + ' Swap Bold', draw: (ctx, e, c1, c2) => r.draw(ctx, boldEnv(e, 1.6), c2, c1) });
  }
})();

/* توليد 200 إطار خاص لكل شكل (100 × 200 = 20,000 إطار) */
const SHAPE_FRAMES = [];
const SHAPE_FRAME_BY_ID = {};
for (const shape of SHAPES) {
  for (const r of NX_COLOR_RECIPES) {
    const id = `${shape.id}::${r.id}`;
    const entry = {
      id,
      shapeId: shape.id,
      recipeId: r.id,
      ar: `${r.ar} — ${shape.ar}`,
      en: `${r.en} — ${shape.en}`,
      groupAr: `إطارات ${shape.ar}`,
      groupEn: `Frames · ${shape.en}`
    };
    SHAPE_FRAMES.push(entry);
    SHAPE_FRAME_BY_ID[id] = entry;
    NX_FRAME_DRAWERS[id] = (ctx, e) => {
      const cc = (e && e.colors) || {};
      const c1 = cc.c1 || '#f5c241';
      const c2 = cc.c2 || '#f4a261';
      r.draw(ctx, e, c1, c2);
    };
  }
}

/* =========================================================================
 *  الرسم الرئيسي: دمج الفيس كام مع الشكل والإطار
 * ========================================================================= */

/** حساب صندوق الفيس كام (نسبة لأبعاد الإطار frameW × frameH). */
function nxPipBox(shapeId, frameW, frameH, sizePct, position, freeX, freeY, frameId) {
  const shape = nxShapeInfo(shapeId);
  const margin = Math.max(4, Math.round(frameW * 0.02));
  let w = Math.max(20, Math.round(frameW * (nxClamp(Number(sizePct) || 22, 5, 60) / 100)));
  let h = Math.max(10, Math.round(w / shape.aspect));
  const maxW = frameW - margin * 2;
  const maxH = frameH - margin * 2;
  if (w > maxW) { w = maxW; h = Math.max(10, Math.round(w / shape.aspect)); }
  if (h > maxH) { h = maxH; w = Math.max(20, Math.round(h * shape.aspect)); }
  let x, y;
  if (position === 'free') {
    const fx = nxClamp(Number.isFinite(Number(freeX)) ? Number(freeX) : 0.82, 0, 1);
    const fy = nxClamp(Number.isFinite(Number(freeY)) ? Number(freeY) : 0.8, 0, 1);
    x = fx * frameW - w / 2;
    y = fy * frameH - h / 2;
    const pad = Math.max(2, margin * 0.3);
    x = nxClamp(x, pad, Math.max(pad, frameW - w - pad));
    y = nxClamp(y, pad, Math.max(pad, frameH - h - pad));
  } else {
    const left = String(position || 'br').includes('l');
    const top = String(position || 'br').includes('t');
    x = left ? margin : frameW - margin - w;
    y = top ? margin : frameH - margin - h;
    if (frameId === 'polaroid' && !top) {
      y = Math.max(2, y - Math.round(h * 0.15));
    }
  }
  return { x, y, w, h };
}

/**
 * رسم الفيس كام بالشكل والإطار المختارين داخل ctx.
 * الإطار الهدف يبدأ من (originX, originY) بأبعاد frameW × frameH.
 * يعيد صندوق الفيس كام بإحداثيات الـ canvas (لاستخدامه في السحب الحر).
 */
function nxDrawPip(ctx, frameW, frameH, video, opts, time, originX, originY) {
  const o = opts || {};
  const t = time || 0;
  const ox = originX || 0;
  const oy = originY || 0;
  const shapeId = nxShapeInfo(o.shape).id;
  const frameId = nxFrameInfo(o.frame).id;
  const rel = nxPipBox(shapeId, frameW, frameH, o.size, o.position, o.freeX, o.freeY, frameId);
  const box = { x: ox + rel.x, y: oy + rel.y, w: rel.w, h: rel.h };

  const hasVideo = !!(video && video.readyState >= 2 && video.videoWidth);
  const pts = nxShapePoints(shapeId, box);
  const outer = nxPointsToPath(pts);
  const scale = box.w / 260;
  const thickness = nxClamp(Number(o.thickness) || 6, 1, 20);
  const lw = Math.max(0.8, thickness * scale);
  const innerPts = nxInsetPoints(pts, box, lw);
  const inner = nxPointsToPath(innerPts);
  const band = new Path2D();
  band.addPath(outer);
  band.addPath(inner);

  const env = {
    shapeId, frameId, box, pts, outer, inner, band,
    lw,
    w1: lw / 6,
    scale,
    glow01: nxClamp((Number.isFinite(Number(o.glow)) ? Number(o.glow) : 70) / 100, 0, 1),
    time: t,
    video: hasVideo ? video : null,
    hasVideo,
    colors: { c1: (o && o.color1) || '#f5c241', c2: (o && o.color2) || '#f4a261' }
  };

  const opacity = nxClamp((Number.isFinite(Number(o.opacity)) ? Number(o.opacity) : 100) / 100, 0.05, 1);

  ctx.save();
  ctx.globalAlpha *= opacity;

  // 1) قصّ الشكل ورسم صورة الكاميرا (أو بديل تجريبي للمصغرات)
  ctx.save();
  ctx.clip(outer, 'nonzero');
  if (hasVideo) {
    const sw = video.videoWidth;
    const sh = video.videoHeight;
    const sAspect = sw / sh;
    const tAspect = box.w / box.h;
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
    if (o.mirror) {
      ctx.save();
      ctx.translate(box.x + box.w, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, sx, sy, cw, ch, box.x, box.y, box.w, box.h);
      ctx.restore();
    } else {
      ctx.drawImage(video, sx, sy, cw, ch, box.x, box.y, box.w, box.h);
    }
  } else {
    // بديل تجريبي (مصغرات الإعدادات)
    const g = ctx.createLinearGradient(box.x, box.y, box.x + box.w, box.y + box.h);
    g.addColorStop(0, '#4a3b74');
    g.addColorStop(0.55, '#7b3f5e');
    g.addColorStop(1, '#b0454f');
    ctx.fillStyle = g;
    ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.fillStyle = 'rgba(255,255,255,.25)';
    ctx.beginPath();
    ctx.arc(box.x + box.w * 0.5, box.y + box.h * 0.42, Math.min(box.w, box.h) * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(box.x + box.w * 0.5, box.y + box.h * 0.99, box.w * 0.33, box.h * 0.32, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2) الإطار (إن وُجد)
  if (frameId !== 'none') {
    const drawer = NX_FRAME_DRAWERS[frameId];
    if (drawer) {
      ctx.save();
      try { drawer(ctx, env); } catch (err) { /* لا نُسقط الرسم بسبب إطار */ }
      ctx.restore();
    }
  }

  ctx.restore();
  return box;
}

/**
 * رسم الفيس كام داخل النافذة العائمة: الشكل والإطار يملآن كامل الحجم
 * (بدل نسبة صغيرة داخل إطار الشاشة كما في nxDrawPip).
 */
function nxDrawOverlayCam(ctx, W, H, video, opts, time) {
  const o = opts || {};
  const t = time || 0;
  const shapeId = nxShapeInfo(o.shape).id;
  const frameId = nxFrameInfo(o.frame).id;
  const shape = nxShapeInfo(shapeId);
  const pad = Math.max(4, Math.min(W, H) * 0.04);
  let bw = Math.max(8, W - pad * 2);
  let bh = Math.max(8, H - pad * 2);
  const aspect = shape.aspect || 1;
  if (bw / bh > aspect) bw = bh * aspect; else bh = bw / aspect;
  const box = { x: (W - bw) / 2, y: (H - bh) / 2, w: bw, h: bh };

  const hasVideo = !!(video && video.readyState >= 2 && video.videoWidth);
  const pts = nxShapePoints(shapeId, box);
  const outer = nxPointsToPath(pts);
  const scale = box.w / 260;
  const thickness = nxClamp(Number(o.thickness) || 6, 1, 20);
  const lw = Math.max(0.8, thickness * scale);
  const innerPts = nxInsetPoints(pts, box, lw);
  const inner = nxPointsToPath(innerPts);
  const band = new Path2D();
  band.addPath(outer);
  band.addPath(inner);

  const env = {
    shapeId, frameId, box, pts, outer, inner, band,
    lw,
    w1: lw / 6,
    scale,
    glow01: nxClamp((Number.isFinite(Number(o.glow)) ? Number(o.glow) : 70) / 100, 0, 1),
    time: t,
    video: hasVideo ? video : null,
    hasVideo,
    colors: { c1: (o && o.color1) || '#f5c241', c2: (o && o.color2) || '#f4a261' }
  };

  const opacity = nxClamp((Number.isFinite(Number(o.opacity)) ? Number(o.opacity) : 100) / 100, 0.05, 1);

  ctx.save();
  ctx.globalAlpha *= opacity;

  // 1) قصّ الشكل ورسم صورة الكاميرا
  ctx.save();
  ctx.clip(outer, 'nonzero');
  if (hasVideo) {
    const sw = video.videoWidth;
    const sh = video.videoHeight;
    const sAspect = sw / sh;
    const tAspect = box.w / box.h;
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
    if (o.mirror) {
      ctx.save();
      ctx.translate(box.x + box.w, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, sx, sy, cw, ch, box.x, box.y, box.w, box.h);
      ctx.restore();
    } else {
      ctx.drawImage(video, sx, sy, cw, ch, box.x, box.y, box.w, box.h);
    }
  }
  ctx.restore();

  // 2) الإطار (إن وُجد)
  if (frameId !== 'none') {
    const drawer = NX_FRAME_DRAWERS[frameId];
    if (drawer) {
      ctx.save();
      try { drawer(ctx, env); } catch (err) { /* لا نُسقط الرسم بسبب إطار */ }
      ctx.restore();
    }
  }

  ctx.restore();
  return box;
}

/** توليد صورة مصغّرة (DataURL) لشكل أو إطار — تُستخدم في شبكات الإعدادات. */
function nxMakeThumb(kind, id, sizeArg, colors) {
  const size = Math.max(48, Math.min(256, Math.round(Number(sizeArg) || 132)));
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#1d2534');
  bg.addColorStop(1, '#0f141d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  const base = {
    thickness: 10, glow: 85, size: 55, position: 'free', freeX: 0.5, freeY: 0.5,
    opacity: 100, mirror: false,
    color1: (colors && colors.c1) || '#f5c241',
    color2: (colors && colors.c2) || '#f4a261'
  };
  if (kind === 'shape') {
    nxDrawPip(ctx, size, size, null, { ...base, shape: id, frame: 'none' }, 1200, 0, 0);
  } else {
    // إطارات خاصة بالشكل: المعرف "shapeId::recipeId" → استخدم شكل الإطار نفسه
    const sep = String(id).indexOf('::');
    const sh = sep > 0 ? String(id).slice(0, sep) : 'circle';
    nxDrawPip(ctx, size, size, null, { ...base, shape: sh, frame: id }, 1200, 0, 0);
  }
  return cv.toDataURL('image/png');
}


















