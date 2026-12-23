import { hashCanonicalJson } from '@/lib/workbench/canonical-hash';
import { buildAuditReport } from '@/lib/workbench/report-builder';
import type { SampleSession } from '@/lib/workbench/sample-session';
import type { EvidenceBundle } from '@/lib/workbench/types';

type BundlePayload = Omit<EvidenceBundle, 'manifest'>;

/** Input for building a verifiable evidence bundle. */
export interface BuildEvidenceBundleInput {
  /** Workbench session to package. */
  session: SampleSession;
  /** ISO timestamp for the bundle and derived report. */
  generatedAt: string;
}

/**
 * Hash the bundle payload without its manifest.
 *
 * @param bundle - Evidence bundle or payload without a manifest
 * @returns Lowercase SHA-256 hex digest
 */
export function hashBundlePayload(bundle: BundlePayload | EvidenceBundle): string {
  const payload: BundlePayload = {
    schemaVersion: bundle.schemaVersion,
    bundleId: bundle.bundleId,
    generatedAt: bundle.generatedAt,
    pack: bundle.pack,
    target: bundle.target,
    ledger: bundle.ledger,
    exceptions: bundle.exceptions,
    report: bundle.report,
  };
  return hashCanonicalJson(payload);
}

/**
 * Build a versioned evidence bundle and manifest from a workbench session.
 *
 * @param input - Session and generation timestamp
 * @returns Bundle with recomputable integrity digests
 */
export function buildEvidenceBundle(input: BuildEvidenceBundleInput): EvidenceBundle {
  const ledger = structuredClone(input.session.ledger);
  const exceptions = structuredClone(input.session.exceptions);
  const report = buildAuditReport({
    pack: input.session.pack,
    targetName: input.session.target.name,
    targetId: input.session.target.id,
    ledger,
    exceptions,
    generatedAt: input.generatedAt,
  });
  const payload: BundlePayload = {
    schemaVersion: 1,
    bundleId: `bundle:${input.session.target.id}:${input.generatedAt}`,
    generatedAt: input.generatedAt,
    pack: structuredClone(input.session.pack),
    target: {
      id: input.session.target.id,
      name: input.session.target.name,
      capturedAt: input.session.target.capturedAt,
    },
    ledger,
    exceptions,
    report,
  };

  return {
    ...payload,
    manifest: {
      algorithm: 'sha256',
      recordDigests: ledger.map((record) => ({
        id: record.id,
        digest: hashCanonicalJson(record),
      })),
      exceptionsDigest: hashCanonicalJson(exceptions),
      reportDigest: hashCanonicalJson(report),
      bundleDigest: hashBundlePayload(payload),
    },
  };
}
