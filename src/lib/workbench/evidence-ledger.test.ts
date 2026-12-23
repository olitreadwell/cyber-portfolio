import { describe, expect, it } from 'vitest';
import { recordEvidence, reviewEvidenceRecord } from '@/lib/workbench/evidence-ledger';
import type { CheckRun, EvidenceRecord } from '@/lib/workbench/types';

const run: CheckRun = {
  id: 'run-1:check-1',
  checkId: 'check-1',
  controlIds: ['control-1'],
  targetId: 'target-1',
  status: 'pass',
  summary: 'Check passed',
  detail: 'Everything looked correct.',
  source: 'adapter:test',
  observedAt: '2026-12-23T00:00:00.000Z',
  durationMs: 4,
};

describe('evidence ledger', () => {
  it('records an unreviewed evidence record with a content hash', () => {
    const records = recordEvidence({
      runs: [run],
      ledger: [],
      recordedAt: '2026-12-23T00:01:00.000Z',
    });

    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      id: 'evidence:run-1:check-1',
      schemaVersion: 1,
      checkRunId: 'run-1:check-1',
      reviewState: 'unreviewed',
    });
    expect(records[0]?.contentHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('keeps the hash stable for the same payload and changes it with detail', () => {
    const first = recordEvidence({
      runs: [run],
      ledger: [],
      recordedAt: '2026-12-23T00:01:00.000Z',
    });
    const second = recordEvidence({
      runs: [run],
      ledger: [],
      recordedAt: '2026-12-23T00:02:00.000Z',
    });
    const changed = recordEvidence({
      runs: [{ ...run, detail: 'Different detail.' }],
      ledger: [],
      recordedAt: '2026-12-23T00:01:00.000Z',
    });

    expect(first[0]?.contentHash).toBe(second[0]?.contentHash);
    expect(first[0]?.contentHash).not.toBe(changed[0]?.contentHash);
  });

  it('rejects a duplicate check run', () => {
    const first = recordEvidence({
      runs: [run],
      ledger: [],
      recordedAt: '2026-12-23T00:01:00.000Z',
    });
    expect(() =>
      recordEvidence({ runs: [run], ledger: first, recordedAt: '2026-12-23T00:02:00.000Z' })
    ).toThrow('already recorded');
  });
});

describe('evidence review', () => {
  const [record] = recordEvidence({
    runs: [run],
    ledger: [],
    recordedAt: '2026-12-23T00:01:00.000Z',
  });

  it('accepts a record once and records the reviewer', () => {
    const reviewed = reviewEvidenceRecord({
      record: record as EvidenceRecord,
      decision: 'accepted',
      reviewer: 'Oli Treadwell',
      note: 'Spot checked the source file.',
      reviewedAt: '2026-12-23T00:05:00.000Z',
    });

    expect(reviewed).toMatchObject({
      reviewState: 'accepted',
      reviewer: 'Oli Treadwell',
      reviewedAt: '2026-12-23T00:05:00.000Z',
      reviewNote: 'Spot checked the source file.',
    });
  });

  it('refuses to change a completed review', () => {
    const reviewed = reviewEvidenceRecord({
      record: record as EvidenceRecord,
      decision: 'accepted',
      reviewer: 'Oli Treadwell',
      note: '',
      reviewedAt: '2026-12-23T00:05:00.000Z',
    });

    expect(() =>
      reviewEvidenceRecord({
        record: reviewed,
        decision: 'rejected',
        reviewer: 'Someone Else',
        note: 'Changed my mind.',
        reviewedAt: '2026-12-23T00:06:00.000Z',
      })
    ).toThrow('already reviewed');
  });
});
