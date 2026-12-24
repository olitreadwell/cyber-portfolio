import { describe, expect, it } from 'vitest';
import { createEvidenceException, getExceptionStatus } from '@/lib/workbench/exception-register';
import {
  compareEvidenceBundleJson,
  compareEvidenceBundles,
} from '@/lib/workbench/evidence-bundle-compare';
import { buildEvidenceBundle } from '@/lib/workbench/evidence-bundle';
import { recordEvidence, reviewEvidenceRecord } from '@/lib/workbench/evidence-ledger';
import { buildDemoSignedBundle, DEMO_SAMPLE_TIMESTAMP } from '@/lib/workbench/demo-signed-bundle';
import { buildAuditReport } from '@/lib/workbench/report-builder';
import { createSampleSession } from '@/lib/workbench/sample-session';
import type { CheckRun, EvidenceBundle, EvidenceException } from '@/lib/workbench/types';

const CURRENT_EVIDENCE_AT = '2026-12-24T00:00:00.000Z';
const CURRENT_REVIEW_AT = '2026-12-24T01:00:00.000Z';
const CURRENT_BUNDLE_AT = '2026-12-24T02:00:00.000Z';

function buildCurrentBundle(): EvidenceBundle {
  const session = createSampleSession(DEMO_SAMPLE_TIMESTAMP);
  const mfaRecord = session.ledger.find((record) => record.checkId === 'check-mfa');
  if (!mfaRecord) throw new Error('Sample ledger is missing the MFA record.');
  const reviewedMfa = reviewEvidenceRecord({
    record: mfaRecord,
    decision: 'accepted',
    reviewer: 'Demo reviewer',
    note: 'MFA evidence reviewed.',
    reviewedAt: CURRENT_REVIEW_AT,
  });
  const ledgerWithMfa = session.ledger.map((record) =>
    record.id === reviewedMfa.id ? reviewedMfa : record
  );
  const restoreRun: CheckRun = {
    id: 'sample-session-2:check-backup-restore',
    checkId: 'check-backup-restore',
    controlIds: ['e8-backups'],
    targetId: session.target.id,
    status: 'manual',
    summary: 'Backup restore test completed',
    detail: 'Restore test passed on 2026-12-24.',
    source: 'manual:backup-restore',
    observedAt: CURRENT_EVIDENCE_AT,
    durationMs: 0,
  };
  const [newRecord] = recordEvidence({
    runs: [restoreRun],
    ledger: ledgerWithMfa,
    recordedAt: CURRENT_REVIEW_AT,
  });
  if (!newRecord) throw new Error('Restore evidence was not recorded.');
  const acceptedRestore = reviewEvidenceRecord({
    record: newRecord,
    decision: 'accepted',
    reviewer: 'Demo reviewer',
    note: 'Restore evidence reviewed.',
    reviewedAt: CURRENT_REVIEW_AT,
  });
  const ledger = [...ledgerWithMfa, acceptedRestore];
  const exception = createEvidenceException({
    id: 'demo-exception-os-patch',
    controlId: 'e8-patch-operating-systems',
    reason: 'Vendor patch is delayed.',
    owner: 'Demo owner',
    createdAt: CURRENT_REVIEW_AT,
    expiresAt: '2027-01-15T23:59:59.000Z',
  });
  const exceptions = [exception];
  const report = buildAuditReport({
    pack: session.pack,
    targetName: session.target.name,
    targetId: session.target.id,
    ledger,
    exceptions,
    generatedAt: CURRENT_BUNDLE_AT,
  });
  return buildEvidenceBundle({
    session: { ...session, ledger, exceptions, report },
    generatedAt: CURRENT_BUNDLE_AT,
  });
}

