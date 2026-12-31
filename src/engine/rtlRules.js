/**
 * RTL / Arabic Localization Rules Engine
 * Detects missing RTL document direction, missing lang="ar", and physical CSS directional properties.
 */

const ARABIC_CHAR_REGEX = /[\u0600-\u06FF]/;
const PHYSICAL_CSS_REGEX = /\b(?:margin-left|margin-right|padding-left|padding-right|border-left|border-right|text-align\s*:\s*(?:left|right)|float\s*:\s*(?:left|right))\b/i;

const LOGICAL_SUGGESTIONS = {
  'margin-left': 'margin-inline-start',
  'margin-right': 'margin-inline-end',
  'padding-left': 'padding-inline-start',
  'padding-right': 'padding-inline-end',
  'border-left': 'border-inline-start',
  'border-right': 'border-inline-end',
  'text-align: left': 'text-align: start',
  'text-align: right': 'text-align: end',
  'float: left': 'float: inline-start (or Flexbox/Grid)',
  'float: right': 'float: inline-end (or Flexbox/Grid)'
};

function suggestLogicalProp(snippet) {
  const lower = snippet.toLowerCase();
  for (const [phys, logical] of Object.entries(LOGICAL_SUGGESTIONS)) {
    if (lower.includes(phys.replace(': ', ':'))) {
      return `${phys}  ->  ${logical}`;
    }
    if (lower.includes(phys)) {
      return `${phys}  ->  ${logical}`;
    }
  }
  return 'Use CSS Logical Properties (margin-inline-start, padding-inline-end, text-align: start).';
}

export function runRtlRules(source, lines) {
  const findings = [];
  const hasArabic = ARABIC_CHAR_REGEX.test(source);
  const htmlTagMatch = source.match(/<html\b[^>]*>/i);

  // RTL-001: Arabic content present but <html> missing dir="rtl"
  if (hasArabic && htmlTagMatch) {
    const htmlTag = htmlTagMatch[0];
    const htmlLine = lines.findIndex((l) => /<html\b/i.test(l)) + 1 || 1;

    if (!/\bdir\s*=\s*['"](?:rtl|auto)['"]/i.test(htmlTag)) {
      findings.push({
        ruleId: 'RTL-001',
        category: 'rtl',
        severity: 'high',
        line: htmlLine,
        snippet: htmlTag.slice(0, 140),
        title: {
          en: 'Arabic Content Missing dir="rtl" on <html>',
          ar: 'محتوى عربي بدون سمة الاتجاه dir="rtl" على وسم <html>'
        },
        description: {
          en: 'Arabic text was detected, but the root <html> element does not declare dir="rtl" (or dir="auto"), causing inverted layout and punctuation.',
          ar: 'تم رصد نصوص عربية داخل المستند دون تحديد dir="rtl" في وسم <html>، مما يؤدي لانعكاس المحاذاة وعلامات الترقيم.'
        },
        fix: {
          en: 'Set dir="rtl" and lang="ar" on the root <html> element (and toggle dynamically for bilingual apps).',
          ar: 'أضف dir="rtl" و lang="ar" في وسم <html> الرئيسي مع تبديلهما ديناميكياً في التطبيقات ثنائية اللغة.'
        },
        fixCode: `<html lang="ar" dir="rtl">`
      });
    }

    // RTL-002: Arabic content present without lang="ar"
    if (!/\blang\s*=\s*['"]ar(?:-|_)?/i.test(htmlTag)) {
      findings.push({
        ruleId: 'RTL-002',
        category: 'rtl',
        severity: 'medium',
        line: htmlLine,
        snippet: htmlTag.slice(0, 140),
        title: {
          en: 'Arabic Content Missing lang="ar" Attribute',
          ar: 'غياب سمة اللغة lang="ar" في مستند يحتوي على العربية'
        },
        description: {
          en: 'Screen readers and search engines rely on lang="ar" to pronounce Arabic text correctly and apply proper typography.',
          ar: 'قارئات الشاشة ومحركات البحث تعتمد على lang="ar" لنطق النصوص العربية بشكل صحيح وتفعيل خصائص الخطوط العربية.'
        },
        fix: {
          en: 'Declare lang="ar" on <html> or on the specific Arabic container.',
          ar: 'أضف السمة lang="ar" إلى وسم <html> أو الحاوية التي تحتوي النص العربي.'
        },
        fixCode: `<html lang="ar" dir="rtl">`
      });
    }
  }

  // RTL-003: Physical CSS directional properties (report up to 6 distinct lines to avoid flooding)
  let physicalCount = 0;
  lines.forEach((lineText, idx) => {
    const lineNum = idx + 1;
    const trimmed = lineText.trim();
    if (!trimmed) return;

    if (PHYSICAL_CSS_REGEX.test(lineText) && physicalCount < 6) {
      physicalCount += 1;
      findings.push({
        ruleId: 'RTL-003',
        category: 'rtl',
        severity: 'medium',
        line: lineNum,
        snippet: trimmed.slice(0, 140),
        title: {
          en: 'Physical CSS Direction Property Breaks RTL Mirroring',
          ar: 'استخدام خاصية CSS فيزيائية تكسر انعكاس واجهة RTL'
        },
        description: {
          en: 'Physical properties (left/right) do not automatically flip when switching between Arabic (RTL) and English (LTR).',
          ar: 'الخصائص الفيزيائية مثل margin-left أو text-align: left لا تنعكس تلقائياً عند التبديل بين العربية والإنجليزية.'
        },
        fix: {
          en: 'Migrate to CSS Logical Properties so layouts mirror seamlessly in both RTL and LTR.',
          ar: 'استبدلها بخصائص CSS المنطقية (Logical Properties) ليعمل الانعكاس تلقائياً بدون قواعد إضافية.'
        },
        fixCode: suggestLogicalProp(trimmed)
      });
    }

    // RTL-004: Hardcoded direction: ltr inside Arabic document
    if (hasArabic && /\bdirection\s*:\s*ltr\b/i.test(lineText) && !/code|pre|mono|editor|tel|url/i.test(lineText)) {
      findings.push({
        ruleId: 'RTL-004',
        category: 'rtl',
        severity: 'low',
        line: lineNum,
        snippet: trimmed.slice(0, 140),
        title: {
          en: 'Hardcoded direction: ltr in Arabic Document',
          ar: 'تثبيت direction: ltr داخل مستند عربي'
        },
        description: {
          en: 'Forcing direction: ltr on general UI containers breaks Arabic reading flow unless strictly scoped to code/URLs.',
          ar: 'إجبار direction: ltr على عناصر الواجهة العامة يفسد اتجاه القراءة العربية إلا إذا كان محصوراً في الأكواد أو الروابط.'
        },
        fix: {
          en: 'Remove hardcoded direction: ltr or scope it strictly to technical LTR elements (code, phone numbers).',
          ar: 'أزل direction: ltr الثابت أو اقصره فقط على عناصر الأكواد وأرقام الهواتف.'
        },
        fixCode: `.code-block { direction: ltr; text-align: left; }`
      });
    }
  });

  return findings;
}
