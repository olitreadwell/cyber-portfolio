import { describe, expect, it } from 'vitest';
import { createDefaultAdapters } from '@/lib/workbench/adapters';
import { runSecurityChecks } from '@/lib/workbench/check-runner';
import { loadControlPack } from '@/lib/workbench/control-pack';
import { recordEvidence, reviewEvidenceRecord } from '@/lib/workbench/evidence-ledger';
import { createEvidenceException } from '@/lib/workbench/exception-register';
import { buildAuditReport, renderAuditReportMarkdown } from '@/lib/workbench/report-builder';
import { loadSampleChecks, loadSampleTarget } from '@/lib/workbench/sample-target';
import type { EvidenceRecord } from '@/lib/workbench/types';
import type { CheckRun, ControlPack } from '@/lib/workbench/types';

function buildSampleLedger(): EvidenceRecord[] {
  const runs = runSecurityChecks({
    checks: loadSampleChecks(),
    target: loadSampleTarget(),
    adapters: createDefaultAdapters(),
    runId: 'report-sample',
    observedAt: '2026-12-23T00:00:00.000Z',
  });
  const records = recordEvidence({
    runs,
    ledger: [],
    recordedAt: '2026-12-23T00:01:00.000Z',
  });

  return records.map((record) =>
    record.status === 'pass'
      ? reviewEvidenceRecord({
          record,
          decision: 'accepted',
          reviewer: 'Oli Treadwell',
          note: 'Accepted for demo report.',
          reviewedAt: '2026-12-23T00:02:00.000Z',
        })
      : record
  );
}

