import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import type {
  CheckRun,
  EvidencePayload,
  EvidenceRecord,
  ReviewDecision,
} from '@/lib/workbench/types';

function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>).sort(([left], [right]) =>
    left < right ? -1 : left > right ? 1 : 0
  );
  return `{${entries
    .map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`)
    .join(',')}}`;
}

/**
 * Hash an evidence payload with SHA-256 over canonical JSON.
 *
 * @param payload - Evidence payload to hash
 * @returns Lowercase hex digest
 */
export function hashEvidencePayload(payload: EvidencePayload): string {
  return bytesToHex(sha256(utf8ToBytes(canonicalJson(payload))));
}

/** Input for recording one batch of evidence. */
export interface RecordEvidenceInput {
  /** Check runs to record. */
  runs: CheckRun[];
  /** Existing ledger records. */
  ledger: EvidenceRecord[];
  /** ISO timestamp for the ledger write. */
  recordedAt: string;
}

/**
 * Turn check runs into append-only evidence records.
 *
 * @param input - Check runs, existing ledger, and record timestamp
 * @returns New evidence records in run order
 */
export function recordEvidence(input: RecordEvidenceInput): EvidenceRecord[] {
  const existingRunIds = new Set(input.ledger.map((record) => record.checkRunId));

  return input.runs.map((run) => {
    if (existingRunIds.has(run.id)) {
      throw new Error(`check run already recorded: ${run.id}`);
    }
    existingRunIds.add(run.id);

    const payload: EvidencePayload = {
      schemaVersion: 1,
      checkRunId: run.id,
      checkId: run.checkId,
      controlIds: [...run.controlIds],
      targetId: run.targetId,
      status: run.status,
      summary: run.summary,
      detail: run.detail,
      source: run.source,
      observedAt: run.observedAt,
    };

    return {
      ...payload,
      id: `evidence:${run.id}`,
      recordedAt: input.recordedAt,
      contentHash: hashEvidencePayload(payload),
      reviewState: 'unreviewed',
      reviewer: null,
      reviewedAt: null,
      reviewNote: null,
    };
  });
}

/** Input for a human review decision. */
export interface ReviewEvidenceInput {
  /** Evidence record to review. */
  record: EvidenceRecord;
  /** Accept or reject the evidence. */
  decision: ReviewDecision;
  /** Name of the reviewer. */
  reviewer: string;
  /** Optional reviewer note. */
  note: string;
  /** ISO timestamp for the review. */
  reviewedAt: string;
}

/**
 * Apply one human review decision to an unreviewed evidence record.
 *
 * @param input - Record, decision, reviewer, note, and timestamp
 * @returns A new evidence record with the review fields set
 */
export function reviewEvidenceRecord(input: ReviewEvidenceInput): EvidenceRecord {
  if (input.record.reviewState !== 'unreviewed') {
    throw new Error(`evidence already reviewed: ${input.record.id}`);
  }
  const reviewer = input.reviewer.trim();
  if (!reviewer) {
    throw new Error('reviewer is required');
  }
  return {
    ...input.record,
    reviewState: input.decision,
    reviewer,
    reviewedAt: input.reviewedAt,
    reviewNote: input.note.trim() || null,
  };
}
