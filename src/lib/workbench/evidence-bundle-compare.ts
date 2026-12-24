import { canonicalJson } from '@/lib/workbench/canonical-hash';
import { getExceptionStatus } from '@/lib/workbench/exception-register';
import { MAX_BUNDLE_BYTES, verifyEvidenceBundle } from '@/lib/workbench/evidence-bundle-verifier';
import type {
  BundleComparison,
  BundleComparisonOutcome,
  BundleComparisonSummary,
  BundleComparisonWarning,
  BundleSnapshotSummary,
  ControlStatusChange,
  EvidenceBundle,
  EvidenceBundleSignature,
  EvidenceComparisonChange,
  EvidenceException,
  EvidenceRecord,
  ExceptionComparisonChange,
  ReviewComparisonChange,
} from '@/lib/workbench/types';

const EVIDENCE_FIELDS = [
  'checkRunId',
  'checkId',
  'controlIds',
  'targetId',
  'status',
  'summary',
  'detail',
  'source',
  'observedAt',
  'recordedAt',
  'contentHash',
  'reviewState',
  'reviewer',
  'reviewedAt',
  'reviewNote',
] as const;

const REVIEW_FIELDS = ['reviewState', 'reviewer', 'reviewedAt', 'reviewNote'] as const;

const EXCEPTION_FIELDS = [
  'controlId',
  'reason',
  'owner',
  'expiresAt',
  'createdAt',
  'closedAt',
] as const;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function changedFields<T extends object>(
  baseline: T,
  current: T,
  fields: readonly (keyof T & string)[]
): string[] {
  return fields.filter((field) => canonicalJson(baseline[field]) !== canonicalJson(current[field]));
}

function snapshotSummary(bundle: EvidenceBundle): BundleSnapshotSummary {
  return {
    bundleId: bundle.bundleId,
    generatedAt: bundle.generatedAt,
    targetId: bundle.target.id,
    targetName: bundle.target.name,
    packId: bundle.pack.id,
    packVersion: bundle.pack.version,
  };
}

function buildWarnings(
  baseline: EvidenceBundle,
  current: EvidenceBundle
): BundleComparisonWarning[] {
  const warnings: BundleComparisonWarning[] = [];
  if (baseline.target.id !== current.target.id) {
    warnings.push({
      code: 'TARGET_MISMATCH',
      severity: 'high',
      message: `Baseline target ${baseline.target.id} does not match current target ${current.target.id}.`,
    });
  }
  if (baseline.pack.id !== current.pack.id) {
    warnings.push({
      code: 'PACK_MISMATCH',
      severity: 'high',
      message: `Baseline pack ${baseline.pack.id} does not match current pack ${current.pack.id}.`,
    });
  }
  if (baseline.pack.version !== current.pack.version) {
    warnings.push({
      code: 'PACK_VERSION_MISMATCH',
      severity: 'medium',
      message: `Pack version changed from ${baseline.pack.version} to ${current.pack.version}.`,
    });
  }
  if (Date.parse(baseline.generatedAt) > Date.parse(current.generatedAt)) {
    warnings.push({
      code: 'BASELINE_AFTER_CURRENT',
      severity: 'medium',
      message: 'Baseline bundle was generated after the current bundle.',
    });
  }
  return warnings;
}

function compareControls(baseline: EvidenceBundle, current: EvidenceBundle): ControlStatusChange[] {
  const baselineRows = new Map(baseline.report.controls.map((row) => [row.control.id, row]));
  const currentRows = new Map(current.report.controls.map((row) => [row.control.id, row]));
  const controlIds = new Set<string>([
    ...baseline.pack.controls.map((control) => control.id),
    ...current.pack.controls.map((control) => control.id),
  ]);
  const changes: ControlStatusChange[] = [];
  for (const controlId of controlIds) {
    const before = baselineRows.get(controlId);
    const after = currentRows.get(controlId);
    const baselineStatus = before?.status ?? null;
    const currentStatus = after?.status ?? null;
    if (baselineStatus === currentStatus) continue;
    changes.push({
      controlId,
      title: after?.control.title ?? before?.control.title ?? controlId,
      baselineStatus,
      currentStatus,
      baselineEvidenceCount: before?.evidenceCount ?? 0,
      currentEvidenceCount: after?.evidenceCount ?? 0,
    });
  }
  return changes;
}

