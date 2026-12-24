import { hashCanonicalJson } from '@/lib/workbench/canonical-hash';
import { verifyBundleSignature } from '@/lib/workbench/bundle-signature';
import { hashBundlePayload } from '@/lib/workbench/evidence-bundle';
import { hashEvidencePayload } from '@/lib/workbench/evidence-ledger';
import { buildAuditReport } from '@/lib/workbench/report-builder';
import type {
  EvidenceBundle,
  EvidencePayload,
  EvidenceRecord,
  SignatureAuthenticity,
  TrustedSigningKey,
  VerificationCheck,
  VerificationIssue,
  VerificationIssueCode,
  VerificationResult,
  VerificationSeverity,
} from '@/lib/workbench/types';

/** Largest JSON text the verifier accepts. */
export const MAX_BUNDLE_BYTES = 2 * 1024 * 1024;

/** Options for signature-aware bundle verification. */
export interface VerifyEvidenceBundleOptions {
  /** Public keys the verifier accepts for bundle signatures. */
  trustStore?: TrustedSigningKey[];
  /** Reject bundles that do not carry a signature. */
  requireSignature?: boolean;
  /** ISO timestamp used for revocation checks. Defaults to the current time. */
  now?: string;
}

const CHECK_DEFINITIONS: Array<{
  id: string;
  label: string;
  codes: VerificationIssueCode[];
}> = [
  { id: 'shape', label: 'Bundle shape', codes: ['INVALID_BUNDLE_SHAPE'] },
  { id: 'manifest', label: 'Manifest shape', codes: ['INVALID_MANIFEST'] },
  {
    id: 'record-hashes',
    label: 'Evidence content hashes',
    codes: ['CONTENT_HASH_MISMATCH', 'INVALID_EVIDENCE_RECORD'],
  },
  {
    id: 'record-digests',
    label: 'Record manifest digests',
    codes: ['RECORD_DIGEST_MISMATCH', 'RECORD_DIGEST_COUNT_MISMATCH'],
  },
  {
    id: 'exceptions-digest',
    label: 'Exception digest',
    codes: ['EXCEPTIONS_DIGEST_MISMATCH', 'INVALID_EXCEPTION'],
  },
  {
    id: 'report-digest',
    label: 'Report digest',
    codes: ['REPORT_DIGEST_MISMATCH', 'INVALID_REPORT'],
  },
  {
    id: 'report-derivation',
    label: 'Report derived from ledger',
    codes: ['REPORT_DERIVATION_MISMATCH'],
  },
  { id: 'bundle-digest', label: 'Bundle digest', codes: ['BUNDLE_DIGEST_MISMATCH'] },
  {
    id: 'references',
    label: 'Control and target references',
    codes: ['UNKNOWN_CONTROL_REFERENCE', 'TARGET_MISMATCH'],
  },
  {
    id: 'unique-ids',
    label: 'Unique identifiers',
    codes: ['DUPLICATE_EVIDENCE_ID', 'DUPLICATE_CHECK_RUN_ID', 'DUPLICATE_EXCEPTION_ID'],
  },
  {
    id: 'signature',
    label: 'Bundle signature',
    codes: [
      'SIGNATURE_MISSING',
      'INVALID_SIGNATURE',
      'SIGNATURE_INVALID',
      'SIGNATURE_KEY_UNTRUSTED',
      'SIGNATURE_KEY_REVOKED',
      'SIGNATURE_KEY_EXPIRED',
      'SIGNATURE_KEY_NOT_YET_VALID',
      'INVALID_TRUST_STORE',
    ],
  },
];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isNullableString(value: unknown): value is string | null {
  return typeof value === 'string' || value === null;
}

function addIssue(
  issues: VerificationIssue[],
  code: VerificationIssueCode,
  severity: VerificationSeverity,
  path: string,
  message: string
): void {
  issues.push({ code, severity, path, message });
}

function makeResult(
  bundleId: string | null,
  summary: { evidenceRecords: number; exceptions: number; controls: number },
  checks: VerificationCheck[],
  issues: VerificationIssue[],
  authenticity: SignatureAuthenticity
): VerificationResult {
  return {
    status: issues.length === 0 ? 'valid' : 'invalid',
    bundleId,
    authenticity,
    summary: {
      ...summary,
      issues: issues.length,
      criticalIssues: issues.filter((issue) => issue.severity === 'critical').length,
    },
    checks,
    issues,
  };
}

