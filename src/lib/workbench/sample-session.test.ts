import { describe, expect, it } from 'vitest';
import { createSampleSession } from '@/lib/workbench/sample-session';

describe('sample session', () => {
  it('starts with a useful mix of accepted, unreviewed, and failed evidence', () => {
    const session = createSampleSession('2026-12-23T00:00:00.000Z');

    expect(session.pack.controls).toHaveLength(8);
    expect(session.ledger).toHaveLength(8);
    expect(session.report.summary.pass).toBe(4);
    expect(session.report.summary.fail).toBe(1);
    expect(session.report.summary['needs-review']).toBe(3);
    expect(session.report.coverage).toBe(0.5);
  });
});
