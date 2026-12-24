/** Supported control frameworks in the first portfolio slice. */
export const CONTROL_FRAMEWORKS = ['essential-eight', 'iso-27001', 'nz-minimum'] as const;

/** A frame of reference for a control pack. */
export type ControlFramework = (typeof CONTROL_FRAMEWORKS)[number];

/** One requirement in a control pack. */
export interface ControlDefinition {
  /** Stable control identifier. */
  id: string;
  /** Framework that owns the control. */
  framework: ControlFramework;
  /** Short control name. */
  title: string;
  /** Security outcome the control is meant to achieve. */
  outcome: string;
  /** Evidence a reviewer expects to see. */
  evidenceExpectation: string;
  /** Public reference for the control when one exists. */
  reference?: string;
}

/** A versioned set of controls for one framework. */
export interface ControlPack {
  /** Stable pack identifier. */
  id: string;
  /** Human-readable pack name. */
  name: string;
  /** Pack version. */
  version: string;
  /** Framework the pack belongs to. */
  framework: ControlFramework;
  /** Controls in the pack. */
  controls: ControlDefinition[];
}

/** Whether a check runs by itself or needs a human attestation. */
export type CheckMode = 'automated' | 'manual';

/** A procedure that produces evidence for one or more controls. */
export interface CheckDefinition {
  /** Stable check identifier. */
  id: string;
  /** Controls this check provides evidence for. */
  controlIds: string[];
  /** Short check name. */
  title: string;
  /** Whether the check is automated or manual. */
  mode: CheckMode;
  /** Adapter that knows how to execute the check. */
  adapterId: string;
  /** What the check looks for. */
  description: string;
}

/** A point-in-time snapshot of the system being assessed. */
export interface TargetSnapshot {
  /** Stable target identifier. */
  id: string;
  /** Human-readable target name. */
  name: string;
  /** ISO timestamp when the snapshot was captured. */
  capturedAt: string;
  /** File contents keyed by relative path. */
  files: Record<string, string>;
  /** Simple target settings used by sample checks. */
  settings: Record<string, string | number | boolean | null>;
}

/** What an adapter observed. */
export interface CheckObservation {
  /** Observation status before the runner finalizes the run. */
  status: 'pass' | 'fail' | 'manual';
  /** One-line result. */
  summary: string;
  /** Detail a reviewer can inspect. */
  detail: string;
  /** Where the observation came from. */
  source: string;
}

/** Final status for a check run. */
export type CheckStatus = CheckObservation['status'] | 'error';

/** One execution of a check against a target. */
export interface CheckRun {
  /** Stable run identifier. */
  id: string;
  /** Check that ran. */
  checkId: string;
  /** Controls the run provides evidence for. */
  controlIds: string[];
  /** Target the run assessed. */
  targetId: string;
  /** Final run status. */
  status: CheckStatus;
  /** One-line result. */
  summary: string;
  /** Detail a reviewer can inspect. */
  detail: string;
  /** Where the observation came from. */
  source: string;
  /** ISO timestamp for the run. */
  observedAt: string;
  /** Wall-clock duration in milliseconds. */
  durationMs: number;
}

/** Adapter contract for a check. */
export interface CheckAdapter {
  /** Stable adapter identifier. */
  adapterId: string;
  /** Execute the check against a target snapshot. */
  run: (input: { check: CheckDefinition; target: TargetSnapshot }) => CheckObservation;
}

/** Append-only evidence payload before review fields are added. */
export interface EvidencePayload {
  /** Schema version for the evidence shape. */
  schemaVersion: 1;
  /** Check run that produced this evidence. */
  checkRunId: string;
  /** Check that produced this evidence. */
  checkId: string;
  /** Controls this evidence supports. */
  controlIds: string[];
  /** Target assessed. */
  targetId: string;
  /** Result of the check run. */
  status: CheckStatus;
  /** One-line result. */
  summary: string;
  /** Detail a reviewer can inspect. */
  detail: string;
  /** Source of the observation. */
  source: string;
  /** ISO timestamp for the observation. */
  observedAt: string;
}