function compareEvidence(
  baseline: EvidenceBundle,
  current: EvidenceBundle
): {
  evidenceChanges: EvidenceComparisonChange[];
  reviewChanges: ReviewComparisonChange[];
} {
  const baselineById = new Map(baseline.ledger.map((record) => [record.id, record]));
  const currentById = new Map(current.ledger.map((record) => [record.id, record]));
  const evidenceChanges: EvidenceComparisonChange[] = [];
  const reviewChanges: ReviewComparisonChange[] = [];

  for (const before of baseline.ledger) {
    const after = currentById.get(before.id);
    if (!after) {
      evidenceChanges.push({
        recordId: before.id,
        kind: 'removed',
        checkId: before.checkId,
        controlIds: [...before.controlIds],
        changedFields: [],
      });
      continue;
    }
    if (canonicalJson(before) === canonicalJson(after)) continue;
    const fields = changedFields<EvidenceRecord>(before, after, EVIDENCE_FIELDS);
    evidenceChanges.push({
      recordId: before.id,
      kind: 'modified',
      checkId: after.checkId,
      controlIds: [...after.controlIds],
      changedFields: fields,
    });
    const reviewFields = fields.filter((field) =>
      (REVIEW_FIELDS as readonly string[]).includes(field)
    );
    if (reviewFields.length > 0) {
      reviewChanges.push({
        recordId: before.id,
        controlIds: [...after.controlIds],
        baselineReviewState: before.reviewState,
        currentReviewState: after.reviewState,
        baselineReviewer: before.reviewer,
        currentReviewer: after.reviewer,
        changedFields: reviewFields,
      });
    }
  }

  for (const after of current.ledger) {
    if (baselineById.has(after.id)) continue;
    evidenceChanges.push({
      recordId: after.id,
      kind: 'added',
      checkId: after.checkId,
      controlIds: [...after.controlIds],
      changedFields: [],
    });
  }

  return { evidenceChanges, reviewChanges };
}

function exceptionChange(
  before: EvidenceException | undefined,
  after: EvidenceException | undefined,
  baselineAt: string,
  currentAt: string
): ExceptionComparisonChange {
  if (!before && after) {
    return {
      exceptionId: after.id,
      controlId: after.controlId,
      kind: 'added',
      baselineStatus: null,
      currentStatus: getExceptionStatus(after, currentAt),
      changedFields: [],
      owner: after.owner,
      expiresAt: after.expiresAt,
    };
  }
  if (before && !after) {
    return {
      exceptionId: before.id,
      controlId: before.controlId,
      kind: 'removed',
      baselineStatus: getExceptionStatus(before, baselineAt),
      currentStatus: null,
      changedFields: [],
      owner: before.owner,
      expiresAt: before.expiresAt,
    };
  }
  if (!before || !after) {
    throw new Error('Exception comparison requires at least one exception.');
  }
  const fields = changedFields<EvidenceException>(before, after, EXCEPTION_FIELDS);
  const baselineStatus = getExceptionStatus(before, baselineAt);
  const currentStatus = getExceptionStatus(after, currentAt);
  if (baselineStatus !== currentStatus) fields.push('status');
  return {
    exceptionId: after.id,
    controlId: after.controlId,
    kind: 'modified',
    baselineStatus,
    currentStatus,
    changedFields: fields,
    owner: after.owner,
    expiresAt: after.expiresAt,
  };
}

function compareExceptions(
  baseline: EvidenceBundle,
  current: EvidenceBundle
): ExceptionComparisonChange[] {
  const baselineById = new Map(baseline.exceptions.map((item) => [item.id, item]));
  const currentById = new Map(current.exceptions.map((item) => [item.id, item]));
  const exceptionIds = new Set<string>([...baselineById.keys(), ...currentById.keys()]);
  const changes: ExceptionComparisonChange[] = [];
  for (const exceptionId of exceptionIds) {
    const before = baselineById.get(exceptionId);
    const after = currentById.get(exceptionId);
    const unchanged =
      before &&
      after &&
      canonicalJson(before) === canonicalJson(after) &&
      getExceptionStatus(before, baseline.generatedAt) ===
        getExceptionStatus(after, current.generatedAt);
    if (unchanged) continue;
    changes.push(exceptionChange(before, after, baseline.generatedAt, current.generatedAt));
  }
  return changes;
}

function summarize(
  controlChanges: ControlStatusChange[],
  evidenceChanges: EvidenceComparisonChange[],
  reviewChanges: ReviewComparisonChange[],
  exceptionChanges: ExceptionComparisonChange[]
): BundleComparisonSummary {
  return {
    addedEvidence: evidenceChanges.filter((item) => item.kind === 'added').length,
    removedEvidence: evidenceChanges.filter((item) => item.kind === 'removed').length,
    modifiedEvidence: evidenceChanges.filter((item) => item.kind === 'modified').length,
    reviewChanges: reviewChanges.length,
    addedExceptions: exceptionChanges.filter((item) => item.kind === 'added').length,
    removedExceptions: exceptionChanges.filter((item) => item.kind === 'removed').length,
    modifiedExceptions: exceptionChanges.filter((item) => item.kind === 'modified').length,
    controlChanges: controlChanges.length,
  };
}

