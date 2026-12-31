/**
 * Security Rules Engine
 * Detects leaked secrets, DOM XSS sinks, unsafe code execution, and insecure links.
 */

const SECRET_PATTERNS = [
  { name: 'OpenAI API Key', regex: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/g },
  { name: 'Google API Key', regex: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { name: 'AWS Access Key ID', regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: 'GitHub Token', regex: /\b(?:ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{22,})\b/g },
  { name: 'Stripe Live Key', regex: /\b(?:sk_live|pk_live)_[0-9A-Za-z]{20,}\b/g },
  { name: 'JWT / Bearer Token', regex: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g },
  {
    name: 'Hardcoded Secret Assignment',
    regex: /\b(?:api[_-]?key|secret[_-]?key|access[_-]?token|private[_-]?key)\s*[:=]\s*['"`][A-Za-z0-9_\-\/.]{12,}['"`]/gi
  }
];

function redactSecret(lineText) {
  return lineText
    .trim()
    .replace(/(['"`])([A-Za-z0-9_\-\/.]{6})[A-Za-z0-9_\-\/.]+([A-Za-z0-9_\-\/.]{4})\1/g, '$1$2••••••••$3$1')
    .slice(0, 140);
}

export function runSecurityRules(source, lines) {
  const findings = [];

  lines.forEach((lineText, idx) => {
    const lineNum = idx + 1;
    const trimmed = lineText.trim();
    if (!trimmed) return;

    // SEC-001: Exposed API Keys / Secrets
    for (const pattern of SECRET_PATTERNS) {
      pattern.regex.lastIndex = 0;
      if (pattern.regex.test(lineText)) {
        findings.push({
          ruleId: 'SEC-001',
          category: 'security',
          severity: 'critical',
          line: lineNum,
          snippet: redactSecret(lineText),
          title: {
            en: `Exposed Secret Detected (${pattern.name})`,
            ar: `تم كشف مفتاح سري مسرّب (${pattern.name})`
          },
          description: {
            en: 'Client-side source code is publicly readable. Hardcoded credentials can be harvested immediately and abused.',
            ar: 'كود الواجهة الأمامية مكشوف للجميع في المتصفح؛ وضع مفاتيح API أو كلمات سر داخل الكود يعرّض حسابك للاستغلال الفوري.'
          },
          fix: {
            en: 'Revoke this key immediately and route requests through a backend proxy reading from server environment variables.',
            ar: 'ألغِ هذا المفتاح فوراً، وانقل الاتصال إلى خادم وسيط (Backend Proxy) يقرأ المفتاح من متغيرات البيئة (Environment Variables).'
          },
          fixCode: `// Move to server-side endpoint:\nconst response = await fetch('/api/proxy', { method: 'POST', body: JSON.stringify(payload) });`
        });
        break;
      }
    }

    // SEC-002: Dangerous Code Execution (eval / new Function)
    if (/\b(?:eval\s*\(|new\s+Function\s*\(|setTimeout\s*\(\s*['"`]|setInterval\s*\(\s*['"`])/.test(lineText)) {
      findings.push({
        ruleId: 'SEC-002',
        category: 'security',
        severity: 'critical',
        line: lineNum,
        snippet: trimmed.slice(0, 140),
        title: {
          en: 'Arbitrary Code Execution Sink (eval / Function)',
          ar: 'استخدام دالة تنفيذ كود ديناميكي خطرة (eval / Function)'
        },
        description: {
          en: 'Dynamic evaluation executes arbitrary strings as JavaScript, creating severe XSS and CSP bypass vulnerabilities.',
          ar: 'تنفيذ النصوص ككود JavaScript عبر eval أو new Function يفتح ثغرة حقن كود خطيرة ويكسر سياسة أمان المحتوى (CSP).'
        },
        fix: {
          en: 'Replace dynamic evaluation with JSON.parse() for data or explicit lookup tables / callback functions.',
          ar: 'استبدلها بـ JSON.parse() لتحليل البيانات، أو دوال صريحة وجداول مطابقة (Lookup Maps).'
        },
        fixCode: `const parsedData = JSON.parse(rawInput);`
      });
    }

    // SEC-003: DOM XSS Sinks
    if (/\.(?:innerHTML|outerHTML)\s*[+]?=|\bdocument\.write\s*\(|\binsertAdjacentHTML\s*\(/.test(lineText)) {
      findings.push({
        ruleId: 'SEC-003',
        category: 'security',
        severity: 'high',
        line: lineNum,
        snippet: trimmed.slice(0, 140),
        title: {
          en: 'Unsafe DOM Injection Sink (XSS Risk)',
          ar: 'منفذ حقن DOM غير آمن (خطر ثغرة XSS)'
        },
        description: {
          en: 'Writing raw strings into innerHTML, outerHTML, or document.write allows injected HTML/scripts to execute in user sessions.',
          ar: 'تمرير نصوص غير معقمة إلى innerHTML أو document.write يسمح بتنفيذ أكواد خبيثة داخل متصفح المستخدم (Cross-Site Scripting).'
        },
        fix: {
          en: 'Use textContent for plain text or construct DOM elements safely with document.createElement().',
          ar: 'استخدم textContent للنصوص، أو أنشئ العناصر برمجياً عبر document.createElement() بدلاً من حقن HTML خام.'
        },
        fixCode: `const node = document.createElement('p');\nnode.textContent = userInput;\ncontainer.appendChild(node);`
      });
    }

    // SEC-004: Inline Event Handlers & javascript: URIs
    if (/\bon(?:click|error|load|mouseover|submit|focus|input|change)\s*=\s*['"`]/i.test(lineText) || /href\s*=\s*['"`]\s*javascript:/i.test(lineText)) {
      findings.push({
        ruleId: 'SEC-004',
        category: 'security',
        severity: 'medium',
        line: lineNum,
        snippet: trimmed.slice(0, 140),
        title: {
          en: 'Inline Event Handler or javascript: URI',
          ar: 'معالج أحداث مضمّن في HTML أو رابط javascript:'
        },
        description: {
          en: 'Inline handlers violate strict Content-Security-Policy (CSP) and mix markup with executable logic.',
          ar: 'المعالجات المضمّنة مثل onclick="..." وروابط javascript: تمنع تفعيل سياسة CSP صارمة وتزيد سطح الهجوم.'
        },
        fix: {
          en: 'Attach listeners in an external JS module using addEventListener().',
          ar: 'اربط الأحداث من داخل ملف JavaScript منفصل باستخدام addEventListener().'
        },
        fixCode: `document.getElementById('actionBtn').addEventListener('click', handleAction);`
      });
    }

    // SEC-005: target="_blank" without rel="noopener"
    if (/target\s*=\s*['"]_blank['"]/i.test(lineText) && !/rel\s*=\s*['"][^'"]*noopener/i.test(lineText)) {
      findings.push({
        ruleId: 'SEC-005',
        category: 'security',
        severity: 'low',
        line: lineNum,
        snippet: trimmed.slice(0, 140),
        title: {
          en: 'External Tab Missing rel="noopener noreferrer"',
          ar: 'رابط يفتح في تبويب جديد دون حماية rel="noopener"'
        },
        description: {
          en: 'Opening external links with target="_blank" without noopener can expose window.opener on legacy browsers.',
          ar: 'فتح الروابط الخارجية بـ target="_blank" دون noopener noreferrer يسمح للصفحة الخارجية بالوصول إلى مرجع النافذة الأصلية.'
        },
        fix: {
          en: 'Add rel="noopener noreferrer" to every target="_blank" anchor tag.',
          ar: 'أضف السمة rel="noopener noreferrer" إلى كل رابط خارجي يستخدم target="_blank".'
        },
        fixCode: `<a href="https://example.com" target="_blank" rel="noopener noreferrer">Open</a>`
      });
    }

    // SEC-006: Insecure HTTP external asset
    if (/(?:src|href)\s*=\s*['"]http:\/\/(?!localhost|127\.0\.0\.1)/i.test(lineText)) {
      findings.push({
        ruleId: 'SEC-006',
        category: 'security',
        severity: 'medium',
        line: lineNum,
        snippet: trimmed.slice(0, 140),
        title: {
          en: 'Insecure HTTP External Resource (Mixed Content)',
          ar: 'تحميل مورد خارجي عبر بروتوكول HTTP غير المشفّر'
        },
        description: {
          en: 'Loading scripts, styles, or media over plain HTTP exposes assets to Man-in-the-Middle tampering and browser blocking.',
          ar: 'تحميل الملفات عبر http:// يعرّض الصفحة للتلاعب أثناء النقل ويؤدي لحظرها كـ Mixed Content على مواقع HTTPS.'
        },
        fix: {
          en: 'Upgrade all external resource URLs to HTTPS.',
          ar: 'استبدل http:// بـ https:// لجميع الموارد والروابط الخارجية.'
        },
        fixCode: `<script src="https://cdn.example.com/lib.min.js" defer></script>`
      });
    }
  });

  return findings;
}