/** Human review state for an evidence record. */
export type ReviewState = 'unreviewed' | 'accepted' | 'rejected';

/** An immutable evidence record with a content hash and review state. */
export interface EvidenceRecord extends EvidencePayload {
  /** Stable evidence identifier. */
  id: string;
  /** ISO timestamp when the evidence was recorded in the ledger. */
  recordedAt: string;
  /** SHA-256 hash of the canonical evidence payload. */
  contentHash: string;
  /** Current review state. */
  reviewState: ReviewState;
  /** Reviewer who accepted or rejected the record. */
  reviewer: string | null;
  /** ISO timestamp for the review. */
  reviewedAt: string | null;
  /** Reviewer note. */
  reviewNote: string | null;
}

/** Decision a reviewer can make on an evidence record. */
export type ReviewDecision = 'accepted' | 'rejected';

/** A time-boxed accepted gap for one control. */
export interface EvidenceException {
  /** Stable exception identifier. */
  id: string;
  /** Control the exception covers. */
  controlId: string;
  /** Why the gap is accepted. */
  reason: string;
  /** Person accountable for closing the gap. */
  owner: string;
  /** ISO timestamp when the exception stops being valid. */
  expiresAt: string;
  /** ISO timestamp when the exception was recorded. */
  createdAt: string;
  /** ISO timestamp when the exception was closed early. */
  closedAt: string | null;
}

/** Derived status for an exception at a given time. */
export type ExceptionStatus = 'open' | 'expired' | 'closed';

/** Derived control status in an audit report. */
export type ControlStatus =
  'pass' | 'manual' | 'needs-review' | 'fail' | 'error' | 'exception' | 'not-tested';

/** One control row in an audit report. */
export interface AuditControlRow {
  /** Control being reported. */
  control: ControlDefinition;
  /** Derived status for the control. */
  status: ControlStatus;
  /** Number of evidence records for the control. */
  evidenceCount: number;
  /** Latest evidence record when one exists. */
  latestEvidence: EvidenceRecord | null;
  /** Open exception covering the control when one exists. */
  openException: EvidenceException | null;
}

/** Audit-ready report built from a pack, evidence ledger, and exceptions. */
export interface AuditReport {
  /** ISO timestamp for report generation. */
  generatedAt: string;
  /** Pack name. */
  packName: string;
  /** Pack version. */
  packVersion: string;
  /** Target name. */
  targetName: string;
  /** Target identifier. */
  targetId: string;
  /** Control rows in pack order. */
  controls: AuditControlRow[];
  /** Counts by derived status. */
  summary: Record<ControlStatus, number>;
  /** Share of controls with accepted evidence, from 0 to 1. */
  coverage: number;
}

/** Target fields kept in an exported evidence bundle. */
export interface EvidenceBundleTarget {
  /** Stable target identifier. */
  id: string;
  /** Human-readable target name. */
  name: string;
  /** ISO timestamp when the target snapshot was captured. */
  capturedAt: string;
}

/** One record digest in a bundle manifest. */
export interface EvidenceBundleRecordDigest {
  /** Evidence identifier the digest covers. */
  id: string;
  /** SHA-256 digest of the full evidence record. */
  digest: string;
}

/** Integrity manifest for an evidence bundle. */
export interface EvidenceBundleManifest {
  /** Hash algorithm used by every digest in the manifest. */
  algorithm: 'sha256';
  /** Full-record digests in ledger order. */
  recordDigests: EvidenceBundleRecordDigest[];
  /** Digest of the exception register. */
  exceptionsDigest: string;
  /** Digest of the derived audit report. */
  reportDigest: string;
  /** Digest of the bundle payload without the manifest. */
  bundleDigest: string;
}

