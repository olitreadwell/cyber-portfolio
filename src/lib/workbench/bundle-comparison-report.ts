import type { BundleComparison, BundleSignatureSnapshot } from '@/lib/workbench/types';

function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

function coverageDelta(delta: number): string {
  const points = Math.round(delta * 100);
  if (points === 0) return '0 percentage points';
  return `${points > 0 ? '+' : ''}${points} percentage points`;
}

function signatureLabel(snapshot: BundleSignatureSnapshot): string {
  if (!snapshot.signed) return 'Unsigned';
  return `Signed (${snapshot.keyId ?? 'unknown key'})`;
}

function escapeTable(value: string): string {
  return value.replaceAll('|', '\\|').replaceAll('\n', ' ');
}

/**
 * Format a bundle comparison as a terminal summary.
 *
 * @param comparison - Structured bundle comparison
 * @returns Plain-text drift report
 */
export function formatBundleComparisonText(comparison: BundleComparison): string {
  const lines = [
    'Evidence bundle comparison',
    `Baseline: ${comparison.baseline.bundleId} (${comparison.baseline.generatedAt})`,
    `Current: ${comparison.current.bundleId} (${comparison.current.generatedAt})`,
    `Status: ${comparison.status.toUpperCase()}`,
    `Comparable: ${comparison.comparable ? 'YES' : 'NO'}`,
    `Coverage: ${percent(comparison.coverage.baseline)} to ${percent(comparison.coverage.current)} (${coverageDelta(comparison.coverage.delta)})`,
    `Signature: ${signatureLabel(comparison.signature.baseline)} to ${signatureLabel(comparison.signature.current)}`,
    `Controls changed: ${comparison.summary.controlChanges}`,
    `Evidence added: ${comparison.summary.addedEvidence}`,
    `Evidence removed: ${comparison.summary.removedEvidence}`,
    `Evidence modified: ${comparison.summary.modifiedEvidence}`,
    `Review changes: ${comparison.summary.reviewChanges}`,
    `Exceptions added: ${comparison.summary.addedExceptions}`,
    `Exceptions removed: ${comparison.summary.removedExceptions}`,
    `Exceptions modified: ${comparison.summary.modifiedExceptions}`,
  ];

  lines.push('', 'Warnings:');
  if (comparison.warnings.length === 0) {
    lines.push('- None.');
  } else {
    for (const warning of comparison.warnings) {
      lines.push(`- [${warning.severity.toUpperCase()}] ${warning.code}: ${warning.message}`);
    }
  }

  lines.push('', 'Controls:');
  if (comparison.controlChanges.length === 0) {
    lines.push('- None.');
  } else {
    for (const change of comparison.controlChanges) {
      lines.push(
        `- ${change.title}: ${change.baselineStatus ?? 'absent'} to ${change.currentStatus ?? 'absent'}`
      );
    }
  }

  lines.push('', 'Evidence:');
  if (comparison.evidenceChanges.length === 0) {
    lines.push('- None.');
  } else {
    for (const change of comparison.evidenceChanges) {
      const fields = change.changedFields.length > 0 ? ` (${change.changedFields.join(', ')})` : '';
      lines.push(`- ${change.kind} ${change.recordId} (${change.checkId})${fields}`);
    }
  }

  lines.push('', 'Reviews:');
  if (comparison.reviewChanges.length === 0) {
    lines.push('- None.');
  } else {
    for (const change of comparison.reviewChanges) {
      lines.push(
        `- ${change.recordId}: ${change.baselineReviewState} to ${change.currentReviewState}`
      );
    }
  }

  lines.push('', 'Exceptions:');
  if (comparison.exceptionChanges.length === 0) {
    lines.push('- None.');
  } else {
    for (const change of comparison.exceptionChanges) {
      const status = change.currentStatus ?? change.baselineStatus ?? 'unknown';
      lines.push(`- ${change.kind} ${change.exceptionId} (${status}, expires ${change.expiresAt})`);
    }
  }

  return lines.join('\n');
}

