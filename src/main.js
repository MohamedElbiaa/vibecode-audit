/**
 * VibeCode Audit — Application Controller
 */

import { runAudit } from './engine/index.js';
import { initLanguage, toggleLanguage, t } from './ui/i18n.js';
import { createEditorController } from './ui/editor.js';
import { renderEmptyState, renderLoadingState, renderReport } from './ui/reportView.js';

const FALLBACK_SAMPLES = {
  'vulnerable-ar': {
    fileName: 'vulnerable-ar-site.html',
    path: './samples/vulnerable-ar-site.html',
    content: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial; direction: ltr; }
    .hero { margin-left: 40px; text-align: left; float: right; }
  </style>
</head>
<body>
  <div class="hero">
    <h1>مرحباً بكم في منصة التدريب</h1>
    <h3>دورات الذكاء الاصطناعي</h3>
    <img src="banner.jpg">
    <input type="email" placeholder="البريد الإلكتروني">
    <button onclick="submitLead()"></button>
    <a href="https://partner.example.com" target="_blank">شريكنا التقني</a>
  </div>
  <script src="http://cdn.insecure-example.com/analytics.js"></script>
  <script>
    const GOOGLE_KEY = "AIzaSyD9xK2mP7qR4tV8wY1zA3bC5dE6fG7hI8j";
    function renderComment(text) {
      document.getElementById('box').innerHTML = text;
      eval("console.log('loaded')");
    }
  </script>
</body>
</html>`
  },
  'clean-en': {
    fileName: 'clean-en-app.html',
    path: './samples/clean-en-app.html',
    content: `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="description" content="Accessible, secure web component engineered with CSS logical properties." />
  <title>Digital Academy — Engineering Portal</title>
  <style>
    .container { padding-inline: 24px; margin-inline: auto; text-align: start; }
  </style>
</head>
<body>
  <main class="container">
    <h1>Applied AI Engineering Portal</h1>
    <h2>Course Registration</h2>
    <img src="lab-overview.png" alt="Students collaborating in the AI engineering lab" />
    <form>
      <label for="student-email">University Email</label>
      <input id="student-email" type="email" autocomplete="email" />
      <button type="submit" aria-label="Submit registration">Register</button>
    </form>
    <a href="https://github.com/MohamedElbiaa" target="_blank" rel="noopener noreferrer">View GitHub</a>
  </main>
  <script type="module">
    const status = document.createElement('p');
    status.textContent = 'System ready.';
    document.querySelector('main').appendChild(status);
  </script>
</body>
</html>`
  }
};

let lastReport = null;
let activeFilter = 'all';
let currentFileName = 'untitled-snippet.html';

const reportContainer = document.getElementById('reportContainer');
const errorBanner = document.getElementById('errorBanner');
const errorText = document.getElementById('errorText');
const exportJsonBtn = document.getElementById('exportJsonBtn');
const printPdfBtn = document.getElementById('printPdfBtn');
const auditTimeEl = document.getElementById('auditTime');
const activeFileNameEl = document.getElementById('activeFileName');

function showError(code) {
  errorText.textContent = t(`err_${code}`) || t('err_GENERIC');
  errorBanner.hidden = false;
}

function hideError() {
  errorBanner.hidden = true;
}

const editor = createEditorController({
  textarea: document.getElementById('codeInput'),
  gutter: document.getElementById('lineGutter'),
  container: document.getElementById('editorContainer'),
  fileInput: document.getElementById('fileUploadInput'),
  lineCountEl: document.getElementById('lineCount'),
  sizeCountEl: document.getElementById('sizeCount'),
  onError: showError,
  onFileLoaded: (name) => {
    currentFileName = name;
    activeFileNameEl.textContent = name;
    hideError();
    executeAudit();
  }
});

function refreshReportView() {
  if (!lastReport) {
    renderEmptyState(reportContainer);
    return;
  }
  renderReport(reportContainer, lastReport, activeFilter, {
    onFilterChange: (nextFilter) => {
      activeFilter = nextFilter;
      refreshReportView();
    },
    onJumpToLine: (line) => editor.jumpToLine(line)
  });
}

function executeAudit() {
  hideError();
  renderLoadingState(reportContainer);

  // Use micro-delay so the loading indicator paints cleanly before synchronous scan
  requestAnimationFrame(() => {
    try {
      const code = editor.getValue();
      const report = runAudit(code, { fileName: currentFileName });
      lastReport = report;
      activeFilter = 'all';
      auditTimeEl.textContent = `${report.metrics.durationMs} ms`;
      exportJsonBtn.disabled = false;
      printPdfBtn.disabled = false;
      refreshReportView();
    } catch (err) {
      lastReport = null;
      exportJsonBtn.disabled = true;
      printPdfBtn.disabled = true;
      auditTimeEl.textContent = '--';
      renderEmptyState(reportContainer);
      showError(err?.message || 'GENERIC');
    }
  });
}

async function loadSample(sampleKey) {
  const sample = FALLBACK_SAMPLES[sampleKey];
  if (!sample) return;

  currentFileName = sample.fileName;
  activeFileNameEl.textContent = sample.fileName;

  try {
    const res = await fetch(sample.path);
    if (res.ok) {
      const text = await res.text();
      editor.setValue(text);
    } else {
      editor.setValue(sample.content);
    }
  } catch {
    editor.setValue(sample.content);
  }

  executeAudit();
}

function exportReportJson() {
  if (!lastReport) return;
  const blob = new Blob([JSON.stringify(lastReport, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `vibecode-audit-${currentFileName.replace(/[^a-zA-Z0-9_-]/g, '_')}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

// Wire controls
document.getElementById('runAuditBtn').addEventListener('click', executeAudit);
document.getElementById('exportJsonBtn').addEventListener('click', exportReportJson);
document.getElementById('printPdfBtn').addEventListener('click', () => window.print());
document.getElementById('dismissErrorBtn').addEventListener('click', hideError);

document.getElementById('clearBtn').addEventListener('click', () => {
  editor.clear();
  lastReport = null;
  currentFileName = 'untitled-snippet.html';
  activeFileNameEl.textContent = currentFileName;
  auditTimeEl.textContent = '--';
  exportJsonBtn.disabled = true;
  printPdfBtn.disabled = true;
  hideError();
  renderEmptyState(reportContainer);
});

document.getElementById('sampleSelect').addEventListener('change', (e) => {
  if (e.target.value) {
    loadSample(e.target.value);
    e.target.value = '';
  }
});

document.getElementById('langToggleBtn').addEventListener('click', () => {
  toggleLanguage();
  refreshReportView();
});

// Initialize on load with the vulnerable Arabic sample ready for immediate demo
initLanguage();
loadSample('vulnerable-ar');