/** Optional detached signature over an evidence bundle. */
export interface EvidenceBundleSignature {
  /** Signature algorithm. Only Ed25519 is supported. */
  algorithm: 'ed25519';
  /** Identifier of the signing key in the verifier's trust store. */
  keyId: string;
  /** ISO timestamp when the signature was produced. */
  signedAt: string;
  /** Lowercase hex Ed25519 signature over the canonical signing payload. */
  signature: string;
}

/** Public key record accepted by the verifier. */
export interface TrustedSigningKey {
  /** Stable key identifier referenced by bundle signatures. */
  keyId: string;
  /** Signature algorithm this key verifies. */
  algorithm: 'ed25519';
  /** Lowercase hex Ed25519 public key (32 bytes). */
  publicKey: string;
  /** Team or person the reviewer trusts to hold the private key. */
  owner: string;
  /** ISO timestamp when the key became valid for signing. */
  validFrom: string;
  /** ISO timestamp when the key stops being valid for signing. */
  validTo: string;
  /** ISO timestamp when the key was revoked, or null while active. */
  revokedAt?: string | null;
}

/** Versioned audit package produced by the workbench. */
export interface EvidenceBundle {
  /** Schema version for the bundle shape. */
  schemaVersion: 1;
  /** Stable bundle identifier. */
  bundleId: string;
  /** ISO timestamp when the bundle was generated. */
  generatedAt: string;
  /** Control pack used to derive the report. */
  pack: ControlPack;
  /** Target summary without snapshot file contents. */
  target: EvidenceBundleTarget;
  /** Evidence ledger. */
  ledger: EvidenceRecord[];
  /** Exception register. */
  exceptions: EvidenceException[];
  /** Audit report derived from the ledger and exceptions. */
  report: AuditReport;
  /** Integrity manifest for the bundle. */
  manifest: EvidenceBundleManifest;
  /** Optional detached signature for authenticity checks. */
  signature?: EvidenceBundleSignature;
}

/** Severity for one verification issue. */
export type VerificationSeverity = 'critical' | 'high' | 'medium';

/** Authenticity state derived from an optional bundle signature. */
export type SignatureAuthenticity = 'signed' | 'unsigned' | 'untrusted' | 'invalid';

/** Machine-readable verification issue code. */
export type VerificationIssueCode =
  | 'INVALID_JSON'
  | 'INPUT_TOO_LARGE'
  | 'INVALID_BUNDLE_SHAPE'
  | 'UNSUPPORTED_SCHEMA_VERSION'
  | 'INVALID_MANIFEST'
  | 'INVALID_EVIDENCE_RECORD'
  | 'INVALID_EXCEPTION'
  | 'INVALID_REPORT'
  | 'DUPLICATE_EVIDENCE_ID'
  | 'DUPLICATE_CHECK_RUN_ID'
  | 'DUPLICATE_EXCEPTION_ID'
  | 'UNKNOWN_CONTROL_REFERENCE'
  | 'TARGET_MISMATCH'
  | 'CONTENT_HASH_MISMATCH'
  | 'RECORD_DIGEST_COUNT_MISMATCH'
  | 'RECORD_DIGEST_MISMATCH'
  | 'EXCEPTIONS_DIGEST_MISMATCH'
  | 'REPORT_DIGEST_MISMATCH'
  | 'REPORT_DERIVATION_MISMATCH'
  | 'BUNDLE_DIGEST_MISMATCH'
  | 'SIGNATURE_MISSING'
  | 'INVALID_SIGNATURE'
  | 'SIGNATURE_INVALID'
  | 'SIGNATURE_KEY_UNTRUSTED'
  | 'SIGNATURE_KEY_REVOKED'
  | 'SIGNATURE_KEY_EXPIRED'
  | 'SIGNATURE_KEY_NOT_YET_VALID'
  | 'INVALID_TRUST_STORE';

