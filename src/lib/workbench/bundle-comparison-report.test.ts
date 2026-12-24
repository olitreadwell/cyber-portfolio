import { describe, expect, it } from 'vitest';
import {
  formatBundleComparisonText,
  renderBundleComparisonMarkdown,
} from '@/lib/workbench/bundle-comparison-report';
import { buildDemoBundleComparison } from '@/lib/workbench/demo-bundle-comparison';

describe('bundle comparison report', () => {
  it('formats a readable terminal summary with coverage and change counts', () => {
    const text = formatBundleComparisonText(buildDemoBundleComparison());

    expect(text).toContain('Evidence bundle comparison');
    expect(text).toContain('Status: CHANGED');
    expect(text).toContain('Comparable: YES');
    expect(text).toContain('Coverage: 50% to 75% (+25 percentage points)');
    expect(text).toContain('Signature: Signed (demo-auditor-2026) to Unsigned');
    expect(text).toContain('Controls changed: 3');
    expect(text).toContain('Evidence added: 1');
    expect(text).toContain('Multi-factor authentication: needs-review to pass');
  });

  it('renders a Markdown drift report with warnings and change sections', () => {
    const comparison = structuredClone(buildDemoBundleComparison());
    comparison.warnings.push({
      code: 'TARGET_MISMATCH',
      severity: 'high',
      message: 'Baseline target one does not match current target two.',
    });
    comparison.comparable = false;
    comparison.controlChanges[0]!.title = 'Control | with pipe';

    const markdown = renderBundleComparisonMarkdown(comparison);

    expect(markdown).toContain('# Evidence drift report');
    expect(markdown).toContain('- Comparable: no');
    expect(markdown).toContain('## Warnings');
    expect(markdown).toContain('`TARGET_MISMATCH` (high)');
    expect(markdown).toContain('## Control status changes');
    expect(markdown).toContain('Control \\| with pipe');
    expect(markdown).toContain('## Evidence changes');
    expect(markdown).toContain('## Review changes');
    expect(markdown).toContain('## Exception changes');
    expect(markdown).toContain('## Signature');
  });

  it('renders explicit empty sections for an unchanged comparison', () => {
    const comparison = buildDemoBundleComparison();
    const unchanged = {
      ...comparison,
      status: 'unchanged' as const,
      warnings: [],
      controlChanges: [],
      evidenceChanges: [],
      reviewChanges: [],
      exceptionChanges: [],
      signature: {
        baseline: comparison.signature.current,
        current: comparison.signature.current,
        keyChanged: false,
      },
    };

    expect(formatBundleComparisonText(unchanged)).toContain('Status: UNCHANGED');
    expect(renderBundleComparisonMarkdown(unchanged)).toContain('No control status changes.');
    expect(renderBundleComparisonMarkdown(unchanged)).toContain('No evidence changes.');
  });
});
