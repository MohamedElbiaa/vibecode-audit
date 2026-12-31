/**
 * VibeCode Audit Engine Entrypoint
 * Orchestrates all deterministic analyzers with input validation and timing telemetry.
 */

import { runSecurityRules } from './securityRules.js';
import { runRtlRules } from './rtlRules.js';
import { runA11yRules } from './a11yRules.js';
import { runSeoRules } from './seoRules.js';
import { computeScore } from './scorer.js';

export const MAX_INPUT_BYTES = 512 * 1024; // 500 KB safe browser limit

export function runAudit(sourceCode, metadata = {}) {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();

  if (typeof sourceCode !== 'string' || !sourceCode.trim()) {
    throw new Error('EMPTY_INPUT');
  }

  const byteSize = new TextEncoder().encode(sourceCode).length;
  if (byteSize > MAX_INPUT_BYTES) {
    throw new Error('INPUT_TOO_LARGE');
  }

  const normalized = sourceCode.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');

  const findings = [
    ...runSecurityRules(normalized, lines),
    ...runRtlRules(normalized, lines),
    ...runA11yRules(normalized, lines),
    ...runSeoRules(normalized, lines)
  ];

  const scored = computeScore(findings);
  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    engineVersion: '1.0.0',
    auditedAt: new Date().toISOString(),
    fileName: metadata.fileName || 'untitled-snippet.html',
    metrics: {
      lines: lines.length,
      bytes: byteSize,
      durationMs: Number((end - start).toFixed(2))
    },
    ...scored
  };
}
