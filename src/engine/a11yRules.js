/**
 * Accessibility (A11y) Rules Engine
 * Checks alt attributes, form labels, accessible button names, landmarks, heading hierarchy, and tabindex.
 */

export function runA11yRules(source, lines) {
  const findings = [];
  const isFullHtml = /<html\b|<body\b/i.test(source);

  // Collect all <label for="..."> IDs
  const labelForIds = new Set();
  const labelMatches = source.matchAll(/<label\b[^>]*\bfor\s*=\s*['"]([^'"]+)['"][^>]*>/gi);
  for (const m of labelMatches) {
    labelForIds.add(m[1]);
  }

  let lastHeadingLevel = 0;

  lines.forEach((lineText, idx) => {
    const lineNum = idx + 1;
    const trimmed = lineText.trim();
    if (!trimmed) return;

    // A11Y-001: <img> missing alt attribute
    const imgMatches = lineText.matchAll(/<img\b[^>]*>/gi);
    for (const m of imgMatches) {
      if (!/\balt\s*=/i.test(m[0])) {
        findings.push({
          ruleId: 'A11Y-001',
          category: 'a11y',
          severity: 'high',
          line: lineNum,
          snippet: m[0].slice(0, 140),
          title: {
            en: 'Image Element Missing alt Attribute',
            ar: 'عنصر صورة <img> بدون نص بديل (alt)'
          },
          description: {
            en: 'Images without alt text are invisible to screen readers and hurt accessibility compliance (WCAG 1.1.1).',
            ar: 'الصور الخالية من سمة alt لا يمكن لقارئات الشاشة وصفها للمكفوفين وتخالف معيار WCAG 1.1.1.'
          },
          fix: {
            en: 'Provide a concise descriptive alt attribute, or alt="" if the image is purely decorative.',
            ar: 'أضف وصفاً مختصراً داخل سمة alt، أو اتركها alt="" إذا كانت الصورة زخرفية فقط.'
          },
          fixCode: `<img src="diagram.png" alt="System architecture overview" />`
        });
      }
    }

    // A11Y-002: Form input missing accessible label
    const inputMatches = lineText.matchAll(/<input\b[^>]*>/gi);
    for (const m of inputMatches) {
      const tag = m[0];
      if (/type\s*=\s*['"](?:hidden|submit|button|reset)['"]/i.test(tag)) continue;
      const hasAria = /\b(?:aria-label|aria-labelledby|title)\s*=/i.test(tag);
      const idMatch = tag.match(/\bid\s*=\s*['"]([^'"]+)['"]/i);
      const hasLabel = idMatch && labelForIds.has(idMatch[1]);
      if (!hasAria && !hasLabel) {
        findings.push({
          ruleId: 'A11Y-002',
          category: 'a11y',
          severity: 'high',
          line: lineNum,
          snippet: tag.slice(0, 140),
          title: {
            en: 'Form Input Missing Associated Label',
            ar: 'حقل إدخال بدون تسمية مرتبطة (<label> أو aria-label)'
          },
          description: {
            en: 'Placeholders disappear on typing and are not a substitute for an accessible label bound via for/id or aria-label.',
            ar: 'النص المؤقت (placeholder) لا يغني عن <label> أو aria-label اللازم لوصول قارئات الشاشة ولوحة المفاتيح.'
          },
          fix: {
            en: 'Pair the input with a <label for="id"> element or add an explicit aria-label.',
            ar: 'اربط الحقل بوسم <label for="..."> مطابق للـ id أو أضف سمة aria-label واضحة.'
          },
          fixCode: `<label for="email">Email Address</label>\n<input id="email" type="email" autocomplete="email" />`
        });
      }
    }

    // A11Y-003: Icon-only or empty button without aria-label
    const emptyBtnMatches = lineText.matchAll(/<button\b([^>]*)>(\s*|(?:<svg[\s\S]*?<\/svg>|<i\b[^>]*><\/i>)\s*)<\/button>/gi);
    for (const m of emptyBtnMatches) {
      const attrs = m[1];
      if (!/\b(?:aria-label|aria-labelledby|title)\s*=/i.test(attrs)) {
        findings.push({
          ruleId: 'A11Y-003',
          category: 'a11y',
          severity: 'medium',
          line: lineNum,
          snippet: m[0].slice(0, 140),
          title: {
            en: 'Icon-Only Button Missing Accessible Name',
            ar: 'زر يحتوي على أيقونة فقط بدون اسم دلالي (aria-label)'
          },
          description: {
            en: 'Buttons with no visible text and no aria-label are announced as unlabeled "button" by assistive technologies.',
            ar: 'الأزرار التي لا تحتوي نصاً مرئياً ولا aria-label تُقرأ كزر مجهول في التقنيات المساعدة.'
          },
          fix: {
            en: 'Add aria-label describing the button action.',
            ar: 'أضف سمة aria-label تصف وظيفة الزر بدقة.'
          },
          fixCode: `<button type="button" aria-label="Close modal">...</button>`
        });
      }
    }

    // A11Y-005: Skipped Heading Hierarchy
    const headingMatch = lineText.match(/<h([1-6])\b/i);
    if (headingMatch) {
      const level = Number(headingMatch[1]);
      if (lastHeadingLevel > 0 && level > lastHeadingLevel + 1) {
        findings.push({
          ruleId: 'A11Y-005',
          category: 'a11y',
          severity: 'low',
          line: lineNum,
          snippet: trimmed.slice(0, 140),
          title: {
            en: `Skipped Heading Level (h${lastHeadingLevel} -> h${level})`,
            ar: `تخطي في تسلسل العناوين (من h${lastHeadingLevel} إلى h${level})`
          },
          description: {
            en: 'Jumping heading levels disrupts document outline navigation for assistive technology users.',
            ar: 'القفز في مستويات العناوين يربك هيكل الصفحة لمستخدمي قارئات الشاشة.'
          },
          fix: {
            en: `Use <h${lastHeadingLevel + 1}> sequentially and style font size via CSS classes.`,
            ar: `استخدم <h${lastHeadingLevel + 1}> بالتسلسل الصحيح وتحكّم بحجم الخط عبر CSS فقط.`
          },
          fixCode: `<h${lastHeadingLevel + 1} class="section-subtitle">Section Title</h${lastHeadingLevel + 1}>`
        });
      }
      lastHeadingLevel = level;
    }

    // A11Y-006: Positive tabindex
    if (/\btabindex\s*=\s*['"][1-9]\d*['"]/i.test(lineText)) {
      findings.push({
        ruleId: 'A11Y-006',
        category: 'a11y',
        severity: 'medium',
        line: lineNum,
        snippet: trimmed.slice(0, 140),
        title: {
          en: 'Positive tabindex Disrupts Keyboard Focus Order',
          ar: 'قيمة tabindex موجبة تفسد ترتيب التنقل بلوحة المفاتيح'
        },
        description: {
          en: 'tabindex values greater than 0 override natural DOM tab order and create unpredictable keyboard navigation.',
          ar: 'قيم tabindex الأكبر من 0 تتجاوز الترتيب الطبيعي للعناصر وتجعل التنقل بـ Tab غير متوقع.'
        },
        fix: {
          en: 'Use tabindex="0" or rely on natural DOM order with semantic interactive elements.',
          ar: 'استخدم tabindex="0" أو اعتمد على الترتيب الطبيعي للعناصر التفاعلية الدلالية.'
        },
        fixCode: `<button type="button">Submit</button>`
      });
    }
  });

  // A11Y-004: Missing <main> landmark
  if (isFullHtml && !/<main\b/i.test(source)) {
    const bodyLine = lines.findIndex((l) => /<body\b/i.test(l)) + 1 || 1;
    findings.push({
      ruleId: 'A11Y-004',
      category: 'a11y',
      severity: 'medium',
      line: bodyLine,
      snippet: lines[bodyLine - 1]?.trim().slice(0, 140) || '<body>',
      title: {
        en: 'Missing <main> Landmark Element',
        ar: 'غياب عنصر المعلم الرئيسي <main> في الصفحة'
      },
      description: {
        en: 'Wrapping primary page content in <main> lets keyboard and screen-reader users skip repeated navigation.',
        ar: 'إحاطة المحتوى الأساسي بوسم <main> يتيح لمستخدمي لوحة المفاتيح وقارئات الشاشة الوصول المباشر للمحتوى.'
      },
      fix: {
        en: 'Wrap the primary content region in a single <main> tag.',
        ar: 'ضع المحتوى الرئيسي للصفحة داخل وسم <main> واحد.'
      },
      fixCode: `<main id="content">\n  <!-- Primary page content -->\n</main>`
    });
  }

  return findings;
}
