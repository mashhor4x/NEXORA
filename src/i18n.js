'use strict';

/**
 * NEXORA — i18n.js
 * نظام اللغة (عربي / English):
 *  - قاموس عربي → إنجليزي (المفتاح = النص العربي الأصلي بعد تطبيع المسافات).
 *  - T(source)  : يترجم نصاً ثابتاً (يُستخدم في renderer.js).
 *  - TF(tpl, v) : يترجم قالباً يحتوي عناصر {name} ثم يستبدلها.
 *  - applyDom() : يترجم كل عقد النصوص والسمات (title / aria-label / placeholder / alt)
 *                 في الصفحة، مع الاحتفاظ بالنص العربي الأصلي لاستعادته عند العودة للعربية.
 *  - setLang(lang) / getLang() / onChange(cb).
 */
(function initNexoraI18n() {
  const AR_RE = /[\u0600-\u06FF]/;

  /* ============================ القاموس (AR → EN) ============================ */
  const EN = {
    /* ---- عام / الشريط العلوي ---- */
    'NEXORA — مسجّل الشاشة': 'NEXORA — Screen Recorder',
    'NEXORA — جاري التسجيل': 'NEXORA — Recording',
    '● NEXORA — جاري التسجيل': '● NEXORA — Recording',
    'مسجّل الشاشة': 'Screen Recorder',
    'NEXORA — كاميرا عائمة': 'NEXORA — Floating Camera',
    'الإعدادات': 'Settings',
    'إغلاق': 'Close',
    'فتح مجلد الحفظ': 'Open save folder',
    'تصغير': 'Minimize',
    'تكبير': 'Maximize',
    'تصغير النافذة': 'Minimize window',
    'تصغير النافذة (يستمر التسجيل)': 'Minimize window (recording continues)',
    'فتح المجلد': 'Open Folder',
    'فتح': 'Open',
    'إظهار الملف': 'Show file',
    'فتح المجلد بعد الحفظ': 'Open folder after saving',
    'المشغل الافتراضي': 'Default Player',
    'إلغاء': 'Cancel',
    'العودة': 'Go Back',
    'تنبيه': 'Warning',
    'تأكيد الحذف': 'Confirm delete',
    'مشغل التسجيل': 'Recording player',
    'لقطة': 'Screenshot',
    'لقطة شاشة': 'Screenshot',
    'لقطة شاشة PNG': 'PNG screenshot',
    'لقطة (Screenshot)': 'Screenshot',

    /* ---- أوضاع التسجيل ---- */
    'أوضاع التسجيل': 'Recording modes',
    'ملء الشاشة': 'Full Screen',
    'منطقة مخصصة': 'Custom Region',
    'كاميرا الويب': 'Webcam',
    'صوت فقط': 'Audio Only',
    'بدء التسجيل': 'Start recording',
    'إيقاف التسجيل': 'Stop Recording',
    'إنهاء التسجيل': 'End recording',
    'إيقاف مؤقت': 'Pause',
    'إيقاف مؤقت / استئناف': 'Pause / resume',
    'استئناف التسجيل': 'Resume recording',
    'جاري التسجيل — انقر للإيقاف': 'Recording — click to stop',
    'انقر للبدء': 'Click to start',
    'جاري التحضير…': 'Preparing…',
    'جاري قراءة المصادر…': 'Reading sources…',
    'جاري قراءة المساحة…': 'Reading free space…',
    'جاري قراءة الشاشات والنوافذ…': 'Reading screens and windows…',
    'جاري تحضير المعاينة…': 'Preparing preview…',
    'جاري تشغيل الكاميرا…': 'Starting camera…',
    'جاري تسجيل الصوت…': 'Recording audio…',
    'جاهز لتسجيل الصوت': 'Ready to record audio',
    'متوقف مؤقتاً': 'Paused',
    'متوقفة': 'Off',
    'موقوف مؤقتاً': 'Paused',
    'الميكروفون مكتوم': 'Microphone muted',
    'اضغط في أي مكان للإلغاء': 'Click anywhere to cancel',
    /* ---- المصادر ---- */
    'اختر مصدر التسجيل': 'Choose recording source',
    'تحديث': 'Refresh',
    'تحديث المصادر': 'Refresh sources',
    'الشاشات': 'Screens',
    'النوافذ المفتوحة': 'Open windows',
    'شاشة': 'Screen',
    'نافذة': 'Window',
    'بدون عنوان': 'Untitled',
    'الشاشة الرئيسية': 'Primary display',
    'لا يوجد مصدر': 'No source',
    'لا توجد مصادر': 'No sources',
    'تعذر قراءة المصادر': 'Could not read sources',
    'تعذر قراءة مصادر الشاشة': 'Could not read screen sources',
    'تعذر قراءة مصادر الشاشة:': 'Could not read screen sources: ',
    'لم يتم اختيار مصدر': 'No source selected',
    'لم يتم اختيار مصدر — افتح قائمة المصادر واضغط تحديث': 'No source selected — open the source list and press Refresh',
    'لم يتم العثور على مصادر التقاط. اضغط «تحديث».': 'No capture sources found. Press “Refresh”.',
    'تعذرت معاينة المصدر المحدد:': 'Could not preview the selected source: ',
    'تسجيل صوتي فقط': 'Audio-only recording',
    'اسحب على المعاينة لتحديد المنطقة المطلوبة — نقرة مزدوجة لإعادة الضبط': 'Drag on the preview to select the region — double-click to reset',
    'المنطقة صغيرة جداً — تمت إعادة الضبط': 'Region too small — reset to default',

    /* ---- الصوت / الفيديو في اللوحة ---- */
    'صوت النظام': 'System Audio',
    'الميكروفون': 'Microphone',
    'الكاميرا': 'Camera',
    'مفعّل': 'On',
    'مفعل': 'On',
    'طبقة الكاميرا': 'Camera layer',
    'طبقة الكاميرا فوق الشاشة': 'Camera layer over the screen',
    'طبقة الكاميرا غير مطبقة في وضع الكاميرا فقط': 'Camera layer is not applied in camera-only mode',
    'كتم / تشغيل الميكروفون': 'Mute / unmute microphone',
    'الميكروفون غير مفعّل في هذا التسجيل': 'Microphone is not enabled in this recording',
    'دقة الفيديو': 'Video resolution',
    'معدل الإطارات': 'Frame rate',
    'معدل الإطارات (حسب دعم الجهاز)': 'Frame rate (depending on device support)',
    '30 إطار/ث': '30 fps',
    '60 إطار/ث': '60 fps',
    '15 إطار/ث': '15 fps',
    'دائرة · نيون أحمر': 'Circle · Neon Red',

    /* ---- التسجيلات الأخيرة ---- */
    'التسجيلات الأخيرة': 'Recent Recordings',
    'عرض الكل': 'View all',
    'عرض أقل': 'Show less',
    'المساحة المتاحة في مجلد الحفظ': 'Free space in the save folder',
    'لا توجد تسجيلات محفوظة بعد': 'No saved recordings yet',
    'اضغط على زر': 'Press the',
    'لبدء أول تسجيل لك': 'button to start your first recording',
    'المساحة غير متاحة': 'Space unavailable',
    'الملف غير موجود': 'File not found',
    'الملف غير موجود على القرص': 'File not found on disk',
    'تشغيل': 'Play',
    'حذف': 'Delete',
    'خيارات أخرى': 'More options',
    'تشغيل بالمشغل الافتراضي': 'Play with default player',
    'نسخ المسار': 'Copy path',
    'حذف نهائياً': 'Delete Permanently',
    'تم نسخ المسار': 'Path copied',
    'تعذر النسخ': 'Copy failed',
    'تعذر فتح الملف': 'Could not open the file',
    'تم حذف التسجيل': 'Recording deleted',
    'حذف التسجيل نهائياً؟': 'Delete recording permanently?',
    'سيتم حذف الملف': 'The file',
    'من القرص، ولا يمكن التراجع عن ذلك.': 'will be deleted from disk — this cannot be undone.',

    /* ---- نافذة العدّاد / الإغلاق ---- */
    'هناك تسجيل جارٍ الآن': 'A recording is in progress',
    'إذا أغلقت التطبيق أثناء التسجيل سيُفقد المقطع. أنهِ التسجيل أولاً ثم أغلق التطبيق.': 'If you close the app while recording, the clip will be lost. Finish the recording first, then close the app.',

    /* ---- الإعدادات: التبويبات ---- */
    'التسجيل': 'Recording',
    'الصوت': 'Audio',
    'الشاشة': 'Screen',
    'المؤثرات': 'Effects',
    'الإشعارات': 'Notifications',
    'الأداء': 'Performance',
    'الاختصارات': 'Shortcuts',
    'الحفظ': 'Saving',
    'التشغيل والبدء': 'Startup',
    'عام': 'General',
    'اللغة والثيم': 'Language & Theme',
    /* ---- إعدادات: تبويب التسجيل ---- */
    'عدّاد تنازلي قبل البدء': 'Countdown before start',
    'يظهر برقم كبير وسط الشاشة': 'Shown as a large number in the center',
    'إيقاف': 'Off',
    '3 ثوانٍ': '3 seconds',
    '5 ثوانٍ': '5 seconds',
    '10 ثوانٍ': '10 seconds',
    'معدل البت (Bitrate)': 'Bitrate',
    'إيقاف تلقائي بعد': 'Auto-stop after',
    'ينهي التسجيل ويحفظه تلقائياً': 'Ends and saves the recording automatically',
    '15 دقيقة': '15 minutes',
    '30 دقيقة': '30 minutes',
    '60 دقيقة': '60 minutes',
    'مدة مخصصة…': 'Custom duration…',
    'دقيقة': 'minute',
    'تنسيق الحفظ الافتراضي': 'Default save format',
    'MP4 (H.264/AAC) عند دعم الجهاز': 'MP4 (H.264/AAC) when supported',
    'تلقائي (الأفضل المتاح)': 'Auto (best available)',
    'ترميز الفيديو (Performance)': 'Video encoder (Performance)',
    'يُطبَّق بعد إعادة تشغيل التطبيق': 'Applies after restarting the app',
    'تلقائي (الأفضل للجهاز)': 'Auto (best for this device)',
    'كرت الشاشة (GPU — أسرع)': 'GPU — faster',
    'المعالج (CPU — متوافق مع كل الأجهزة)': 'CPU — maximum compatibility',
    'وضع التوافق للأجهزة الضعيفة': 'Compatibility mode for weak devices',
    'تعطيل تسريع الرسومات — للكروت الضعيفة (يُطبَّق بعد إعادة التشغيل)': 'Disables hardware acceleration — for weak GPUs (applies after restart)',
    'وضع التوافق': 'Compatibility mode',

    /* ---- إعدادات: تبويب الكاميرا ---- */
    'الكاميرا والفيس كام': 'Camera & Facecam',
    'معاينة مباشرة': 'Live preview',
    'إظهار الفيس كام فوق التسجيل': 'Show facecam over the recording',
    'عكس أفقي (Mirror)': 'Mirror horizontally',
    'عكس أفقي': 'Mirror',
    'إظهار الفيس كام': 'Show facecam',
    'جهاز الكاميرا': 'Camera device',
    'الكاميرا الافتراضية': 'Default camera',
    'دقة الكاميرا': 'Camera resolution',
    'تلقائي (حتى 1080p)': 'Auto (up to 1080p)',
    '720p (أخف على الجهاز)': '720p (lighter on the device)',
    '1080p (أعلى جودة)': '1080p (best quality)',
    'الحجم': 'Size',
    'الشفافية (Opacity)': 'Opacity',
    'سماكة الإطار': 'Frame thickness',
    'شدة التوهج': 'Glow intensity',
    'الموضع': 'Position',
    'أو اسحب الفيس كام مباشرة على المعاينة': 'Or drag the facecam directly on the preview',
    'موضع حر': 'Free position',
    '(اسحب على المعاينة)': '(drag on the preview)',
    'أعلى اليسار': 'Top left',
    'أعلى اليمين': 'Top right',
    'أسفل اليسار': 'Bottom left',
    'أسفل اليمين': 'Bottom right',
    'ألوان الإطارات الخاصة': 'Shape frame colors',
    'تُطبَّق على إطارات الشكل الـ 50 (لكل شكل إطاراته الخاصة)': "Applied to the shape's dedicated frames (each shape has its own frames)",
    'أساسي': 'Primary',
    'ثانوي': 'Secondary',
    'اللون الأساسي للإطار': 'Primary frame color',
    'اللون الثانوي للإطار': 'Secondary frame color',
    'ذهبي': 'Gold',
    'سماوي': 'Cyan',
    'وردي': 'Pink',
    'أخضر': 'Green',
    'ناري': 'Fiery',
    'فضي': 'Silver',
    'شكل الفيس كام': 'Facecam shape',
    '100 شكل': '100 shapes',
    'إطار الفيس كام': 'Facecam frame',
    '200 إطاراً للشكل': '200 frames per shape',
    'إطارات الشكل الحالي (200)': 'Current shape frames (200)',
    'إطارات عامة (93)': 'General frames (93)',
    'ابحث باسم الإطار… (مثل: ذهبي، نيون، HUD)': 'Search frames by name… (e.g. gold, neon, HUD)',
    'ابحث عن ثيم… (مثل: ليلي أزرق، نهاري ذهبي)': 'Search themes… (e.g. Midnight Blue, Golden Dawn)',
    'فتح إعدادات الكاميرا (الشكل والإطار والموضع)': 'Open camera settings (shape, frame and position)',
    'اسحب الفيس كام على المعاينة لوضعه في أي مكان': 'Drag the facecam on the preview to place it anywhere',
    /* ---- إعدادات: تبويب الصوت ---- */
    'اختر جهاز الإدخال المستخدم للتسجيل': 'Choose the input device used for recording',
    'الميكروفون الافتراضي': 'Default microphone',
    'مستوى الميكروفون': 'Microphone level',
    'كتم الضوضاء (Noise Suppression)': 'Noise suppression',
    'كتم الضوضاء': 'Noise suppression',
    'مؤشر مستوى الميكروفون الحي': 'Live microphone level meter',
    'مستوى صوت النظام': 'System audio level',
    'إظهار مؤشرات الصوت': 'Show audio meters',
    'مؤشرات الصوت': 'Audio meters',
    'جودة الصوت': 'Audio quality',
    'معدل بت الصوت المسجل': 'Recorded audio bitrate',
    '192 kbps (موصى به)': '192 kbps (recommended)',
    '256 kbps (أعلى جودة)': '256 kbps (best quality)',
    'حفظ ملف صوتي منفصل (Audio) بجانب الفيديو': 'Save a separate audio file next to the video',
    'لفصل الصوت واستخدامه في CapCut / Adobe وغيرها بسهولة': 'Easily reuse the audio in CapCut / Adobe and other editors',
    'ملف صوتي منفصل': 'Separate audio file',

    /* ---- إعدادات: تبويب الشاشة ---- */
    'الشاشة والماوس': 'Screen & Mouse',
    'إظهار مؤشر الماوس في التسجيل': 'Show the mouse cursor in the recording',
    'مؤشر الماوس': 'Mouse cursor',
    'إبراز نقرات الماوس (دائرة تنبض عند النقر)': 'Highlight mouse clicks (pulsing ring on click)',
    'إبراز النقرات': 'Click highlight',
    'لون إبراز النقرات': 'Click highlight color',

    /* ---- إعدادات: تبويب الاختصارات ---- */
    'الاختصارات العامة': 'Global shortcuts',
    'تعمل هذه الاختصارات حتى والتطبيق في الخلفية (عبر نظام الاختصارات العام في ويندوز).': 'These shortcuts work even while the app is in the background (via Windows global shortcuts).',
    'بدء / إيقاف التسجيل': 'Start / stop recording',
    'انقر على الحقل ثم اضغط التركيبة المطلوبة (مثل F9 أو Ctrl+Shift+R). زر Esc للإلغاء.': 'Click a field, then press the desired combination (e.g. F9 or Ctrl+Shift+R). Press Esc to cancel.',
    'استعادة الاختصارات الافتراضية': 'Restore default shortcuts',

    /* ---- إعدادات: تبويب الحفظ ---- */
    'الحفظ والتسمية': 'Saving & Naming',
    'مجلد الحفظ': 'Save folder',
    'تغيير المجلد…': 'Change folder…',
    'استعادة الافتراضي': 'Restore default',
    'نمط تسمية الملف': 'File naming pattern',
    'التاريخ والوقت (NEXORA_2026-01-01_12-00-00)': 'Date & time (NEXORA_2026-01-01_12-00-00)',
    'اسم مخصص + رقم (اسم_1، اسم_2 …)': 'Custom name + number (Name_1, Name_2 …)',
    'اسم الملف': 'File name',
    'فتح مجلد التسجيلات تلقائياً بعد الحفظ': 'Open the recordings folder after saving',
    'تنبيه عند امتلاء القرص': 'Warn when the disk is almost full',
    'تنبيه القرص': 'Disk warning',

    /* ---- إعدادات: تبويب المؤثرات ---- */
    'حجم دائرة النقر': 'Click ring size',
    'مدة أثر النقر': 'Click effect duration',
    '0.52 ث': '0.52 s',
    'توهج خفيف حول المؤشر (يبرز مكان الماوس في الفيديو)': 'Soft glow around the cursor (highlights the mouse in the video)',
    'توهج المؤشر': 'Cursor glow',

    /* ---- إعدادات: تبويب الإشعارات ---- */
    'مدة ظهور الإشعارات': 'Toast duration',
    '4.2 ث': '4.2 s',
    'إشعار عند بدء التسجيل': 'Notify when recording starts',
    'إشعار البدء': 'Start notification',
    'إشعار عند الإيقاف المؤقت / الاستئناف': 'Notify on pause / resume',
    'إشعار الإيقاف المؤقت': 'Pause notification',

    /* ---- إعدادات: تبويب الأداء ---- */
    'جودة المعاينة': 'Preview quality',
    'أخف على الأجهزة الضعيفة — لا تؤثر على جودة التسجيل': 'Lighter on weak devices — does not affect recording quality',
    'منخفضة (أخف)': 'Low (lightest)',
    'عادية': 'Normal',
    'عالية': 'High',
    'معدل تحديث المعاينة': 'Preview refresh rate',
    'لا يؤثر على معدل إطارات التسجيل': 'Does not affect the recording frame rate',

    /* ---- إعدادات: تبويب التشغيل والبدء ---- */
    'وضع الالتقاط الافتراضي': 'Default capture mode',
    'نفس أوضاع الصف العلوي (ملء الشاشة / منطقة / كاميرا / صوت)': 'Same as the top row modes (screen / region / camera / audio)',
    'التشغيل مع بدء تشغيل ويندوز': 'Launch at Windows startup',
    'بدء التشغيل': 'Auto launch',
    'تصغير التطبيق إلى درج النظام (Tray) أثناء التسجيل': 'Minimize the app to the system tray while recording',
    'درج النظام': 'System tray',
    'إخفاء التطبيق في الخلفية وإظهار نافذة كاميرا عائمة أثناء التسجيل': 'Hide the app in the background and show a floating camera window while recording',
    'نافذة الكاميرا العائمة': 'Floating camera window',
    /* ---- إعدادات: تبويب عام ---- */
    'المظهر السريع': 'Quick appearance',
    'للثيمات الكاملة (1000 ثيم) افتح تبويب «اللغة والثيم»': 'For the full themes (1000 themes) open the “Language & Theme” tab',
    'فاتح': 'Light',
    'غامق': 'Dark',
    'إعادة تعيين كل الإعدادات': 'Reset all settings',
    'مسجّل شاشة احترافي — 100 شكل و20,093 إطاراً للفيس كام (200 إطار خاص لكل شكل)، و1000 ثيم في 20 عائلة أسلوبية مختلفة، و12 قسماً في الإعدادات، وإعدادات كاملة للتسجيل والصوت والشاشة والاختصارات والحفظ.': 'Professional screen recorder — 100 facecam shapes and 20,093 frames (200 dedicated frames per shape), 1000 themes across 20 style families, 12 settings sections, and full recording, audio, screen, shortcuts and saving options.',

    /* ---- إعدادات: تبويب اللغة والثيم ---- */
    'اللغة': 'Language',
    'لغة واجهة التطبيق': 'App interface language',
    'العربية (RTL)': 'العربية (RTL)',
    'English — قريباً': 'English — coming soon',
    'English (LTR)': 'English (LTR)',
    'الثيمات — 1000 ثيم جاهز': 'Themes — 1000 ready themes',
    'اضغط أي ثيم ليُطبَّق فوراً على كل الواجهة': 'Click any theme to apply it instantly to the whole UI',
    'افتراضي (بدون ثيم)': 'Default (no theme)',
    'الثيم الحالي: الافتراضي': 'Current theme: Default',
    'الثيم الحالي:': 'Current theme: ',
    'عرض المزيد': 'Show more',
    'عرض المزيد (+': 'Show more (+',
    'حفظ الإعدادات': 'Save Settings',

    /* ---- رسائل التنبيهات (Toasts) ---- */
    'أوقف التسجيل أولاً لتغيير الإعدادات': 'Stop the recording first to change settings',
    'استخدم مفتاحاً معدّلاً (Ctrl / Alt / Shift) مع الحروف والأرقام': 'Use a modifier key (Ctrl / Alt / Shift) with letters and numbers',
    'اسحب الفيس كام على المعاينة الرئيسية لوضعه في أي مكان': 'Drag the facecam on the main preview to place it anywhere',
    'اضغط الاختصار…': 'Press shortcut…',
    'الإعدادات المطلوبة غير مدعومة': 'The requested settings are not supported',
    'الجهاز المحفوظ (غير متصل حالياً)': 'Saved device (currently disconnected)',
    'الجهاز غير موجود': 'Device not found',
    'الجهاز مستخدم من تطبيق آخر': 'Device is in use by another app',
    'الكاميرا غير متاحة': 'Camera unavailable',
    'الكاميرا غير متاحة — تحقق من توصيلها': 'Camera unavailable — check the connection',
    'الكاميرا لا ترسل صورة': 'The camera is not sending video',
    'المصادر:': 'Sources: ',
    'المصدر المحدد لا يرسل صورة': 'The selected source is not sending video',
    'الميكروفون غير مفعّل في هذا التسجيل': 'Microphone is not enabled in this recording',
    'انتهى بث المصدر — سيتم إنهاء التسجيل': 'Source stream ended — the recording will be finalized',
    'انقطعت الكاميرا': 'Camera disconnected',
    'بدأ التسجيل': 'Recording started',
    'بدون إطار': 'No frame',
    'تحذير: المساحة الحرة أقل من 600 ميغابايت': 'Warning: free space is below 600 MB',
    'تعذر التقاط المصدر — جرّب تحديث المصادر': 'Could not capture the source — try refreshing sources',
    'تعذر التقاط صوت النظام — سيتم المتابعة بدونه': 'Could not capture system audio — continuing without it',
    'تعذر الوصول إلى الميكروفون:': 'Could not access the microphone: ',
    'تعذر بدء التسجيل:': 'Could not start recording: ',
    'تعذر تسجيل الاختصار:': 'Could not register shortcut: ',
    'تعذر تشغيل الكاميرا — قد تكون مستخدمة في نافذة أخرى': 'Could not start the camera — it may be in use by another window',
    'تعذر تشغيل الكاميرا:': 'Could not start the camera: ',
    'تعذر حفظ الإعدادات': 'Could not save settings',
    'تعذر حفظ التسجيل:': 'Could not save the recording: ',
    'تعذر حفظ اللقطة:': 'Could not save the screenshot: ',
    'تعذر فتح الكاميرا — سيتم التسجيل بدون طبقة الكاميرا': 'Could not open the camera — recording without the camera layer',
    'تعذر فتح الكاميرا:': 'Could not open the camera: ',
    'تم إيقاف طبقة الكاميرا': 'Camera layer turned off',
    'تم استئناف التسجيل': 'Recording resumed',
    'تم الإيقاف المؤقت للتسجيل': 'Recording paused',
    'تم الوصول إلى المدة المحددة — جارٍ إنهاء التسجيل': 'Time limit reached — finishing the recording',
    'تم تجاهل التسجيل': 'Recording discarded',
    'تم تشغيل الميكروفون': 'Microphone on',
    'تم تشغيل طبقة الكاميرا': 'Camera layer turned on',
    'تم تغيير مجلد الحفظ': 'Save folder changed',
    'تم حفظ الإعدادات': 'Settings saved',
    'تم حفظ اللقطة:': 'Screenshot saved: ',
    'تم حفظ ملف الصوت المنفصل:': 'Separate audio file saved: ',
    'تم رفض الإذن': 'Permission denied',
    'تم كتم الميكروفون': 'Microphone muted',
    'تمت إعادة تعيين الإعدادات — اضغط «حفظ الإعدادات» للتأكيد': 'Settings reset — press “Save Settings” to confirm',
    'تمت استعادة الاختصارات الافتراضية (F9 / F10 / F11)': 'Default shortcuts restored (F9 / F10 / F11)',
    'تمت استعادة المجلد الافتراضي': 'Default folder restored',
    'حدث خطأ أثناء التسجيل:': 'An error occurred while recording: ',
    'خطأ أثناء إنهاء التسجيل:': 'Error while finishing the recording: ',
    'خطأ غير معروف': 'Unknown error',
    'فعّل الميكروفون أو صوت النظام لتسجيل الصوت': 'Enable the microphone or system audio to record sound',
    'لا توجد صورة متاحة الآن': 'No image available right now',
    'لا يوجد مصدر صوت متاح للتسجيل': 'No audio source available for recording',
    'لا يوجد مصدر صوت مفعّل — فعّل الميكروفون أو صوت النظام': 'No audio source enabled — enable the microphone or system audio',
    'لم يتم استلام إطارات من المصدر': 'No frames received from the source',
    'لم يتم تسجيل أي بيانات': 'No data was recorded',
    'مساحة القرص ممتلئة تقريباً — حرّر مساحة ثم أعد المحاولة': 'Disk is almost full — free some space and try again',
    'هذا الاختصار مستخدم لحقل آخر': 'This shortcut is already used by another field',
    '— عائلة:': '— Family: ',
    'عائلة:': 'Family: ',
    /* ---- وحدات وكلمات تُدمج داخل نصوص مركّبة ---- */
    'ث': ' s',
    'ثيماً': ' themes',
    '،': ', ',
    'عرض': 'Showing ',
    'من': ' of ',
    'دائرية': 'Circle',
    'مستطيل': 'Rectangle',

    /* ---- قوالب تحتوي متغيرات {name} (تُستخدم مع TF) ---- */
    '{n} غيغابايت': '{n} GB',
    'تم حفظ التسجيل: {name}': 'Recording saved: {name}',
    '{free} متاح من {total}': '{free} free of {total}',
    '{n} شكلاً': '{n} shapes',
    'لا توجد إطارات مطابقة لـ «{q}» — جرّب كلمة أخرى': 'No frames match “{q}” — try another word',
    'عرض {a} من {b} إطاراً ({sh})': 'Showing {a} of {b} frames ({sh})',
    '{n} إطاراً خاصة بـ {sh}': '{n} frames for {sh}',
    'عرض {a} من {b} إطاراً': 'Showing {a} of {b} frames',
    '{n} إطاراً عاماً': '{n} general frames',
    'ميكروفون {n}': 'Microphone {n}',
    'كاميرا {n}': 'Camera {n}',

    /* ---- نافذة الكاميرا العائمة ---- */
    'إظهار نافذة التطبيق': 'Show app window',
    'إظهار النافذة': 'Show window',
    'اسحب لتغيير الحجم': 'Drag to resize',
    /* __DICT_MORE__ */
  };
  /* ============================ محرّك الترجمة ============================ */
  let lang = 'ar';

  const textOrig = new WeakMap();       // text node → آخر نص عربي تمت ترجمته
  const textTranslated = new WeakMap(); // text node → النص الإنجليزي الذي وُضع
  const attrStore = new WeakMap();      // element → { attr: { orig, tr } }

  const ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE']);

  function norm(s) {
    return String(s).replace(/\s+/g, ' ').trim();
  }

  /** ترجمة نص عربي ثابت إلى الإنجليزية (يرجع النص كما هو في الوضع العربي). */
  function t(source) {
    if (lang !== 'en') return source;
    if (typeof source !== 'string' || !AR_RE.test(source)) return source;
    const hit = EN[norm(source)];
    return hit === undefined ? source : hit;
  }

  /** ترجمة قالب يحتوي متغيرات {name} ثم استبدالها. */
  function tf(tpl, vars) {
    let out = t(tpl);
    if (!vars) return out;
    return String(out).replace(/\{(\w+)\}/g, (m, k) => {
      const v = vars[k];
      return (v === undefined || v === null) ? m : String(v);
    });
  }

  function translateTextNode(node) {
    const cur = node.nodeValue;
    if (lang === 'en') {
      if (!cur || !AR_RE.test(cur)) return;
      const lead = cur.match(/^\s*/)[0];
      const trail = cur.match(/\s*$/)[0];
      const core = norm(cur);
      const hit = EN[core];
      if (hit === undefined) return; // يبقى النص الأصلي كحل احتياطي
      textOrig.set(node, cur);
      const next = lead + hit + trail;
      textTranslated.set(node, next);
      if (cur !== next) node.nodeValue = next;
    } else {
      const orig = textOrig.get(node);
      const tr = textTranslated.get(node);
      if (orig !== undefined && tr !== undefined && cur === tr) node.nodeValue = orig;
      textOrig.delete(node);
      textTranslated.delete(node);
    }
  }

  function translateAttr(el, attr) {
    const cur = el.getAttribute(attr);
    if (cur == null) return;
    let map = attrStore.get(el);
    if (lang === 'en') {
      if (!cur || !AR_RE.test(cur)) return;
      const hit = EN[norm(cur)];
      if (hit === undefined) return;
      if (!map) { map = {}; attrStore.set(el, map); }
      map[attr] = { orig: cur, tr: hit };
      if (cur !== hit) el.setAttribute(attr, hit);
    } else if (map && map[attr]) {
      if (cur === map[attr].tr) el.setAttribute(attr, map[attr].orig);
      delete map[attr];
    }
  }

  /** ترجمة/استعادة كل النصوص والسمات داخل الشجرة المحددة. */
  function applyDom(root) {
    const start = root || document.documentElement;
    if (!start) return;
    const walker = document.createTreeWalker(
      start,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            if (SKIP_TAGS.has(node.tagName)) return NodeFilter.FILTER_REJECT;
            if (node.hasAttribute && node.hasAttribute('data-no-i18n')) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );
    let node = walker.nextNode();
    while (node) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        for (const a of ATTRS) translateAttr(node, a);
      } else if (node.nodeType === Node.TEXT_NODE) {
        translateTextNode(node);
      }
      node = walker.nextNode();
    }
  }

  function setLang(next) {
    lang = next === 'en' ? 'en' : 'ar';
    const root = document.documentElement;
    if (root) {
      root.lang = lang;
      root.dir = lang === 'en' ? 'ltr' : 'rtl';
    }
  }

  function getLang() { return lang; }
  function has(source) { return EN[norm(source)] !== undefined; }

  window.NX_I18N = { t, tf, norm, getLang, setLang, applyDom, has, dict: EN };
  window.T = t;
  window.TF = tf;
})();
