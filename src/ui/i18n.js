/**
 * Bilingual i18n Engine (AR RTL / EN LTR)
 */

const STORAGE_KEY = 'vibecode_audit_lang';

export const DICTIONARY = {
  en: {
    brandTitle: 'VibeCode Audit',
    brandSubtitle: 'Deterministic Static Analyzer — Security, RTL, A11y & SEO',
    runAudit: 'Run Audit',
    exportJson: 'Export JSON',
    printPdf: 'Print / PDF',
    langSwitch: 'العربية',
    sourcePaneTitle: 'Source Code Input',
    reportPaneTitle: 'Audit Report',
    uploadFile: 'Upload File',
    clearCode: 'Clear',
    loadSamplePlaceholder: 'Load Sample...',
    sampleVulnerableAr: 'Vulnerable Arabic Page (Low Score)',
    sampleCleanEn: 'Production-Ready Page (100/100)',
    editorPlaceholder: 'Paste HTML, CSS, or JavaScript here — or drag & drop a file (.html, .js, .css)...',
    linesLabel: 'Lines',
    sizeLabel: 'Size',
    timeLabel: 'Audit Time',
    emptyTitle: 'Ready for Static Inspection',
    emptyDesc: 'Paste code, upload a file, or load a sample to inspect secrets, XSS sinks, RTL alignment, accessibility, and SEO.',
    analyzing: 'Running deterministic rule analyzers...',
    passTitle: 'Zero Issues Detected',
    passDesc: 'This source passed all Security, RTL, Accessibility, and SEO rules.',
    gradePrefix: 'Grade',
    cat_security: 'Security',
    cat_a11y: 'Accessibility',
    cat_rtl: 'RTL / Arabic',
    cat_seo: 'SEO & Semantics',
    filterAll: 'All',
    sev_critical: 'Critical',
    sev_high: 'High',
    sev_medium: 'Medium',
    sev_low: 'Low',
    linePrefix: 'Line',
    recommendedFix: 'Recommended Fix',
    copyFix: 'Copy Fix',
    copied: 'Copied',
    err_EMPTY_INPUT: 'Please enter or upload source code before running an audit.',
    err_INPUT_TOO_LARGE: 'File exceeds the 500 KB client-side inspection limit.',
    err_FILE_TYPE: 'Unsupported file type. Please upload .html, .htm, .js, .css, or .txt files.',
    err_GENERIC: 'Unable to complete the audit. Verify the input and try again.',
    footerAuthor: 'Engineered by Eng. Mohamed Samir El-Bayaa — Digital Academy',
    footerRepo: 'GitHub Repository',
    footerPrivacy: '100% Client-Side • Zero Data Leaves Your Browser'
  },
  ar: {
    brandTitle: 'مدقّق كود فايب كود',
    brandSubtitle: 'محرك فحص حتمي للأمان، دعم العربية RTL، إمكانية الوصول، وSEO',
    runAudit: 'بدء الفحص',
    exportJson: 'تصدير JSON',
    printPdf: 'طباعة / PDF',
    langSwitch: 'EN',
    sourcePaneTitle: 'محرر الكود المصدري',
    reportPaneTitle: 'تقرير التدقيق الهندسي',
    uploadFile: 'رفع ملف',
    clearCode: 'مسح',
    loadSamplePlaceholder: 'تحميل عينة جاهزة...',
    sampleVulnerableAr: 'صفحة عربية بها ثغرات وأخطاء RTL',
    sampleCleanEn: 'صفحة إنتاجية سليمة (100/100)',
    editorPlaceholder: 'الصق كود HTML أو CSS أو JavaScript هنا — أو اسحب وأفلت ملفاً (.html, .js, .css)...',
    linesLabel: 'الأسطر',
    sizeLabel: 'الحجم',
    timeLabel: 'زمن الفحص',
    emptyTitle: 'المحرك جاهز للفحص الساكن',
    emptyDesc: 'الصق كوداً أو ارفع ملفاً أو اختر عينة جاهزة لكشف المفاتيح المسرّبة، ثغرات XSS، أخطاء RTL، إمكانية الوصول، وSEO.',
    analyzing: 'جارٍ تشغيل قواعد الفحص الحتمية...',
    passTitle: 'لم يتم رصد أي مشاكل',
    passDesc: 'اجتاز الكود جميع قواعد الأمان، التوافق العربي RTL، إمكانية الوصول، ومعايير الـ SEO بنجاح.',
    gradePrefix: 'التقدير',
    cat_security: 'الأمان السيبراني',
    cat_a11y: 'إمكانية الوصول',
    cat_rtl: 'توافق العربية RTL',
    cat_seo: 'SEO والبنية الدلالية',
    filterAll: 'الكل',
    sev_critical: 'حرج',
    sev_high: 'مرتفع',
    sev_medium: 'متوسط',
    sev_low: 'منخفض',
    linePrefix: 'سطر',
    recommendedFix: 'الإصلاح الهندسي المقترح',
    copyFix: 'نسخ الحل',
    copied: 'تم النسخ',
    err_EMPTY_INPUT: 'يرجى إدخال كود أو رفع ملف قبل تشغيل الفحص.',
    err_INPUT_TOO_LARGE: 'حجم الملف يتجاوز الحد الآمن للفحص داخل المتصفح (500 كيلوبايت).',
    err_FILE_TYPE: 'صيغة الملف غير مدعومة. يرجى رفع ملفات .html أو .js أو .css أو .txt.',
    err_GENERIC: 'تعذّر إتمام الفحص. تحقّق من المدخلات وحاول مجدداً.',
    footerAuthor: 'تطوير المهندس محمد سمير البياع — Digital Academy',
    footerRepo: 'مستودع GitHub',
    footerPrivacy: 'معالجة محلية 100% داخل المتصفح • لا يتم إرسال الكود لأي خادم'
  }
};

let currentLang = 'ar';

export function initLanguage() {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
  currentLang = saved === 'en' || saved === 'ar' ? saved : 'ar';
  applyLanguage(currentLang);
  return currentLang;
}

export function getLanguage() {
  return currentLang;
}

export function t(key) {
  return DICTIONARY[currentLang]?.[key] ?? DICTIONARY.en[key] ?? key;
}

export function toggleLanguage() {
  currentLang = currentLang === 'ar' ? 'en' : 'ar';
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, currentLang);
  }
  applyLanguage(currentLang);
  return currentLang;
}

export function applyLanguage(lang) {
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === 'ar' ? 'rtl' : 'ltr';

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) el.setAttribute('placeholder', t(key));
  });
}
