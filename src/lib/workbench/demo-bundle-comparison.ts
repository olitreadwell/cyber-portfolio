import { buildDemoSignedBundle, DEMO_SAMPLE_TIMESTAMP } from '@/lib/workbench/demo-signed-bundle';
import { compareEvidenceBundles } from '@/lib/workbench/evidence-bundle-compare';
import { buildEvidenceBundle } from '@/lib/workbench/evidence-bundle';
import { recordEvidence, reviewEvidenceRecord } from '@/lib/workbench/evidence-ledger';
import { createEvidenceException } from '@/lib/workbench/exception-register';
import { buildAuditReport } from '@/lib/workbench/report-builder';
import { createSampleSession } from '@/lib/workbench/sample-session';
import type { BundleComparison, CheckRun, EvidenceBundle } from '@/lib/workbench/types';

const DEMO_CURRENT_EVIDENCE_AT = '2026-12-24T00:00:00.000Z';
const DEMO_CURRENT_REVIEW_AT = '2026-12-24T01:00:00.000Z';
const DEMO_CURRENT_BUNDLE_AT = '2026-12-24T02:00:00.000Z';

/**
 * Build the signed baseline and unsigned current demo bundles for comparison.
 *
 * @returns A deterministic baseline and current bundle pair
 */
export function buildDemoBundlePair(): { baseline: EvidenceBundle; current: EvidenceBundle } {
  const baseline = buildDemoSignedBundle();
  const session = createSampleSession(DEMO_SAMPLE_TIMESTAMP);
  const mfaRecord = session.ledger.find((record) => record.checkId === 'check-mfa');
  if (!mfaRecord) throw new Error('Demo ledger is missing the MFA evidence record.');
  const reviewedMfa = reviewEvidenceRecord({
    record: mfaRecord,
    decision: 'accepted',
    reviewer: 'Demo reviewer',
    note: 'MFA evidence reviewed.',
    reviewedAt: DEMO_CURRENT_REVIEW_AT,
  });
  const ledgerWithMfa = session.ledger.map((record) =>
    record.id === reviewedMfa.id ? reviewedMfa : record
  );
  const restoreRun: CheckRun = {
    id: 'demo-current:check-backup-restore',
    checkId: 'check-backup-restore',
    controlIds: ['e8-backups'],
    targetId: session.target.id,
    status: 'manual',
    summary: 'Backup restore test completed',
    detail: 'Restore test passed on 2026-12-24.',
    source: 'manual:backup-restore',
    observedAt: DEMO_CURRENT_EVIDENCE_AT,
    durationMs: 0,
  };
  const [newRecord] = recordEvidence({
    runs: [restoreRun],
    ledger: ledgerWithMfa,
    recordedAt: DEMO_CURRENT_REVIEW_AT,
  });
  if (!newRecord) throw new Error('Demo restore evidence was not recorded.');
  const acceptedRestore = reviewEvidenceRecord({
    record: newRecord,
    decision: 'accepted',
    reviewer: 'Demo reviewer',
    note: 'Restore evidence reviewed.',
    reviewedAt: DEMO_CURRENT_REVIEW_AT,
  });
  const ledger = [...ledgerWithMfa, acceptedRestore];
  const exceptions = [
    createEvidenceException({
      id: 'demo-exception-os-patch',
      controlId: 'e8-patch-operating-systems',
      reason: 'Vendor patch is delayed.',
      owner: 'Demo owner',
      createdAt: DEMO_CURRENT_REVIEW_AT,
      expiresAt: '2027-01-15T23:59:59.000Z',
    }),
  ];
  const report = buildAuditReport({
    pack: session.pack,
    targetName: session.target.name,
    targetId: session.target.id,
    ledger,
    exceptions,
    generatedAt: DEMO_CURRENT_BUNDLE_AT,
  });
  const current = buildEvidenceBundle({
    session: { ...session, ledger, exceptions, report },
    generatedAt: DEMO_CURRENT_BUNDLE_AT,
  });
  return { baseline, current };
}

/**
 * Build the deterministic demo drift comparison shown on the public page.
 *
 * @returns Comparison of the signed baseline and unsigned current demo bundles
 */
export function buildDemoBundleComparison(): BundleComparison {
  const { baseline, current } = buildDemoBundlePair();
  return compareEvidenceBundles(baseline, current);
}
