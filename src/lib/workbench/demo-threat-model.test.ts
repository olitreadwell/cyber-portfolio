import { describe, expect, it } from 'vitest';
import { buildBrokenThreatModel, buildDemoThreatModel } from '@/lib/workbench/demo-threat-model';
import { validateThreatModel } from '@/lib/workbench/threat-model';

describe('demo threat model', () => {
  it('builds a valid model across every STRIDE category', () => {
    const model = buildDemoThreatModel();
    const result = validateThreatModel(model);

    expect(result.status).toBe('valid');
    expect(result.summary).toEqual({
      assets: 5,
      boundaries: 4,
      threats: 9,
      mitigated: 8,
      accepted: 1,
      open: 0,
      issues: 0,
    });
    expect(Object.values(result.byCategory).every((count) => count > 0)).toBe(true);
  });

  it('builds a deterministic model on each call', () => {
    expect(buildDemoThreatModel()).toEqual(buildDemoThreatModel());
    expect(buildBrokenThreatModel()).toEqual(buildBrokenThreatModel());
  });

  it('reports the expected broken-model issue codes', () => {
    const result = validateThreatModel(buildBrokenThreatModel());
    const codes = new Set(result.issues.map((issue) => issue.code));

    expect(result.status).toBe('invalid');
    expect(codes).toEqual(
      new Set([
        'UNKNOWN_ASSET_REFERENCE',
        'UNKNOWN_BOUNDARY_REFERENCE',
        'DUPLICATE_THREAT_ID',
        'MISSING_MITIGATION',
        'MISSING_VERIFICATION',
        'MISSING_OWNER',
        'UNMITIGATED_HIGH_RISK',
        'EXPIRED_RISK_ACCEPTANCE',
      ])
    );
  });
});