function buildChecks(issues: VerificationIssue[], signatureDetail?: string): VerificationCheck[] {
  return CHECK_DEFINITIONS.map((definition) => {
    const count = issues.filter((issue) => definition.codes.includes(issue.code)).length;
    const passedDetail =
      definition.id === 'signature' && signatureDetail ? signatureDetail : 'Passed.';
    return {
      id: definition.id,
      label: definition.label,
      passed: count === 0,
      detail: count === 0 ? passedDetail : `${count} issue${count === 1 ? '' : 's'} found.`,
    };
  });
}

function isValidEvidenceRecordShape(value: unknown): value is EvidenceRecord {
  if (!isPlainObject(value)) return false;
  const reviewState = value.reviewState;
  return (
    value.schemaVersion === 1 &&
    isString(value.id) &&
    isString(value.checkRunId) &&
    isString(value.checkId) &&
    Array.isArray(value.controlIds) &&
    value.controlIds.every(isString) &&
    isString(value.targetId) &&
    ['pass', 'fail', 'manual', 'error'].includes(String(value.status)) &&
    isString(value.summary) &&
    isString(value.detail) &&
    isString(value.source) &&
    isString(value.observedAt) &&
    isString(value.recordedAt) &&
    isString(value.contentHash) &&
    (reviewState === 'unreviewed' || reviewState === 'accepted' || reviewState === 'rejected') &&
    isNullableString(value.reviewer) &&
    isNullableString(value.reviewedAt) &&
    isNullableString(value.reviewNote)
  );
}

function isValidExceptionShape(value: unknown): boolean {
  if (!isPlainObject(value)) return false;
  return (
    isString(value.id) &&
    isString(value.controlId) &&
    isString(value.reason) &&
    isString(value.owner) &&
    isString(value.expiresAt) &&
    !Number.isNaN(Date.parse(value.expiresAt)) &&
    isString(value.createdAt) &&
    !Number.isNaN(Date.parse(value.createdAt)) &&
    isNullableString(value.closedAt) &&
    (value.closedAt === null || !Number.isNaN(Date.parse(value.closedAt)))
  );
}

function isValidReportShape(value: unknown): boolean {
  if (!isPlainObject(value)) return false;
  return (
    isString(value.generatedAt) &&
    !Number.isNaN(Date.parse(value.generatedAt)) &&
    isString(value.packName) &&
    isString(value.packVersion) &&
    isString(value.targetName) &&
    isString(value.targetId) &&
    Array.isArray(value.controls) &&
    isPlainObject(value.summary) &&
    typeof value.coverage === 'number'
  );
}

function isValidManifestShape(value: unknown): value is EvidenceBundle['manifest'] {
  if (!isPlainObject(value)) return false;
  return (
    value.algorithm === 'sha256' &&
    Array.isArray(value.recordDigests) &&
    value.recordDigests.every(
      (item) => isPlainObject(item) && isString(item.id) && isString(item.digest)
    ) &&
    isString(value.exceptionsDigest) &&
    isString(value.reportDigest) &&
    isString(value.bundleDigest)
  );
}

function isValidPackShape(value: unknown): boolean {
  if (!isPlainObject(value) || !Array.isArray(value.controls)) return false;
  if (!isString(value.id) || !isString(value.name) || !isString(value.version)) return false;
  if (!isString(value.framework)) return false;
  return value.controls.every(
    (control) =>
      isPlainObject(control) &&
      isString(control.id) &&
      isString(control.framework) &&
      isString(control.title) &&
      isString(control.outcome) &&
      isString(control.evidenceExpectation)
  );
}

function isValidTargetShape(value: unknown): boolean {
  return (
    isPlainObject(value) && isString(value.id) && isString(value.name) && isString(value.capturedAt)
  );
}

function invalidResult(
  bundleId: string | null,
  issue: VerificationIssue,
  counts = { evidenceRecords: 0, exceptions: 0, controls: 0 },
  authenticity: SignatureAuthenticity = 'unsigned'
): VerificationResult {
  return makeResult(
    bundleId,
    counts,
    [{ id: 'shape', label: 'Bundle shape', passed: false, detail: issue.message }],
    [issue],
    authenticity
  );
}

