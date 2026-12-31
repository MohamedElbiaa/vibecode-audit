# VibeCode Audit — Static Security, RTL, A11y & SEO Inspector

**Live Demo:** https://mohamedelbiaa.github.io/vibecode-audit/  
**Repository:** https://github.com/MohamedElbiaa/vibecode-audit  
**Visibility:** Public (100% Client-Side Deterministic Engine — Zero Secrets)

---

## Overview

VibeCode Audit is a zero-dependency, browser-native static analysis workbench built to audit HTML, CSS, and JavaScript projects before production deployment—especially AI-assisted ("vibe-coded") frontends that frequently ship with leaked API keys, DOM XSS sinks, broken Arabic RTL layouts, and missing WCAG/SEO semantics.

### Core Capabilities
- **Security Analyzer (`securityRules.js`):** Detects exposed API keys (OpenAI, Google, AWS, GitHub, Stripe, JWTs), `eval`/`new Function` sinks, `innerHTML`/`document.write` XSS vectors, inline event handlers, insecure HTTP assets, and missing `rel="noopener"`.
- **RTL & Arabic Localization Engine (`rtlRules.js`):** Flags Arabic documents lacking `dir="rtl"` or `lang="ar"`, physical CSS directional properties (`margin-left`, `text-align: left`, `float: right`) with exact CSS Logical Property replacements.
- **Accessibility Engine (`a11yRules.js`):** Checks `<img>` alt text, form label bindings, unlabeled icon buttons, missing `<main>` landmark, skipped heading levels, and positive `tabindex`.
- **SEO & Semantics (`seoRules.js`):** Validates `<title>`, `<meta name="description">`, responsive `viewport`, single `<h1>`, and `<html lang>`.
- **Self-XSS Immunity:** All inspected code snippets are rendered strictly via `textContent` and native DOM nodes—malicious payloads pasted into the editor never execute.
- **Bilingual UI (AR RTL / EN LTR):** Instant language & direction switching across UI, rule diagnostics, and print/PDF reports.

---

## Architecture

```mermaid
flowchart LR
    A["Code Input (Paste / File Upload / Sample)"] --> B["Input Guard (500KB Limit + Normalization)"]
    B --> C1["securityRules.js (35%)"]
    B --> C2["a11yRules.js (25%)"]
    B --> C3["rtlRules.js (20%)"]
    B --> C4["seoRules.js (20%)"]
    C1 & C2 & C3 & C4 --> D["scorer.js (Weighted Penalties + Critical Cap)"]
    D --> E["reportView.js (Self-XSS Safe DOM)"]
    D --> F["Exporters (JSON / Print PDF)"]
```

### Scoring Model
$$
\text{Score} = \text{round}\left(0.35\,S_{\text{sec}} + 0.25\,S_{\text{a11y}} + 0.20\,S_{\text{rtl}} + 0.20\,S_{\text{seo}}\right)
$$
- Severity deductions per category: `Critical (-32)`, `High (-18)`, `Medium (-10)`, `Low (-4)`.
- **Critical Hard Cap:** Any `Critical` finding (e.g., leaked API key or `eval()`) caps the maximum possible overall score at `64/100`.

---

## Project Structure

```text
vibecode-audit/
├── index.html
├── styles/
│   ├── tokens.css        # Security IDE dark-slate design tokens
│   ├── base.css          # Reset & logical primitives
│   └── app.css           # Split-pane workbench + @media print rules
├── src/
│   ├── main.js           # App state, sample loader, JSON/PDF export
│   ├── engine/
│   │   ├── index.js
│   │   ├── securityRules.js
│   │   ├── rtlRules.js
│   │   ├── a11yRules.js
│   │   ├── seoRules.js
│   │   └── scorer.js
│   └── ui/
│       ├── i18n.js       # Full AR (RTL) / EN (LTR) dictionary
│       ├── editor.js     # Line gutter, drag & drop, jump-to-line
│       └── reportView.js # Safe DOM renderer & severity filters
├── samples/
│   ├── vulnerable-ar-site.html
│   └── clean-en-app.html
└── README.md
```

---

## Running Locally & Deployment

Zero build step required. Run locally with any static server:

```bash
npx serve .
# or
python3 -m http.server 8080
```

Deploy to **GitHub Pages** in 2 clicks:
1. Push repository to `https://github.com/MohamedElbiaa/vibecode-audit`.
2. Go to **Settings -> Pages -> Source: Deploy from a branch (`main` / `/root`) -> Save**.

---

## Author

**Eng. Mohamed Samir El-Bayaa**  
Founder & CEO, Digital Academy | Applied AI & AI Project Engineering  
Email: `mohamedelbiaa.ai@gmail.com` | LinkedIn: `Eng- Mohamed Elbiaa`
