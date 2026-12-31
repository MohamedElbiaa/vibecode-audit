/**
 * SEO & Semantic Structure Rules Engine
 * Validates title, meta description, viewport, h1 uniqueness, and document lang.
 */

export function runSeoRules(source, lines) {
  const findings = [];
  const isFullHtml = /<html\b|<head\b|<body\b/i.test(source);
  if (!isFullHtml) return findings;

  const headLine = lines.findIndex((l) => /<head\b/i.test(l)) + 1 || 1;
  const htmlLine = lines.findIndex((l) => /<html\b/i.test(l)) + 1 || 1;

  // SEO-001: Missing or empty <title>
  const titleMatch = source.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  if (!titleMatch || !titleMatch[1].trim()) {
    findings.push({
      ruleId: 'SEO-001',
      category: 'seo',
      severity: 'high',
      line: headLine,
      snippet: lines[headLine - 1]?.trim().slice(0, 140) || '<head>',
      title: {
        en: 'Missing or Empty <title> Tag',
        ar: 'غياب وسم العنوان <title> أو تركه فارغاً'
      },
      description: {
        en: 'The document <title> is a primary ranking signal for search engines and labels browser tabs and bookmarks.',
        ar: 'وسم <title> عنصر أساسي لأرشفة محركات البحث وعرض اسم الصفحة في تبويبات المتصفح.'
      },
      fix: {
        en: 'Add a concise, descriptive <title> (50-60 characters) inside <head>.',
        ar: 'أضف وسم <title> واضح ومختصر داخل <head> يصف محتوى الصفحة.'
      },
      fixCode: `<title>VibeCode Audit — Web Security & RTL Inspector</title>`
    });
  }

  // SEO-002: Missing meta description
  if (!/<meta\b[^>]*name\s*=\s*['"]description['"][^>]*content\s*=\s*['"][^'"]+['"]/i.test(source) &&
      !/<meta\b[^>]*content\s*=\s*['"][^'"]+['"][^>]*name\s*=\s*['"]description['"]/i.test(source)) {
    findings.push({
      ruleId: 'SEO-002',
      category: 'seo',
      severity: 'medium',
      line: headLine,
      snippet: lines[headLine - 1]?.trim().slice(0, 140) || '<head>',
      title: {
        en: 'Missing <meta name="description">',
        ar: 'غياب وسم الوصف التعريفي <meta name="description">'
      },
      description: {
        en: 'Without a meta description, search engines generate arbitrary snippets that lower click-through clarity.',
        ar: 'بدون وسم الوصف التعريفي تقتطع محركات البحث نصوصاً عشوائية من الصفحة مما يضعف ظهورها.'
      },
      fix: {
        en: 'Include a 120-160 character meta description in <head>.',
        ar: 'أضف وسم meta description بطول 120 إلى 160 حرفاً داخل <head>.'
      },
      fixCode: `<meta name="description" content="Deterministic static analyzer for web security, RTL, accessibility, and SEO." />`
    });
  }

  // SEO-003: Missing responsive viewport meta
  if (!/<meta\b[^>]*name\s*=\s*['"]viewport['"]/i.test(source)) {
    findings.push({
      ruleId: 'SEO-003',
      category: 'seo',
      severity: 'high',
      line: headLine,
      snippet: lines[headLine - 1]?.trim().slice(0, 140) || '<head>',
      title: {
        en: 'Missing Mobile Viewport Meta Tag',
        ar: 'غياب وسم <meta name="viewport"> للتوافق مع الموبايل'
      },
      description: {
        en: 'Pages without a viewport meta tag render zoomed-out on mobile devices and fail mobile-first indexing.',
        ar: 'عدم وجود وسم viewport يؤدي لعرض الصفحة مصغّرة على الهواتف ويفشل في فهرسة الجوال.'
      },
      fix: {
        en: 'Add the standard responsive viewport tag inside <head>.',
        ar: 'أضف وسم viewport القياسي داخل <head>.'
      },
      fixCode: `<meta name="viewport" content="width=device-width, initial-scale=1.0" />`
    });
  }

  // SEO-004: Missing or duplicate <h1>
  const h1Matches = [...source.matchAll(/<h1\b[^>]*>/gi)];
  if (h1Matches.length === 0) {
    const bodyLine = lines.findIndex((l) => /<body\b/i.test(l)) + 1 || 1;
    findings.push({
      ruleId: 'SEO-004',
      category: 'seo',
      severity: 'medium',
      line: bodyLine,
      snippet: lines[bodyLine - 1]?.trim().slice(0, 140) || '<body>',
      title: {
        en: 'Missing Primary <h1> Heading',
        ar: 'غياب العنوان الرئيسي <h1> في الصفحة'
      },
      description: {
        en: 'Each page should expose one clear <h1> summarizing the core topic for crawlers and readers.',
        ar: 'يجب أن تحتوي الصفحة على عنوان <h1> واحد واضح يحدد الموضوع الرئيسي للصفحة.'
      },
      fix: {
        en: 'Add a single semantic <h1> inside <main>.',
        ar: 'أضف عنوان <h1> واحد داخل محتوى الصفحة الرئيسي.'
      },
      fixCode: `<h1>Primary Page Heading</h1>`
    });
  } else if (h1Matches.length > 1) {
    const secondH1Line = lines.findIndex((l, i) => i > 0 && /<h1\b/i.test(l)) + 1 || 1;
    findings.push({
      ruleId: 'SEO-004',
      category: 'seo',
      severity: 'low',
      line: secondH1Line,
      snippet: lines[secondH1Line - 1]?.trim().slice(0, 140) || '<h1>',
      title: {
        en: `Multiple <h1> Elements Detected (${h1Matches.length})`,
        ar: `وجود أكثر من عنوان رئيسي <h1> (${h1Matches.length})`
      },
      description: {
        en: 'Multiple <h1> tags dilute top-level document hierarchy; use one <h1> and subordinate <h2>-<h6> headings.',
        ar: 'تكرار <h1> يضعف وضوح التسلسل الهرمي؛ اكتفِ بـ <h1> واحد واستخدم <h2> للأقسام الفرعية.'
      },
      fix: {
        en: 'Convert secondary <h1> tags to <h2>.',
        ar: 'حوّل عناوين <h1> الثانوية إلى <h2>.'
      },
      fixCode: `<h2>Secondary Section Title</h2>`
    });
  }

  // SEO-005: Missing lang attribute on <html>
  const htmlTagMatch = source.match(/<html\b[^>]*>/i);
  if (htmlTagMatch && !/\blang\s*=\s*['"][a-zA-Z-]+['"]/i.test(htmlTagMatch[0])) {
    findings.push({
      ruleId: 'SEO-005',
      category: 'seo',
      severity: 'low',
      line: htmlLine,
      snippet: htmlTagMatch[0].slice(0, 140),
      title: {
        en: 'Missing lang Attribute on <html>',
        ar: 'غياب سمة اللغة lang على وسم <html>'
      },
      description: {
        en: 'Declaring the primary document language helps search indexing, translation tools, and spellcheckers.',
        ar: 'تحديد لغة المستند عبر lang يساعد محركات البحث وأدوات الترجمة وقارئات الشاشة.'
      },
      fix: {
        en: 'Add lang="en" or lang="ar" to the root <html> tag.',
        ar: 'أضف lang="ar" أو lang="en" داخل وسم <html>.'
      },
      fixCode: `<html lang="en" dir="ltr">`
    });
  }

  return findings;
}