function hasSignatureValue(input: unknown): boolean {
  return isPlainObject(input) && input.signature !== undefined && input.signature !== null;
}

/**
 * Verify an evidence bundle without trusting its stored digests or report.
 *
 * @param input - Parsed bundle candidate
 * @returns Structured verification result
 */
export function verifyEvidenceBundle(
  input: unknown,
  options: VerifyEvidenceBundleOptions = {}
): VerificationResult {
  const earlyAuthenticity: SignatureAuthenticity = hasSignatureValue(input)
    ? 'invalid'
    : 'unsigned';
  if (!isPlainObject(input)) {
    return invalidResult(
      null,
      {
        code: 'INVALID_BUNDLE_SHAPE',
        severity: 'critical',
        path: '$',
        message: 'Bundle must be a JSON object.',
      },
      undefined,
      earlyAuthenticity
    );
  }

  const bundleId = isString(input.bundleId) ? input.bundleId : null;
  if (input.schemaVersion !== 1) {
    return invalidResult(
      bundleId,
      {
        code: 'UNSUPPORTED_SCHEMA_VERSION',
        severity: 'critical',
        path: '$.schemaVersion',
        message: 'Only evidence bundle schema version 1 is supported.',
      },
      undefined,
      earlyAuthenticity
    );
  }

  const shapeIssues: VerificationIssue[] = [];
  if (!isString(input.bundleId) || input.bundleId.length === 0) {
    addIssue(
      shapeIssues,
      'INVALID_BUNDLE_SHAPE',
      'critical',
      '$.bundleId',
      'Bundle id must be a non-empty string.'
    );
  }
  if (!isString(input.generatedAt) || Number.isNaN(Date.parse(input.generatedAt))) {
    addIssue(
      shapeIssues,
      'INVALID_BUNDLE_SHAPE',
      'critical',
      '$.generatedAt',
      'Bundle timestamp must be an ISO date string.'
    );
  }
  if (!isValidPackShape(input.pack)) {
    addIssue(
      shapeIssues,
      'INVALID_BUNDLE_SHAPE',
      'critical',
      '$.pack',
      'Control pack is missing required fields or controls.'
    );
  }
  if (!isValidTargetShape(input.target)) {
    addIssue(
      shapeIssues,
      'INVALID_BUNDLE_SHAPE',
      'critical',
      '$.target',
      'Target summary is missing required fields.'
    );
  }
  if (!Array.isArray(input.ledger)) {
    addIssue(
      shapeIssues,
      'INVALID_BUNDLE_SHAPE',
      'critical',
      '$.ledger',
      'Ledger must be an array.'
    );
  }
  if (!Array.isArray(input.exceptions)) {
    addIssue(
      shapeIssues,
      'INVALID_BUNDLE_SHAPE',
      'critical',
      '$.exceptions',
      'Exceptions must be an array.'
    );
  }
  if (!isPlainObject(input.report)) {
    addIssue(
      shapeIssues,
      'INVALID_BUNDLE_SHAPE',
      'critical',
      '$.report',
      'Report must be an object.'
    );
  }
  if (!isPlainObject(input.manifest)) {
    addIssue(
      shapeIssues,
      'INVALID_BUNDLE_SHAPE',
      'critical',
      '$.manifest',
      'Manifest must be an object.'
    );
  }

  if (shapeIssues.length > 0) {
    return makeResult(
      bundleId,
      { evidenceRecords: 0, exceptions: 0, controls: 0 },
      buildChecks(shapeIssues),
      shapeIssues,
      earlyAuthenticity
    );
  }

  if (!isValidManifestShape(input.manifest)) {
    const issue: VerificationIssue = {
      code: 'INVALID_MANIFEST',
      severity: 'critical',
      path: '$.manifest',
      message: 'Manifest must use SHA-256 and include every required digest.',
    };
    return makeResult(
      bundleId,
      {
        evidenceRecords: Array.isArray(input.ledger) ? input.ledger.length : 0,
        exceptions: Array.isArray(input.exceptions) ? input.exceptions.length : 0,
        controls: 0,
      },
      buildChecks([issue]),
      [issue],
      earlyAuthenticity
    );
  }

  const bundle = input as unknown as EvidenceBundle;
  const issues: VerificationIssue[] = [];
  const knownControlIds = new Set(bundle.pack.controls.map((control) => control.id));
  const evidenceIds = new Set<string>();
  const checkRunIds = new Set<string>();
  const exceptionIds = new Set<string>();
  let recordsShapeValid = true;
  let exceptionsShapeValid = true;

  if (bundle.manifest.recordDigests.length !== bundle.ledger.length) {
    addIssue(
      issues,
      'RECORD_DIGEST_COUNT_MISMATCH',
      'high',
      '$.manifest.recordDigests',
      `Manifest has ${bundle.manifest.recordDigests.length} record digests for ${bundle.ledger.length} records.`
    );
  }

  bundle.ledger.forEach((candidate, index) => {
    const path = `$.ledger[${index}]`;
    if (!isValidEvidenceRecordShape(candidate)) {
      recordsShapeValid = false;
      addIssue(
        issues,
        'INVALID_EVIDENCE_RECORD',
        'high',
        path,
        'Evidence record is missing required fields or has the wrong type.'
      );
      return;
    }

    if (evidenceIds.has(candidate.id)) {
      addIssue(
        issues,
        'DUPLICATE_EVIDENCE_ID',
        'high',
        `${path}.id`,
        `Duplicate evidence id: ${candidate.id}.`
      );
    }
    evidenceIds.add(candidate.id);

    if (checkRunIds.has(candidate.checkRunId)) {
      addIssue(
        issues,
        'DUPLICATE_CHECK_RUN_ID',
        'high',
        `${path}.checkRunId`,
        `Duplicate check run id: ${candidate.checkRunId}.`
      );
    }
    checkRunIds.add(candidate.checkRunId);

    for (const controlId of candidate.controlIds) {
      if (!knownControlIds.has(controlId)) {
        addIssue(
          issues,
          'UNKNOWN_CONTROL_REFERENCE',
          'high',
          `${path}.controlIds`,
          `Evidence references unknown control: ${controlId}.`
        );
      }
    }

    if (candidate.targetId !== bundle.target.id) {
      addIssue(
        issues,
        'TARGET_MISMATCH',
        'high',
        `${path}.targetId`,
        `Evidence targets ${candidate.targetId}, but the bundle target is ${bundle.target.id}.`
      );
    }

    const payload: EvidencePayload = {
      schemaVersion: 1,
      checkRunId: candidate.checkRunId,
      checkId: candidate.checkId,
      controlIds: [...candidate.controlIds],
      targetId: candidate.targetId,
      status: candidate.status,
      summary: candidate.summary,
      detail: candidate.detail,
      source: candidate.source,
      observedAt: candidate.observedAt,
    };
    const expectedContentHash = hashEvidencePayload(payload);
    if (candidate.contentHash !== expectedContentHash) {
      addIssue(
        issues,
        'CONTENT_HASH_MISMATCH',
        'critical',
        `${path}.contentHash`,
        'Evidence content hash does not match the payload.'
      );
    }

    const expectedDigest = hashCanonicalJson(candidate);
    const manifestDigest = bundle.manifest.recordDigests[index];
    if (
      !manifestDigest ||
      manifestDigest.id !== candidate.id ||
      manifestDigest.digest !== expectedDigest
    ) {
      addIssue(
        issues,
        'RECORD_DIGEST_MISMATCH',
        'critical',
        path,
        'Full evidence record does not match its manifest digest.'
      );
    }
  });

  bundle.exceptions.forEach((candidate, index) => {
    const path = `$.exceptions[${index}]`;
    if (!isValidExceptionShape(candidate)) {
      exceptionsShapeValid = false;
      addIssue(
        issues,
        'INVALID_EXCEPTION',
        'high',
        path,
        'Exception is missing required fields or has the wrong type.'
      );
      return;
    }

    if (exceptionIds.has(candidate.id)) {
      addIssue(
        issues,
        'DUPLICATE_EXCEPTION_ID',
        'high',
        `${path}.id`,
        `Duplicate exception id: ${candidate.id}.`
      );
    }
    exceptionIds.add(candidate.id);

    if (!knownControlIds.has(candidate.controlId)) {
      addIssue(
        issues,
        'UNKNOWN_CONTROL_REFERENCE',
        'high',
        `${path}.controlId`,
        `Exception references unknown control: ${candidate.controlId}.`
      );
    }
  });

  if (hashCanonicalJson(bundle.exceptions) !== bundle.manifest.exceptionsDigest) {
    addIssue(
      issues,
      'EXCEPTIONS_DIGEST_MISMATCH',
      'high',
      '$.manifest.exceptionsDigest',
      'Exception register does not match the manifest digest.'
    );
  }

  const reportShapeValid = isValidReportShape(bundle.report);
  if (!reportShapeValid) {
    addIssue(
      issues,
      'INVALID_REPORT',
      'high',
      '$.report',
      'Report is missing required fields or has the wrong type.'
    );
  } else {
    if (hashCanonicalJson(bundle.report) !== bundle.manifest.reportDigest) {
      addIssue(
        issues,
        'REPORT_DIGEST_MISMATCH',
        'high',
        '$.manifest.reportDigest',
        'Report does not match the manifest digest.'
      );
    }

    if (recordsShapeValid && exceptionsShapeValid) {
      let derivedMatches = false;
      try {
        const derived = buildAuditReport({
          pack: bundle.pack,
          targetName: bundle.target.name,
          targetId: bundle.target.id,
          ledger: bundle.ledger,
          exceptions: bundle.exceptions,
          generatedAt: bundle.report.generatedAt,
        });
        derivedMatches = hashCanonicalJson(derived) === hashCanonicalJson(bundle.report);
      } catch {
        derivedMatches = false;
      }
      if (!derivedMatches) {
        addIssue(
          issues,
          'REPORT_DERIVATION_MISMATCH',
          'critical',
          '$.report',
          'Report cannot be derived from the bundled ledger and exceptions.'
        );
      }
    }
  }

  if (hashBundlePayload(bundle) !== bundle.manifest.bundleDigest) {
    addIssue(
      issues,
      'BUNDLE_DIGEST_MISMATCH',
      'critical',
      '$.manifest.bundleDigest',
      'Bundle payload does not match the manifest digest.'
    );
  }

  let authenticity: SignatureAuthenticity = 'unsigned';
  let signatureDetail = 'No signature supplied. Integrity checks only.';
  if (bundle.signature !== undefined && bundle.signature !== null) {
    const signatureResult = verifyBundleSignature({
      bundle,
      signature: bundle.signature,
      trustStore: options.trustStore ?? [],
      now: options.now,
    });
    authenticity = signatureResult.authenticity;
    issues.push(...signatureResult.issues);
    if (signatureResult.authenticity === 'signed' && signatureResult.signer) {
      signatureDetail = `Signed by ${signatureResult.signer.owner} (${signatureResult.signer.keyId}).`;
    }
  } else if (options.requireSignature) {
    addIssue(
      issues,
      'SIGNATURE_MISSING',
      'high',
      '$.signature',
      'A trusted signature is required, but the bundle is unsigned.'
    );
  }

  return makeResult(
    bundle.bundleId,
    {
      evidenceRecords: bundle.ledger.length,
      exceptions: bundle.exceptions.length,
      controls: bundle.pack.controls.length,
    },
    buildChecks(issues, signatureDetail),
    issues,
    authenticity
  );
}

/**
 * Parse and verify evidence bundle JSON.
 *
 * @param text - Raw JSON text
 * @returns Structured verification result
 */
export function verifyEvidenceBundleJson(
  text: string,
  options: VerifyEvidenceBundleOptions = {}
): VerificationResult {
  if (typeof text !== 'string') {
    return invalidResult(null, {
      code: 'INVALID_BUNDLE_SHAPE',
      severity: 'critical',
      path: '$',
      message: 'Bundle input must be JSON text.',
    });
  }
  if (text.length > MAX_BUNDLE_BYTES || new TextEncoder().encode(text).length > MAX_BUNDLE_BYTES) {
    return invalidResult(null, {
      code: 'INPUT_TOO_LARGE',
      severity: 'critical',
      path: '$',
      message: `Bundle JSON exceeds the ${MAX_BUNDLE_BYTES} byte limit.`,
    });
  }
  try {
    return verifyEvidenceBundle(JSON.parse(text) as unknown, options);
  } catch {
    return invalidResult(null, {
      code: 'INVALID_JSON',
      severity: 'critical',
      path: '$',
      message: 'Input is not valid JSON.',
    });
  }
}