/**
 * Render a bundle comparison as a Markdown drift report.
 *
 * @param comparison - Structured bundle comparison
 * @returns Markdown drift report
 */
export function renderBundleComparisonMarkdown(comparison: BundleComparison): string {
  const lines = [
    '# Evidence drift report',
    '',
    `- Baseline: ${comparison.baseline.bundleId} (${comparison.baseline.generatedAt})`,
    `- Current: ${comparison.current.bundleId} (${comparison.current.generatedAt})`,
    `- Target: ${comparison.current.targetName} (${comparison.current.targetId})`,
    `- Pack: ${comparison.current.packId} ${comparison.current.packVersion}`,
    `- Status: ${comparison.status}`,
    `- Comparable: ${comparison.comparable ? 'yes' : 'no'}`,
    `- Coverage: ${percent(comparison.coverage.baseline)} to ${percent(comparison.coverage.current)} (${coverageDelta(comparison.coverage.delta)})`,
    '',
    '## Warnings',
    '',
  ];

  if (comparison.warnings.length === 0) {
    lines.push('No compatibility warnings.');
  } else {
    for (const warning of comparison.warnings) {
      lines.push(`- \`${warning.code}\` (${warning.severity}): ${warning.message}`);
    }
  }

  lines.push('', '## Control status changes', '');
  if (comparison.controlChanges.length === 0) {
    lines.push('No control status changes.');
  } else {
    lines.push(
      '| Control | Baseline | Current | Evidence |',
      '| --- | --- | --- | ---: |',
      ...comparison.controlChanges.map(
        (change) =>
          `| ${escapeTable(change.title)} | ${change.baselineStatus ?? 'absent'} | ${change.currentStatus ?? 'absent'} | ${change.baselineEvidenceCount} to ${change.currentEvidenceCount} |`
      )
    );
  }

  lines.push('', '## Evidence changes', '');
  if (comparison.evidenceChanges.length === 0) {
    lines.push('No evidence changes.');
  } else {
    lines.push(
      '| Change | Record | Check | Changed fields |',
      '| --- | --- | --- | --- |',
      ...comparison.evidenceChanges.map((change) => {
        const fields = change.changedFields.length > 0 ? change.changedFields.join(', ') : 'None';
        return `| ${change.kind} | \`${escapeTable(change.recordId)}\` | \`${escapeTable(change.checkId)}\` | ${escapeTable(fields)} |`;
      })
    );
  }

  lines.push('', '## Review changes', '');
  if (comparison.reviewChanges.length === 0) {
    lines.push('No review changes.');
  } else {
    lines.push(
      '| Record | Baseline review | Current review | Changed fields |',
      '| --- | --- | --- | --- |',
      ...comparison.reviewChanges.map(
        (change) =>
          `| \`${escapeTable(change.recordId)}\` | ${change.baselineReviewState} | ${change.currentReviewState} | ${escapeTable(change.changedFields.join(', '))} |`
      )
    );
  }

  lines.push('', '## Exception changes', '');
  if (comparison.exceptionChanges.length === 0) {
    lines.push('No exception changes.');
  } else {
    lines.push(
      '| Change | Exception | Control | Status | Owner | Expires |',
      '| --- | --- | --- | --- | --- | --- |',
      ...comparison.exceptionChanges.map(
        (change) =>
          `| ${change.kind} | \`${escapeTable(change.exceptionId)}\` | \`${escapeTable(change.controlId)}\` | ${change.baselineStatus ?? 'absent'} to ${change.currentStatus ?? 'absent'} | ${escapeTable(change.owner)} | ${change.expiresAt} |`
      )
    );
  }

  lines.push(
    '',
    '## Signature',
    '',
    `- Baseline: ${signatureLabel(comparison.signature.baseline)}`,
    `- Current: ${signatureLabel(comparison.signature.current)}`,
    `- Key changed: ${comparison.signature.keyChanged ? 'yes' : 'no'}`,
    ''
  );

  return lines.join('\n');
}
