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
