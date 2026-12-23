import { createDefaultAdapters } from '@/lib/workbench/adapters';
import { runSecurityChecks } from '@/lib/workbench/check-runner';
import { loadControlPack } from '@/lib/workbench/control-pack';
import { recordEvidence, reviewEvidenceRecord } from '@/lib/workbench/evidence-ledger';
import { buildAuditReport } from '@/lib/workbench/report-builder';
import { loadSampleChecks, loadSampleTarget } from '@/lib/workbench/sample-target';
import type {
  AuditReport,
  CheckDefinition,
  CheckRun,
  ControlPack,
  EvidenceException,
  EvidenceRecord,
  TargetSnapshot,
} from '@/lib/workbench/types';

/** State for the public workbench demo. */
export interface SampleSession {
  /** Control pack in use. */
  pack: ControlPack;
  /** Check definitions in use. */
  checks: CheckDefinition[];
  /** Target snapshot assessed. */
  target: TargetSnapshot;
  /** Latest check runs. */
  runs: CheckRun[];
  /** Evidence ledger. */
  ledger: EvidenceRecord[];
  /** Exception register. */
  exceptions: EvidenceException[];
  /** Derived audit report. */
  report: AuditReport;
}

const PRE_ACCEPTED_CHECKS = new Set([
  'check-application-allowlist',
  'check-patch-applications',
  'check-office-macros',
  'check-user-hardening',
]);

/**
 * Build a ready-to-review demo session with accepted, unreviewed, and failed
 * evidence.
 *
 * @param timestamp - ISO timestamp for the demo data
 * @returns Demo session state
 */
export function createSampleSession(timestamp: string): SampleSession {
  const pack = loadControlPack('essential-eight-demo');
  const checks = loadSampleChecks();
  const target = loadSampleTarget();
  const runs = runSecurityChecks({
    checks,
    target,
    adapters: createDefaultAdapters(),
    runId: 'sample-session',
    observedAt: timestamp,
  });
  const recorded = recordEvidence({ runs, ledger: [], recordedAt: timestamp });
  const ledger = recorded.map((record) => {
    if (record.status !== 'pass' || !PRE_ACCEPTED_CHECKS.has(record.checkId)) return record;
    return reviewEvidenceRecord({
      record,
      decision: 'accepted',
      reviewer: 'Demo reviewer',
      note: 'Seeded review for the sample session.',
      reviewedAt: timestamp,
    });
  });
  const exceptions: EvidenceException[] = [];
  const report = buildAuditReport({
    pack,
    targetName: target.name,
    targetId: target.id,
    ledger,
    exceptions,
    generatedAt: timestamp,
  });

  return { pack, checks, target, runs, ledger, exceptions, report };
}
