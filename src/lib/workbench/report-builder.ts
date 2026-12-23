import { getExceptionStatus } from '@/lib/workbench/exception-register';
import type {
  AuditControlRow,
  AuditReport,
  ControlDefinition,
  ControlPack,
  ControlStatus,
  EvidenceException,
  EvidenceRecord,
} from '@/lib/workbench/types';

const ALL_STATUSES: ControlStatus[] = [
  'pass',
  'manual',
  'needs-review',
  'fail',
  'error',
  'exception',
  'not-tested',
];

function findOpenException(
  exceptions: EvidenceException[],
  controlId: string,
  generatedAt: string
): EvidenceException | null {
  return (
    exceptions.find(
      (exception) =>
        exception.controlId === controlId && getExceptionStatus(exception, generatedAt) === 'open'
    ) ?? null
  );
}

function deriveControlStatus(
  evidence: EvidenceRecord[],
  openException: EvidenceException | null
): ControlStatus {
  if (openException) return 'exception';
  const currentByCheck = new Map<string, EvidenceRecord>();
  for (const record of evidence) {
    const current = currentByCheck.get(record.checkId);
    if (!current || Date.parse(record.observedAt) >= Date.parse(current.observedAt)) {
      currentByCheck.set(record.checkId, record);
    }
  }
  const current = [...currentByCheck.values()];
  if (current.length === 0) return 'not-tested';
  if (current.some((record) => record.status === 'fail')) return 'fail';
  if (current.some((record) => record.status === 'error')) return 'error';
  const allAccepted = current.every(
    (record) =>
      record.reviewState === 'accepted' && (record.status === 'pass' || record.status === 'manual')
  );
  if (allAccepted) {
    return current.some((record) => record.status === 'pass') ? 'pass' : 'manual';
  }
  return 'needs-review';
}

function latestEvidenceForControl(
  evidence: EvidenceRecord[],
  controlId: string
): EvidenceRecord | null {
  const matching = evidence
    .filter((record) => record.controlIds.includes(controlId))
    .sort((left, right) => Date.parse(left.observedAt) - Date.parse(right.observedAt));
  return matching.at(-1) ?? null;
}

/** Input for building an audit report. */
export interface BuildAuditReportInput {
  /** Control pack being reported. */
  pack: ControlPack;
  /** Human-readable target name. */
  targetName: string;
  /** Target identifier. */
  targetId: string;
  /** Evidence ledger. */
  ledger: EvidenceRecord[];
  /** Exception register. */
  exceptions: EvidenceException[];
  /** ISO timestamp for report generation. */
  generatedAt: string;
}

/**
 * Build an audit-ready report from the control pack, evidence ledger, and
 * exception register.
 *
 * @param input - Pack, ledger, exceptions, and generation time
 * @returns A deterministic audit report
 */
export function buildAuditReport(input: BuildAuditReportInput): AuditReport {
  const summary = Object.fromEntries(ALL_STATUSES.map((status) => [status, 0])) as Record<
    ControlStatus,
    number
  >;

  const controls: AuditControlRow[] = input.pack.controls.map((control: ControlDefinition) => {
    const evidence = input.ledger.filter((record) => record.controlIds.includes(control.id));
    const openException = findOpenException(input.exceptions, control.id, input.generatedAt);
    const status = deriveControlStatus(evidence, openException);
    summary[status] += 1;
    return {
      control,
      status,
      evidenceCount: evidence.length,
      latestEvidence: latestEvidenceForControl(input.ledger, control.id),
      openException,
    };
  });

  const accepted = controls.filter(
    (row) => row.status === 'pass' || row.status === 'manual'
  ).length;

  return {
    generatedAt: input.generatedAt,
    packName: input.pack.name,
    packVersion: input.pack.version,
    targetName: input.targetName,
    targetId: input.targetId,
    controls,
    summary,
    coverage: controls.length === 0 ? 0 : accepted / controls.length,
  };
}

function escapeTable(value: string): string {
  return value.replaceAll('|', '\\|').replaceAll('\n', ' ');
}

/**
 * Render an audit report as Markdown for a reviewer or ticket attachment.
 *
 * @param report - Audit report to render
 * @returns Markdown document
 */
export function renderAuditReportMarkdown(report: AuditReport): string {
  const coveragePercent = Math.round(report.coverage * 100);
  const lines = [
    `# Audit report: ${report.packName}`,
    '',
    `- Generated: ${report.generatedAt}`,
    `- Target: ${report.targetName} (${report.targetId})`,
    `- Pack version: ${report.packVersion}`,
    `- Coverage: ${coveragePercent}% of controls have accepted evidence`,
    '',
    '## Summary',
    '',
    '| Status | Count |',
    '| --- | ---: |',
    ...ALL_STATUSES.map((status) => `| ${status} | ${report.summary[status]} |`),
    '',
    '## Controls',
    '',
    '| Control | Status | Evidence | Latest evidence |',
    '| --- | --- | ---: | --- |',
    ...report.controls.map((row) => {
      const latest = row.latestEvidence
        ? `${escapeTable(row.latestEvidence.summary)} (${row.latestEvidence.contentHash.slice(0, 12)})`
        : 'None';
      return `| ${escapeTable(row.control.title)} | ${row.status} | ${row.evidenceCount} | ${latest} |`;
    }),
    '',
  ];

  const openExceptions = report.controls
    .map((row) => ({ row, exception: row.openException }))
    .filter((item): item is { row: AuditControlRow; exception: EvidenceException } =>
      Boolean(item.exception)
    );

  if (openExceptions.length > 0) {
    lines.push('## Exceptions', '');
    for (const { row, exception } of openExceptions) {
      lines.push(
        `- **${row.control.title}**: ${exception.reason} Owner: ${exception.owner}. Expires: ${exception.expiresAt}.`
      );
    }
    lines.push('');
  }

  return `${lines.join('\n')}\n`;
}