/**
 * Compare two verified evidence bundles and derive assurance drift.
 *
 * Comparison matches evidence and exceptions by stable identifiers. Exception
 * status is derived at each bundle's own generation time. Signature metadata is
 * compared for key changes, but trust is left to the verifier and its trust store.
 *
 * @param baseline - Earlier verified bundle
 * @param current - Later verified bundle
 * @returns Structured drift report
 */
export function compareEvidenceBundles(
  baseline: EvidenceBundle,
  current: EvidenceBundle
): BundleComparison {
  const warnings = buildWarnings(baseline, current);
  const controlChanges = compareControls(baseline, current);
  const { evidenceChanges, reviewChanges } = compareEvidence(baseline, current);
  const exceptionChanges = compareExceptions(baseline, current);
  const summary = summarize(controlChanges, evidenceChanges, reviewChanges, exceptionChanges);
  const baselineSignature = baseline.signature;
  const currentSignature = current.signature;
  const keyChanged =
    Boolean(baselineSignature) !== Boolean(currentSignature) ||
    baselineSignature?.keyId !== currentSignature?.keyId;
  const changed =
    controlChanges.length > 0 ||
    evidenceChanges.length > 0 ||
    reviewChanges.length > 0 ||
    exceptionChanges.length > 0 ||
    keyChanged;

  return {
    status: changed ? 'changed' : 'unchanged',
    comparable: !warnings.some((warning) => warning.severity === 'high'),
    baseline: snapshotSummary(baseline),
    current: snapshotSummary(current),
    coverage: {
      baseline: baseline.report.coverage,
      current: current.report.coverage,
      delta: current.report.coverage - baseline.report.coverage,
    },
    signature: {
      baseline: {
        signed: Boolean(baselineSignature),
        algorithm: baselineSignature?.algorithm ?? null,
        keyId: baselineSignature?.keyId ?? null,
        signedAt: baselineSignature?.signedAt ?? null,
      },
      current: {
        signed: Boolean(currentSignature),
        algorithm: currentSignature?.algorithm ?? null,
        keyId: currentSignature?.keyId ?? null,
        signedAt: currentSignature?.signedAt ?? null,
      },
      keyChanged,
    },
    warnings,
    summary,
    controlChanges,
    evidenceChanges,
    reviewChanges,
    exceptionChanges,
  };
}

function parseBundleForComparison(
  text: string,
  label: 'Baseline' | 'Current'
): { ok: true; bundle: EvidenceBundle } | { ok: false; message: string } {
  if (new TextEncoder().encode(text).length > MAX_BUNDLE_BYTES) {
    return {
      ok: false,
      message: `${label} bundle is larger than ${MAX_BUNDLE_BYTES} bytes.`,
    };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, message: `${label} bundle is not valid JSON.` };
  }
  if (!isPlainObject(parsed)) {
    return { ok: false, message: `${label} bundle must be a JSON object.` };
  }
  let signature: EvidenceBundleSignature | undefined;
  if (parsed.signature !== undefined && parsed.signature !== null) {
    const candidate = parsed.signature;
    if (
      !isPlainObject(candidate) ||
      candidate.algorithm !== 'ed25519' ||
      typeof candidate.keyId !== 'string' ||
      typeof candidate.signedAt !== 'string' ||
      typeof candidate.signature !== 'string'
    ) {
      return { ok: false, message: `${label} bundle has malformed signature metadata.` };
    }
    signature = candidate as unknown as EvidenceBundleSignature;
  }
  const unsigned = { ...parsed };
  delete unsigned.signature;
  const verification = verifyEvidenceBundle(unsigned);
  if (verification.status !== 'valid') {
    const issues = verification.issues
      .map((issue) => `- ${issue.code} at ${issue.path}: ${issue.message}`)
      .join('\n');
    return {
      ok: false,
      message: `${label} bundle failed integrity checks.\n\n${issues}`,
    };
  }
  const bundle = {
    ...unsigned,
    ...(signature ? { signature } : {}),
  } as unknown as EvidenceBundle;
  return { ok: true, bundle };
}

/**
 * Parse two bundle JSON strings, verify payload integrity, and compare them.
 *
 * Signatures are preserved for metadata comparison but are not trusted here.
 *
 * @param baselineText - Baseline bundle JSON text
 * @param currentText - Current bundle JSON text
 * @returns Comparison result or a readable integrity failure
 */
export function compareEvidenceBundleJson(
  baselineText: string,
  currentText: string
): BundleComparisonOutcome {
  const baseline = parseBundleForComparison(baselineText, 'Baseline');
  if (!baseline.ok) return baseline;
  const current = parseBundleForComparison(currentText, 'Current');
  if (!current.ok) return current;
  return {
    ok: true,
    comparison: compareEvidenceBundles(baseline.bundle, current.bundle),
  };
}