describe('evidence bundle comparison', () => {
  it('reports coverage, control, evidence, review, exception, and signature drift', () => {
    const baseline = buildDemoSignedBundle();
    const current = buildCurrentBundle();

    const comparison = compareEvidenceBundles(baseline, current);

    expect(comparison.status).toBe('changed');
    expect(comparison.comparable).toBe(true);
    expect(comparison.coverage.baseline).toBeCloseTo(0.5);
    expect(comparison.coverage.current).toBeCloseTo(0.75);
    expect(comparison.coverage.delta).toBeCloseTo(0.25);
    expect(comparison.summary.controlChanges).toBe(3);
    expect(comparison.summary.addedEvidence).toBe(1);
    expect(comparison.summary.modifiedEvidence).toBe(1);
    expect(comparison.summary.reviewChanges).toBe(1);
    expect(comparison.summary.addedExceptions).toBe(1);
    expect(comparison.controlChanges).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          controlId: 'e8-mfa',
          baselineStatus: 'needs-review',
          currentStatus: 'pass',
        }),
        expect.objectContaining({
          controlId: 'e8-backups',
          baselineStatus: 'needs-review',
          currentStatus: 'manual',
        }),
        expect.objectContaining({
          controlId: 'e8-patch-operating-systems',
          baselineStatus: 'fail',
          currentStatus: 'exception',
        }),
      ])
    );
    expect(comparison.reviewChanges[0]).toMatchObject({
      recordId: 'evidence:sample-session:check-mfa',
      baselineReviewState: 'unreviewed',
      currentReviewState: 'accepted',
      changedFields: ['reviewState', 'reviewer', 'reviewedAt', 'reviewNote'],
    });
    expect(comparison.evidenceChanges).toContainEqual(
      expect.objectContaining({
        recordId: 'evidence:sample-session-2:check-backup-restore',
        kind: 'added',
        checkId: 'check-backup-restore',
      })
    );
    expect(comparison.exceptionChanges).toContainEqual(
      expect.objectContaining({
        exceptionId: 'demo-exception-os-patch',
        kind: 'added',
        currentStatus: 'open',
        owner: 'Demo owner',
      })
    );
    expect(comparison.signature.baseline).toMatchObject({
      signed: true,
      keyId: 'demo-auditor-2026',
    });
    expect(comparison.signature.current.signed).toBe(false);
    expect(comparison.signature.keyChanged).toBe(true);
  });

  it('reports no drift when a bundle is compared with itself', () => {
    const bundle = buildCurrentBundle();

    const comparison = compareEvidenceBundles(bundle, bundle);

    expect(comparison.status).toBe('unchanged');
    expect(comparison.comparable).toBe(true);
    expect(comparison.coverage.delta).toBe(0);
    expect(comparison.summary).toEqual({
      addedEvidence: 0,
      removedEvidence: 0,
      modifiedEvidence: 0,
      reviewChanges: 0,
      addedExceptions: 0,
      removedExceptions: 0,
      modifiedExceptions: 0,
      controlChanges: 0,
    });
    expect(comparison.evidenceChanges).toEqual([]);
    expect(comparison.warnings).toEqual([]);
  });

  it('reports removed evidence and removed exceptions', () => {
    const baseline = buildCurrentBundle();
    const current = structuredClone(baseline);
    current.ledger = current.ledger.filter(
      (record) => record.id !== 'evidence:sample-session-2:check-backup-restore'
    );
    current.exceptions = [];
    current.report = buildAuditReport({
      pack: current.pack,
      targetName: current.target.name,
      targetId: current.target.id,
      ledger: current.ledger,
      exceptions: current.exceptions,
      generatedAt: current.generatedAt,
    });
    const rebuilt = buildEvidenceBundle({
      session: {
        pack: current.pack,
        checks: [],
        target: { ...current.target, files: {}, settings: {} },
        runs: [],
        ledger: current.ledger,
        exceptions: current.exceptions,
        report: current.report,
      },
      generatedAt: current.generatedAt,
    });

    const comparison = compareEvidenceBundles(baseline, rebuilt);

    expect(comparison.summary.removedEvidence).toBe(1);
    expect(comparison.evidenceChanges).toContainEqual(
      expect.objectContaining({
        recordId: 'evidence:sample-session-2:check-backup-restore',
        kind: 'removed',
      })
    );
    expect(comparison.summary.removedExceptions).toBe(1);
    expect(comparison.summary.controlChanges).toBe(2);
  });

  it('derives an exception status change at each bundle generation time', () => {
    const baseline = buildEvidenceBundle({
      session: createSampleSession(DEMO_SAMPLE_TIMESTAMP),
      generatedAt: '2026-12-23T00:00:00.000Z',
    });
    const exception: EvidenceException = {
      id: 'demo-exception-expiring',
      controlId: 'e8-patch-operating-systems',
      reason: 'Patch window is booked.',
      owner: 'Demo owner',
      createdAt: '2026-12-23T00:00:00.000Z',
      expiresAt: '2026-12-23T12:00:00.000Z',
      closedAt: null,
    };
    baseline.exceptions = [exception];
    const current = structuredClone(baseline);
    current.generatedAt = '2026-12-24T00:00:00.000Z';
    current.report = buildAuditReport({
      pack: current.pack,
      targetName: current.target.name,
      targetId: current.target.id,
      ledger: current.ledger,
      exceptions: current.exceptions,
      generatedAt: current.generatedAt,
    });
    const rebuilt = buildEvidenceBundle({
      session: {
        pack: current.pack,
        checks: [],
        target: { ...current.target, files: {}, settings: {} },
        runs: [],
        ledger: current.ledger,
        exceptions: current.exceptions,
        report: current.report,
      },
      generatedAt: current.generatedAt,
    });

    const comparison = compareEvidenceBundles(baseline, rebuilt);
    const change = comparison.exceptionChanges.find(
      (item) => item.exceptionId === 'demo-exception-expiring'
    );

    expect(getExceptionStatus(exception, baseline.generatedAt)).toBe('open');
    expect(getExceptionStatus(exception, rebuilt.generatedAt)).toBe('expired');
    expect(change).toMatchObject({
      kind: 'modified',
      baselineStatus: 'open',
      currentStatus: 'expired',
      changedFields: ['status'],
    });
  });

  it('flags target, pack, version, and timestamp-order warnings', () => {
    const baseline = buildCurrentBundle();
    const current = structuredClone(baseline);
    current.target.id = 'different-target';
    current.pack.id = 'different-pack';
    current.pack.version = '2.0.0';
    current.generatedAt = '2026-12-20T00:00:00.000Z';

    const comparison = compareEvidenceBundles(baseline, current);

    expect(comparison.comparable).toBe(false);
    expect(comparison.warnings.map((warning) => warning.code)).toEqual([
      'TARGET_MISMATCH',
      'PACK_MISMATCH',
      'PACK_VERSION_MISMATCH',
      'BASELINE_AFTER_CURRENT',
    ]);
    expect(
      comparison.warnings.find((warning) => warning.code === 'TARGET_MISMATCH')?.severity
    ).toBe('high');
    expect(
      comparison.warnings.find((warning) => warning.code === 'BASELINE_AFTER_CURRENT')?.severity
    ).toBe('medium');
  });

  it('detects a signing key change even when the evidence is unchanged', () => {
    const baseline = buildDemoSignedBundle();
    const current = structuredClone(baseline);
    current.signature = { ...baseline.signature!, keyId: 'rotated-demo-key' };

    const comparison = compareEvidenceBundles(baseline, current);

    expect(comparison.status).toBe('changed');
    expect(comparison.signature.keyChanged).toBe(true);
    expect(comparison.evidenceChanges).toEqual([]);
  });

  it('parses valid JSON bundles and rejects invalid JSON or tampered bundles', () => {
    const baseline = buildCurrentBundle();
    const current = buildCurrentBundle();

    const valid = compareEvidenceBundleJson(JSON.stringify(baseline), JSON.stringify(current));
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.comparison.status).toBe('unchanged');
    }

    const badJson = compareEvidenceBundleJson('{not json', JSON.stringify(current));
    expect(badJson.ok).toBe(false);
    if (!badJson.ok) {
      expect(badJson.message).toContain('Baseline bundle is not valid JSON.');
    }

    const tampered = structuredClone(current);
    tampered.ledger[0]!.summary = 'Edited outside the app';
    const badBundle = compareEvidenceBundleJson(JSON.stringify(baseline), JSON.stringify(tampered));
    expect(badBundle.ok).toBe(false);
    if (!badBundle.ok) {
      expect(badBundle.message).toContain('Current bundle failed integrity checks.');
      expect(badBundle.message).toContain('CONTENT_HASH_MISMATCH');
    }
  });
});
