/**
 * Audit Report Renderer (Self-XSS Safe: uses strictly DOM APIs & textContent)
 */

import { getLanguage, t } from './i18n.js';

function getScoreColor(score) {
  if (score >= 85) return 'var(--status-pass)';
  if (score >= 65) return 'var(--sev-medium)';
  if (score >= 45) return 'var(--sev-high)';
  return 'var(--sev-critical)';
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function renderEmptyState(container) {
  container.replaceChildren();
  const box = el('div', 'empty-state');
  const title = el('h3', '', t('emptyTitle'));
  const desc = el('p', '', t('emptyDesc'));
  box.append(title, desc);
  container.appendChild(box);
}

export function renderLoadingState(container) {
  container.replaceChildren();
  const wrap = el('div', 'loading-indicator');
  wrap.append(el('span', 'spinner'), el('span', '', t('analyzing')));
  container.appendChild(wrap);
}

export function renderReport(container, report, activeFilter, { onFilterChange, onJumpToLine }) {
  const lang = getLanguage();
  container.replaceChildren();

  // 1. Score Overview Card
  const overview = el('section', 'score-overview');

  // Ring SVG
  const ringWrap = el('div', 'score-ring-wrap');
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'score-ring-svg');
  svg.setAttribute('viewBox', '0 0 112 112');

  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - report.overallScore / 100);

  const bgCircle = document.createElementNS(svgNS, 'circle');
  bgCircle.setAttribute('class', 'score-ring-bg');
  bgCircle.setAttribute('cx', '56');
  bgCircle.setAttribute('cy', '56');
  bgCircle.setAttribute('r', String(radius));

  const fgCircle = document.createElementNS(svgNS, 'circle');
  fgCircle.setAttribute('class', 'score-ring-fg');
  fgCircle.setAttribute('cx', '56');
  fgCircle.setAttribute('cy', '56');
  fgCircle.setAttribute('r', String(radius));
  fgCircle.setAttribute('stroke-dasharray', String(circumference));
  fgCircle.setAttribute('stroke-dashoffset', String(offset));
  fgCircle.style.stroke = getScoreColor(report.overallScore);

  svg.append(bgCircle, fgCircle);

  const scoreCenter = el('div', 'score-center');
  const scoreNum = el('span', 'score-number', String(report.overallScore));
  scoreNum.style.color = getScoreColor(report.overallScore);
  const scoreGrade = el('span', 'score-grade', `${t('gradePrefix')}: ${report.grade}`);
  scoreCenter.append(scoreNum, scoreGrade);

  ringWrap.append(svg, scoreCenter);

  // Category Breakdown Grid
  const catGrid = el('div', 'category-grid');
  for (const catKey of ['security', 'a11y', 'rtl', 'seo']) {
    const data = report.categories[catKey];
    const card = el('div', 'cat-card');
    const head = el('div', 'cat-head');
    head.append(
      el('span', 'cat-name', t(`cat_${catKey}`)),
      el('span', 'cat-score', `${data.score}/100`)
    );
    const track = el('div', 'cat-bar-track');
    const fill = el('div', 'cat-bar-fill');
    fill.style.width = `${data.score}%`;
    fill.style.backgroundColor = getScoreColor(data.score);
    track.appendChild(fill);
    card.append(head, track);
    catGrid.appendChild(card);
  }

  overview.append(ringWrap, catGrid);
  container.appendChild(overview);

  // 2. Filter Bar
  const filterBar = el('div', 'filter-bar');
  const pills = el('div', 'filter-pills');

  const filterDefs = [
    { key: 'all', label: t('filterAll'), count: report.totalFindings },
    { key: 'critical', label: t('sev_critical'), count: report.severityCounts.critical },
    { key: 'high', label: t('sev_high'), count: report.severityCounts.high },
    { key: 'medium', label: t('sev_medium'), count: report.severityCounts.medium },
    { key: 'low', label: t('sev_low'), count: report.severityCounts.low }
  ];

  for (const def of filterDefs) {
    const btn = el('button', `filter-pill${activeFilter === def.key ? ' active' : ''}`);
    btn.type = 'button';
    btn.append(el('span', '', def.label), el('span', 'pill-count', `(${def.count})`));
    btn.addEventListener('click', () => onFilterChange(def.key));
    pills.appendChild(btn);
  }

  filterBar.appendChild(pills);
  container.appendChild(filterBar);

  // 3. Findings List
  const filtered = activeFilter === 'all'
    ? report.findings
    : report.findings.filter((f) => f.severity === activeFilter);

  if (report.totalFindings === 0) {
    const passBox = el('div', 'empty-state');
    const passTitle = el('h3', '', t('passTitle'));
    passTitle.style.color = 'var(--status-pass)';
    passBox.append(passTitle, el('p', '', t('passDesc')));
    container.appendChild(passBox);
    return;
  }

  const list = el('div', 'findings-list');

  for (const item of filtered) {
    const card = el('article', 'finding-card');
    card.dataset.severity = item.severity;

    const header = el('div', 'finding-header');
    const badges = el('div', 'finding-badges');
    badges.append(
      el('span', `badge badge-${item.severity}`, t(`sev_${item.severity}`)),
      el('span', 'badge badge-neutral', item.ruleId),
      el('span', 'badge badge-neutral', t(`cat_${item.category}`))
    );

    const lineBtn = el('button', 'line-jump-btn', `${t('linePrefix')} ${item.line}`);
    lineBtn.type = 'button';
    lineBtn.addEventListener('click', () => onJumpToLine(item.line));

    header.append(badges, lineBtn);

    const title = el('h4', 'finding-title', item.title[lang] || item.title.en);
    const desc = el('p', 'finding-desc', item.description[lang] || item.description.en);

    // Safe preformatted snippet via textContent
    const snippet = el('pre', 'snippet-box', item.snippet);

    // Fix Recommendation
    const fixBox = el('div', 'fix-box');
    const fixHead = el('div', 'fix-header');
    fixHead.appendChild(el('span', '', t('recommendedFix')));

    const copyBtn = el('button', 'btn btn-ghost copy-fix-btn', t('copyFix'));
    copyBtn.type = 'button';
    copyBtn.style.paddingBlock = '2px';
    copyBtn.style.paddingInline = '8px';
    copyBtn.style.fontSize = '11px';
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(item.fixCode);
        copyBtn.textContent = t('copied');
        setTimeout(() => { copyBtn.textContent = t('copyFix'); }, 1500);
      } catch {
        // Fallback ignored cleanly if clipboard API unavailable
      }
    });
    fixHead.appendChild(copyBtn);

    const fixDesc = el('p', 'finding-desc', item.fix[lang] || item.fix.en);
    const fixCode = el('pre', 'fix-code', item.fixCode);
    fixBox.append(fixHead, fixDesc, fixCode);

    card.append(header, title, desc, snippet, fixBox);
    list.appendChild(card);
  }

  container.appendChild(list);
}
