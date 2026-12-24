import { describe, expect, it } from 'vitest';
import {
  buildDemoBundleComparison,
  buildDemoBundlePair,
} from '@/lib/workbench/demo-bundle-comparison';

describe('demo bundle comparison', () => {
  it('provides a signed baseline and an unsigned current bundle', () => {
    const { baseline, current } = buildDemoBundlePair();

    expect(baseline.target.id).toBe(current.target.id);
    expect(baseline.pack.id).toBe(current.pack.id);
    expect(baseline.target.id).toBe(current.target.id);
    expect(baseline.signature?.keyId).toBe('demo-auditor-2026');
    expect(current.signature).toBeUndefined();
    expect(Date.parse(current.generatedAt)).toBeGreaterThan(Date.parse(baseline.generatedAt));
  });

  it('builds the expected drift sample deterministically', () => {
    const first = buildDemoBundleComparison();
    const second = buildDemoBundleComparison();

    expect(first).toEqual(second);
    expect(first.status).toBe('changed');
    expect(first.coverage).toMatchObject({ baseline: 0.5, current: 0.75 });
    expect(first.summary.controlChanges).toBe(3);
    expect(first.summary.addedEvidence).toBe(1);
    expect(first.summary.modifiedEvidence).toBe(1);
    expect(first.summary.reviewChanges).toBe(1);
    expect(first.summary.addedExceptions).toBe(1);
    expect(first.signature.keyChanged).toBe(true);
  });
});