/** One problem found while verifying an evidence bundle. */
export interface VerificationIssue {
  /** Stable issue code. */
  code: VerificationIssueCode;
  /** How much the issue affects trust in the package. */
  severity: VerificationSeverity;
  /** JSON path to the affected field. */
  path: string;
  /** Plain-English explanation. */
  message: string;
}

/** One verification check row shown in the UI. */
export interface VerificationCheck {
  /** Stable check identifier. */
  id: string;
  /** Human-readable check name. */
  label: string;
  /** Whether the check found no issues. */
  passed: boolean;
  /** Short explanation of the result. */
  detail: string;
}

/** Counts shown with a verification result. */
export interface VerificationSummary {
  /** Number of evidence records inspected. */
  evidenceRecords: number;
  /** Number of exceptions inspected. */
  exceptions: number;
  /** Number of controls in the pack. */
  controls: number;
  /** Total number of issues. */
  issues: number;
  /** Number of critical issues. */
  criticalIssues: number;
}

/** Result of verifying one evidence bundle. */
export interface VerificationResult {
  /** Overall result. */
  status: 'valid' | 'invalid';
  /** Bundle identifier when one could be read. */
  bundleId: string | null;
  /** Whether a trusted signature authenticated the bundle. */
  authenticity: SignatureAuthenticity;
  /** Counts from the bundle and verification run. */
  summary: VerificationSummary;
  /** Per-check results in display order. */
  checks: VerificationCheck[];
  /** Issues found during verification. */
  issues: VerificationIssue[];
}

/** A warning that limits how much a bundle comparison can prove. */
export type BundleComparisonWarningCode =
  'TARGET_MISMATCH' | 'PACK_MISMATCH' | 'PACK_VERSION_MISMATCH' | 'BASELINE_AFTER_CURRENT';

/** One compatibility warning from a bundle comparison. */
export interface BundleComparisonWarning {
  /** Stable warning code. */
  code: BundleComparisonWarningCode;
  /** How much the warning affects interpretation of the comparison. */
  severity: 'high' | 'medium';
  /** Plain-English explanation. */
  message: string;
}

/** Identifying metadata for one side of a bundle comparison. */
export interface BundleSnapshotSummary {
  /** Bundle identifier. */
  bundleId: string;
  /** ISO timestamp when the bundle was generated. */
  generatedAt: string;
  /** Target identifier. */
  targetId: string;
  /** Target name. */
  targetName: string;
  /** Control pack identifier. */
  packId: string;
  /** Control pack version. */
  packVersion: string;
}

/** Coverage movement between two bundles. */
export interface BundleCoverageChange {
  /** Coverage share in the baseline bundle, from 0 to 1. */
  baseline: number;
  /** Coverage share in the current bundle, from 0 to 1. */
  current: number;
  /** Current coverage minus baseline coverage. */
  delta: number;
}

/** One control status change between two bundles. */
export interface ControlStatusChange {
  /** Control identifier. */
  controlId: string;
  /** Control title. */
  title: string;
  /** Derived status in the baseline bundle, or null when the control is absent. */
  baselineStatus: ControlStatus | null;
  /** Derived status in the current bundle, or null when the control is absent. */
  currentStatus: ControlStatus | null;
  /** Evidence count in the baseline bundle. */
  baselineEvidenceCount: number;
  /** Evidence count in the current bundle. */
  currentEvidenceCount: number;
}

/** One evidence record addition, removal, or modification. */
export interface EvidenceComparisonChange {
  /** Evidence identifier. */
  recordId: string;
  /** Whether the record was added, removed, or changed. */
  kind: 'added' | 'removed' | 'modified';
  /** Check that produced the record. */
  checkId: string;
  /** Controls the record supports. */
  controlIds: string[];
  /** Fields that differ when a record was modified. */
  changedFields: string[];
}