describe('audit report builder', () => {
  it('shows passed, failed, and unreviewed controls with honest coverage', () => {
    const report = buildAuditReport({
      pack: loadControlPack('essential-eight-demo'),
      targetName: 'Sample SaaS workspace snapshot',
      targetId: 'sample-saas-snapshot',
      ledger: buildSampleLedger(),
      exceptions: [],
      generatedAt: '2026-12-23T00:10:00.000Z',
    });

    expect(report.summary.pass).toBe(5);
    expect(report.summary.fail).toBe(1);
    expect(report.summary['needs-review']).toBe(2);
    expect(report.coverage).toBeCloseTo(5 / 8);
    expect(
      report.controls.find((row) => row.control.id === 'e8-patch-operating-systems')?.status
    ).toBe('fail');
  });

  it('uses the latest run when a later check passes and is accepted', () => {
    const pack: ControlPack = {
      id: 'single-control',
      name: 'Single control pack',
      version: '1.0.0',
      framework: 'essential-eight',
      controls: [
        {
          id: 'control-one',
          framework: 'essential-eight',
          title: 'Control one',
          outcome: 'Outcome.',
          evidenceExpectation: 'Evidence.',
        },
      ],
    };
    const makeRun = (id: string, status: CheckRun['status'], observedAt: string): CheckRun => ({
      id,
      checkId: 'check-one',
      controlIds: ['control-one'],
      targetId: 'target-one',
      status,
      summary: `Run ${id}`,
      detail: 'Detail.',
      source: 'test',
      observedAt,
      durationMs: 1,
    });
    const oldFailure = recordEvidence({
      runs: [makeRun('old-failure', 'fail', '2026-12-20T00:00:00.000Z')],
      ledger: [],
      recordedAt: '2026-12-20T00:01:00.000Z',
    })[0] as EvidenceRecord;
    const latestPass = reviewEvidenceRecord({
      record: recordEvidence({
        runs: [makeRun('latest-pass', 'pass', '2026-12-23T00:00:00.000Z')],
        ledger: [oldFailure],
        recordedAt: '2026-12-23T00:01:00.000Z',
      })[0] as EvidenceRecord,
      decision: 'accepted',
      reviewer: 'Reviewer',
      note: '',
      reviewedAt: '2026-12-23T00:02:00.000Z',
    });

    const report = buildAuditReport({
      pack,
      targetName: 'Target',
      targetId: 'target',
      ledger: [oldFailure, latestPass],
      exceptions: [],
      generatedAt: '2026-12-23T00:03:00.000Z',
    });

    expect(report.controls[0]?.status).toBe('pass');
    expect(report.coverage).toBe(1);
  });

  it('does not let an older accepted run hide a later rejected run', () => {
    const pack: ControlPack = {
      id: 'single-control',
      name: 'Single control pack',
      version: '1.0.0',
      framework: 'essential-eight',
      controls: [
        {
          id: 'control-one',
          framework: 'essential-eight',
          title: 'Control one',
          outcome: 'Outcome.',
          evidenceExpectation: 'Evidence.',
        },
      ],
    };
    const makeRun = (id: string, observedAt: string): CheckRun => ({
      id,
      checkId: 'check-one',
      controlIds: ['control-one'],
      targetId: 'target-one',
      status: 'pass',
      summary: `Run ${id}`,
      detail: 'Detail.',
      source: 'test',
      observedAt,
      durationMs: 1,
    });
    const oldAccepted = reviewEvidenceRecord({
      record: recordEvidence({
        runs: [makeRun('old', '2026-12-20T00:00:00.000Z')],
        ledger: [],
        recordedAt: '2026-12-20T00:01:00.000Z',
      })[0] as EvidenceRecord,
      decision: 'accepted',
      reviewer: 'Reviewer',
      note: '',
      reviewedAt: '2026-12-20T00:02:00.000Z',
    });
    const latestRejected = reviewEvidenceRecord({
      record: recordEvidence({
        runs: [makeRun('latest', '2026-12-23T00:00:00.000Z')],
        ledger: [oldAccepted],
        recordedAt: '2026-12-23T00:01:00.000Z',
      })[0] as EvidenceRecord,
      decision: 'rejected',
      reviewer: 'Reviewer',
      note: 'Evidence no longer matches the target.',
      reviewedAt: '2026-12-23T00:02:00.000Z',
    });

    const report = buildAuditReport({
      pack,
      targetName: 'Target',
      targetId: 'target',
      ledger: [oldAccepted, latestRejected],
      exceptions: [],
      generatedAt: '2026-12-23T00:03:00.000Z',
    });

    expect(report.controls[0]?.status).toBe('needs-review');
    expect(report.coverage).toBe(0);
  });

  it('turns a failure into an exception only while the exception is open', () => {
    const openException = createEvidenceException({
      id: 'exception-os',
      controlId: 'e8-patch-operating-systems',
      reason: 'Vendor patch is delayed.',
      owner: 'Oli Treadwell',
      createdAt: '2026-12-23T00:00:00.000Z',
      expiresAt: '2027-01-15T00:00:00.000Z',
    });
    const openReport = buildAuditReport({
      pack: loadControlPack('essential-eight-demo'),
      targetName: 'Sample SaaS workspace snapshot',
      targetId: 'sample-saas-snapshot',
      ledger: buildSampleLedger(),
      exceptions: [openException],
      generatedAt: '2026-12-24T00:00:00.000Z',
    });
    const expiredReport = buildAuditReport({
      pack: loadControlPack('essential-eight-demo'),
      targetName: 'Sample SaaS workspace snapshot',
      targetId: 'sample-saas-snapshot',
      ledger: buildSampleLedger(),
      exceptions: [openException],
      generatedAt: '2027-01-16T00:00:00.000Z',
    });

    expect(
      openReport.controls.find((row) => row.control.id === 'e8-patch-operating-systems')?.status
    ).toBe('exception');
    expect(
      expiredReport.controls.find((row) => row.control.id === 'e8-patch-operating-systems')?.status
    ).toBe('fail');
  });

  it('renders Markdown with the failed control and exception details', () => {
    const exception = createEvidenceException({
      id: 'exception-os',
      controlId: 'e8-patch-operating-systems',
      reason: 'Vendor patch is delayed.',
      owner: 'Oli Treadwell',
      createdAt: '2026-12-23T00:00:00.000Z',
      expiresAt: '2027-01-15T00:00:00.000Z',
    });
    const report = buildAuditReport({
      pack: loadControlPack('essential-eight-demo'),
      targetName: 'Sample SaaS workspace snapshot',
      targetId: 'sample-saas-snapshot',
      ledger: buildSampleLedger(),
      exceptions: [exception],
      generatedAt: '2026-12-24T00:00:00.000Z',
    });
    const markdown = renderAuditReportMarkdown(report);

    expect(markdown).toContain('Essential Eight demo pack');
    expect(markdown).toContain('Sample SaaS workspace snapshot');
    expect(markdown).toContain('Operating system patch age');
    expect(markdown).toContain('Vendor patch is delayed.');
    expect(markdown).toContain('Exception');
  });

  it('covers error, manual, rejected, and not-tested control states', () => {
    const pack: ControlPack = {
      id: 'single-control',
      name: 'Single control pack',
      version: '1.0.0',
      framework: 'essential-eight',
      controls: [
        {
          id: 'control-one',
          framework: 'essential-eight',
          title: 'Control | one\nline two',
          outcome: 'Outcome.',
          evidenceExpectation: 'Evidence.',
        },
      ],
    };
    const makeRun = (id: string, status: CheckRun['status']): CheckRun => ({
      id,
      checkId: `check-${id}`,
      controlIds: ['control-one'],
      targetId: 'target-one',
      status,
      summary: `Summary ${id}`,
      detail: 'Detail.',
      source: 'test',
      observedAt: '2026-12-23T00:00:00.000Z',
      durationMs: 1,
    });

    const notTested = buildAuditReport({
      pack,
      targetName: 'Target',
      targetId: 'target',
      ledger: [],
      exceptions: [],
      generatedAt: '2026-12-23T00:00:00.000Z',
    });
    expect(notTested.controls[0]?.status).toBe('not-tested');
    expect(notTested.coverage).toBe(0);
    expect(renderAuditReportMarkdown(notTested)).toContain('Control \\| one line two');

    const errorRecord = recordEvidence({
      runs: [makeRun('error', 'error')],
      ledger: [],
      recordedAt: '2026-12-23T00:00:00.000Z',
    })[0] as EvidenceRecord;
    const errorReport = buildAuditReport({
      pack,
      targetName: 'Target',
      targetId: 'target',
      ledger: [errorRecord],
      exceptions: [],
      generatedAt: '2026-12-23T00:00:00.000Z',
    });
    expect(errorReport.controls[0]?.status).toBe('error');

    const manualRecord = reviewEvidenceRecord({
      record: recordEvidence({
        runs: [makeRun('manual', 'manual')],
        ledger: [],
        recordedAt: '2026-12-23T00:00:00.000Z',
      })[0] as EvidenceRecord,
      decision: 'accepted',
      reviewer: 'Reviewer',
      note: '',
      reviewedAt: '2026-12-23T00:01:00.000Z',
    });
    const manualReport = buildAuditReport({
      pack,
      targetName: 'Target',
      targetId: 'target',
      ledger: [manualRecord],
      exceptions: [],
      generatedAt: '2026-12-23T00:00:00.000Z',
    });
    expect(manualReport.controls[0]?.status).toBe('manual');
    expect(manualReport.coverage).toBe(1);

    const rejectedRecord = reviewEvidenceRecord({
      record: recordEvidence({
        runs: [makeRun('pass', 'pass')],
        ledger: [],
        recordedAt: '2026-12-23T00:00:00.000Z',
      })[0] as EvidenceRecord,
      decision: 'rejected',
      reviewer: 'Reviewer',
      note: 'Not enough detail.',
      reviewedAt: '2026-12-23T00:01:00.000Z',
    });
    const rejectedReport = buildAuditReport({
      pack,
      targetName: 'Target',
      targetId: 'target',
      ledger: [rejectedRecord],
      exceptions: [],
      generatedAt: '2026-12-23T00:00:00.000Z',
    });
    expect(rejectedReport.controls[0]?.status).toBe('needs-review');
  });
});
