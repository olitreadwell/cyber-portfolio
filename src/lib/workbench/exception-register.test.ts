import { describe, expect, it } from 'vitest';
import {
  closeEvidenceException,
  createEvidenceException,
  getExceptionStatus,
} from '@/lib/workbench/exception-register';

describe('exception register', () => {
  const baseInput = {
    id: 'exception-1',
    controlId: 'e8-patch-operating-systems',
    reason: 'Pilot group is waiting for the vendor patch.',
    owner: 'Oli Treadwell',
    createdAt: '2026-12-23T00:00:00.000Z',
    expiresAt: '2027-01-15T00:00:00.000Z',
  };

  it('creates an open, time-boxed exception', () => {
    const exception = createEvidenceException(baseInput);
    expect(getExceptionStatus(exception, '2026-12-24T00:00:00.000Z')).toBe('open');
    expect(exception.owner).toBe('Oli Treadwell');
  });

  it('expires an exception once the expiry time is reached', () => {
    const exception = createEvidenceException(baseInput);
    expect(getExceptionStatus(exception, '2027-01-15T00:00:00.000Z')).toBe('expired');
  });

  it('closes an exception early', () => {
    const exception = createEvidenceException(baseInput);
    const closed = closeEvidenceException(exception, '2027-01-05T00:00:00.000Z');
    expect(getExceptionStatus(closed, '2027-01-06T00:00:00.000Z')).toBe('closed');
  });

  it('rejects an exception that expires in the past', () => {
    expect(() =>
      createEvidenceException({
        ...baseInput,
        createdAt: '2026-12-23T00:00:00.000Z',
        expiresAt: '2026-12-22T00:00:00.000Z',
      })
    ).toThrow('expiry must be in the future');
  });

  it('rejects invalid inputs and invalid status dates', () => {
    expect(() => createEvidenceException({ ...baseInput, id: ' ' })).toThrow(
      'exception id and control are required'
    );
    expect(() => createEvidenceException({ ...baseInput, reason: ' ' })).toThrow(
      'exception reason is required'
    );
    expect(() => createEvidenceException({ ...baseInput, owner: ' ' })).toThrow(
      'exception owner is required'
    );
    expect(() => createEvidenceException({ ...baseInput, createdAt: 'not-a-date' })).toThrow(
      'exception dates must be valid ISO timestamps'
    );

    const exception = createEvidenceException(baseInput);
    expect(() => getExceptionStatus(exception, 'not-a-date')).toThrow(
      'exception dates must be valid ISO timestamps'
    );
    const closed = closeEvidenceException(exception, '2027-01-05T00:00:00.000Z');
    expect(() => closeEvidenceException(closed, '2027-01-06T00:00:00.000Z')).toThrow(
      'exception already closed'
    );
    expect(() => closeEvidenceException(exception, 'not-a-date')).toThrow(
      'close date must be a valid ISO timestamp'
    );
  });
});
