import type { EvidenceException, ExceptionStatus } from '@/lib/workbench/types';

/** Input for creating an evidence exception. */
export interface CreateExceptionInput {
  /** Stable exception identifier. */
  id: string;
  /** Control the exception covers. */
  controlId: string;
  /** Why the gap is accepted. */
  reason: string;
  /** Person accountable for closing the gap. */
  owner: string;
  /** ISO timestamp when the exception is recorded. */
  createdAt: string;
  /** ISO timestamp when the exception stops being valid. */
  expiresAt: string;
}

/**
 * Create a time-boxed exception after validating its owner, reason, and dates.
 *
 * @param input - Exception fields
 * @returns A new open exception
 */
export function createEvidenceException(input: CreateExceptionInput): EvidenceException {
  const id = input.id.trim();
  const controlId = input.controlId.trim();
  const reason = input.reason.trim();
  const owner = input.owner.trim();
  if (!id || !controlId) throw new Error('exception id and control are required');
  if (!reason) throw new Error('exception reason is required');
  if (!owner) throw new Error('exception owner is required');

  const createdAt = Date.parse(input.createdAt);
  const expiresAt = Date.parse(input.expiresAt);
  if (Number.isNaN(createdAt) || Number.isNaN(expiresAt)) {
    throw new Error('exception dates must be valid ISO timestamps');
  }
  if (expiresAt <= createdAt) {
    throw new Error('exception expiry must be in the future');
  }

  return {
    id,
    controlId,
    reason,
    owner,
    createdAt: new Date(createdAt).toISOString(),
    expiresAt: new Date(expiresAt).toISOString(),
    closedAt: null,
  };
}

/**
 * Derive whether an exception is open, expired, or closed at a given time.
 *
 * @param exception - Exception to check
 * @param nowIso - ISO timestamp for the check
 * @returns The derived status
 */
export function getExceptionStatus(exception: EvidenceException, nowIso: string): ExceptionStatus {
  if (exception.closedAt) return 'closed';
  const now = Date.parse(nowIso);
  const expiresAt = Date.parse(exception.expiresAt);
  if (Number.isNaN(now) || Number.isNaN(expiresAt)) {
    throw new Error('exception dates must be valid ISO timestamps');
  }
  return expiresAt <= now ? 'expired' : 'open';
}

/**
 * Close an exception early when the underlying gap is fixed.
 *
 * @param exception - Exception to close
 * @param closedAt - ISO timestamp for the close
 * @returns A new closed exception
 */
export function closeEvidenceException(
  exception: EvidenceException,
  closedAt: string
): EvidenceException {
  if (exception.closedAt) {
    throw new Error(`exception already closed: ${exception.id}`);
  }
  if (Number.isNaN(Date.parse(closedAt))) {
    throw new Error('close date must be a valid ISO timestamp');
  }
  return { ...exception, closedAt: new Date(Date.parse(closedAt)).toISOString() };
}