/** One human review change on an evidence record present in both bundles. */
export interface ReviewComparisonChange {
  /** Evidence identifier. */
  recordId: string;
  /** Controls the record supports. */
  controlIds: string[];
  /** Review state in the baseline bundle. */
  baselineReviewState: ReviewState;
  /** Review state in the current bundle. */
  currentReviewState: ReviewState;
  /** Reviewer in the baseline bundle. */
  baselineReviewer: string | null;
  /** Reviewer in the current bundle. */
  currentReviewer: string | null;
  /** Review fields that differ. */
  changedFields: string[];
}

/** One exception addition, removal, or modification. */
export interface ExceptionComparisonChange {
  /** Exception identifier. */
  exceptionId: string;
  /** Control covered by the exception. */
  controlId: string;
  /** Whether the exception was added, removed, or changed. */
  kind: 'added' | 'removed' | 'modified';
  /** Derived exception status in the baseline bundle, or null when absent. */
  baselineStatus: ExceptionStatus | null;
  /** Derived exception status in the current bundle, or null when absent. */
  currentStatus: ExceptionStatus | null;
  /** Exception fields or derived status that differ. */
  changedFields: string[];
  /** Accountable owner in the current bundle, or baseline when removed. */
  owner: string;
  /** ISO expiry in the current bundle, or baseline when removed. */
  expiresAt: string;
}

/** Signature metadata shown for one bundle. */
export interface BundleSignatureSnapshot {
  /** Whether a signature is present. */
  signed: boolean;
  /** Signature algorithm when present. */
  algorithm: EvidenceBundleSignature['algorithm'] | null;
  /** Signing key identifier when present. */
  keyId: string | null;
  /** Signing timestamp when present. */
  signedAt: string | null;
}

/** Signature metadata comparison between two bundles. */
export interface BundleSignatureComparison {
  /** Signature metadata from the baseline bundle. */
  baseline: BundleSignatureSnapshot;
  /** Signature metadata from the current bundle. */
  current: BundleSignatureSnapshot;
  /** Whether the signature presence or key identifier changed. */
  keyChanged: boolean;
}

/** Counts of each comparison change type. */
export interface BundleComparisonSummary {
  /** Added evidence records. */
  addedEvidence: number;
  /** Removed evidence records. */
  removedEvidence: number;
  /** Modified evidence records. */
  modifiedEvidence: number;
  /** Review changes on shared evidence records. */
  reviewChanges: number;
  /** Added exceptions. */
  addedExceptions: number;
  /** Removed exceptions. */
  removedExceptions: number;
  /** Modified exceptions, including expiry-driven status changes. */
  modifiedExceptions: number;
  /** Control status changes. */
  controlChanges: number;
}

/** Structured drift report between two evidence bundles. */
export interface BundleComparison {
  /** Whether any assurance state or signature identity changed. */
  status: 'changed' | 'unchanged';
  /** False when a high severity compatibility warning exists. */
  comparable: boolean;
  /** Baseline bundle metadata. */
  baseline: BundleSnapshotSummary;
  /** Current bundle metadata. */
  current: BundleSnapshotSummary;
  /** Coverage movement. */
  coverage: BundleCoverageChange;
  /** Signature metadata movement. */
  signature: BundleSignatureComparison;
  /** Compatibility warnings. */
  warnings: BundleComparisonWarning[];
  /** Counts by change type. */
  summary: BundleComparisonSummary;
  /** Controls whose derived status changed. */
  controlChanges: ControlStatusChange[];
  /** Added, removed, or modified evidence records. */
  evidenceChanges: EvidenceComparisonChange[];
  /** Human review changes on shared evidence records. */
  reviewChanges: ReviewComparisonChange[];
  /** Added, removed, or modified exceptions. */
  exceptionChanges: ExceptionComparisonChange[];
}

/** Outcome from parsing and comparing two bundle JSON strings. */
export type BundleComparisonOutcome =
  { ok: true; comparison: BundleComparison } | { ok: false; message: string };
