import { describe, expect, it } from 'vitest';
import {
  MAX_THREAT_MODEL_BYTES,
  validateThreatModel,
  validateThreatModelJson,
} from '@/lib/workbench/threat-model';
import type { ThreatModel } from '@/lib/workbench/threat-model-types';

function validModel(): ThreatModel {
  return {
    schemaVersion: 1,
    id: 'test-threat-model',
    name: 'Test threat model',
    version: '1.0.0',
    assessedAt: '2026-12-24T00:00:00.000Z',
    assets: [
      {
        id: 'asset-bundle',
        name: 'Evidence bundle',
        description: 'Exported bundle JSON.',
        owner: 'Security lead',
      },
    ],
    boundaries: [
      {
        id: 'boundary-browser',
        name: 'Browser to bundle',
        description: 'Browser reads untrusted JSON.',
        from: 'Browser verifier',
        to: 'Evidence bundle',
      },
    ],
    threats: [
      {
        id: 'threat-tamper',
        title: 'Bundle tampering',
        category: 'tampering',
        assetId: 'asset-bundle',
        boundaryId: 'boundary-browser',
        scenario: 'An attacker edits evidence and recomputes stored hashes.',
        impact: 'False assurance.',
        likelihood: 'medium',
        residualRisk: 'low',
        status: 'mitigated',
        owner: 'Security lead',
        mitigations: [
          {
            id: 'mitigation-signature',
            description: 'Verify an Ed25519 signature against a trust store.',
            verification: 'src/lib/workbench/bundle-signature.test.ts',
          },
        ],
        riskAcceptance: null,
      },
    ],
  };
}

describe('threat model validation', () => {
  it('accepts a complete model and derives summary and category counts', () => {
    const result = validateThreatModel(validModel());

    expect(result.status).toBe('valid');
    expect(result.issues).toEqual([]);
    expect(result.summary).toEqual({
      assets: 1,
      boundaries: 1,
      threats: 1,
      mitigated: 1,
      accepted: 0,
      open: 0,
      issues: 0,
    });
    expect(result.byCategory.tampering).toBe(1);
    expect(result.byCategory.spoofing).toBe(0);
  });

  it('reports unknown asset and boundary references', () => {
    const model = validModel();
    model.threats[0]!.assetId = 'missing-asset';
    model.threats[0]!.boundaryId = 'missing-boundary';

    const result = validateThreatModel(model);

    expect(result.status).toBe('invalid');
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'UNKNOWN_ASSET_REFERENCE',
          path: '$.threats[0].assetId',
        }),
        expect.objectContaining({
          code: 'UNKNOWN_BOUNDARY_REFERENCE',
          path: '$.threats[0].boundaryId',
        }),
      ])
    );
  });

  it('reports duplicate asset, boundary, threat, and mitigation ids', () => {
    const model = validModel();
    model.assets.push(structuredClone(model.assets[0]!));
    model.boundaries.push(structuredClone(model.boundaries[0]!));
    model.threats.push(structuredClone(model.threats[0]!));
    model.threats[0]!.mitigations.push(structuredClone(model.threats[0]!.mitigations[0]!));

    const result = validateThreatModel(model);

    expect(result.issues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining([
        'DUPLICATE_ASSET_ID',
        'DUPLICATE_BOUNDARY_ID',
        'DUPLICATE_MITIGATION_ID',
        'DUPLICATE_THREAT_ID',
      ])
    );
  });

  it('reports missing owners, missing mitigation, and missing verification', () => {
    const model = validModel();
    model.assets[0]!.owner = ' ';
    model.threats[0]!.owner = '';
    model.threats[0]!.mitigations[0]!.verification = '';
    model.threats.push({
      ...structuredClone(model.threats[0]!),
      id: 'threat-no-mitigation',
      owner: 'Security lead',
      mitigations: [],
    });

    const result = validateThreatModel(model);
    const codes = result.issues.map((issue) => issue.code);

    expect(codes).toContain('MISSING_OWNER');
    expect(codes).toContain('MISSING_MITIGATION');
    expect(codes).toContain('MISSING_VERIFICATION');
    expect(result.issues.filter((issue) => issue.code === 'MISSING_OWNER')).toHaveLength(2);
  });

  it('requires time-boxed risk acceptance for accepted risk', () => {
    const model = validModel();
    model.threats[0]!.status = 'accepted';
    model.threats[0]!.riskAcceptance = null;

    const missing = validateThreatModel(model);
    expect(missing.issues.map((issue) => issue.code)).toContain('MISSING_RISK_ACCEPTANCE');

    model.threats[0]!.riskAcceptance = {
      reason: 'Accept for the demo.',
      owner: 'Security lead',
      expiresAt: '2025-12-24T00:00:00.000Z',
    };
    const expired = validateThreatModel(model);
    expect(expired.issues.map((issue) => issue.code)).toContain('EXPIRED_RISK_ACCEPTANCE');
  });

  it('flags high residual risk unless it has a valid acceptance', () => {
    const model = validModel();
    model.threats[0]!.residualRisk = 'critical';
    model.threats[0]!.status = 'open';

    const open = validateThreatModel(model);
    expect(open.issues.map((issue) => issue.code)).toContain('UNMITIGATED_HIGH_RISK');

    model.threats[0]!.status = 'accepted';
    model.threats[0]!.riskAcceptance = {
      reason: 'Accepted for a short pilot.',
      owner: 'Security lead',
      expiresAt: '2027-03-01T00:00:00.000Z',
    };
    const accepted = validateThreatModel(model);
    expect(accepted.issues.map((issue) => issue.code)).not.toContain('UNMITIGATED_HIGH_RISK');
  });

  it('rejects invalid timestamps and assessed times', () => {
    const model = validModel();
    model.assessedAt = 'not-a-date';

    const result = validateThreatModel(model);

    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: 'INVALID_TIMESTAMP', path: '$.assessedAt' })
    );
  });

  it('parses valid JSON and rejects bad JSON, bad shape, and oversized input', () => {
    const valid = validateThreatModelJson(JSON.stringify(validModel()));
    expect(valid.status).toBe('valid');

    const badJson = validateThreatModelJson('{not json');
    expect(badJson.status).toBe('invalid');
    expect(badJson.issues[0]?.code).toBe('INVALID_JSON');

    const badShape = validateThreatModelJson(JSON.stringify({ schemaVersion: 1 }));
    expect(badShape.status).toBe('invalid');
    expect(badShape.issues[0]?.code).toBe('INVALID_MODEL_SHAPE');

    const oversized = validateThreatModelJson('x'.repeat(MAX_THREAT_MODEL_BYTES + 1));
    expect(oversized.status).toBe('invalid');
    expect(oversized.issues[0]?.code).toBe('INPUT_TOO_LARGE');
  });
});
