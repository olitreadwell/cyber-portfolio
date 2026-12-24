import { describe, expect, it } from 'vitest';
import {
  DEMO_SAMPLE_TIMESTAMP,
  DEMO_TRUST_STORE,
  buildDemoSignedBundle,
} from '@/lib/workbench/demo-signed-bundle';
import { verifyEvidenceBundle } from '@/lib/workbench/evidence-bundle-verifier';

const NOW = '2026-12-24T02:00:00.000Z';

describe('demo signed bundle', () => {
  it('ships a signed sample that verifies against the demo trust store', () => {
    const bundle = buildDemoSignedBundle();
    const result = verifyEvidenceBundle(bundle, { trustStore: DEMO_TRUST_STORE, now: NOW });

    expect(bundle.generatedAt).toBe(DEMO_SAMPLE_TIMESTAMP);
    expect(bundle.signature?.algorithm).toBe('ed25519');
    expect(result.status).toBe('valid');
    expect(result.authenticity).toBe('signed');
    expect(result.issues).toEqual([]);
    expect(result.checks.find((check) => check.id === 'signature')?.detail).toContain(
      'Demo auditor'
    );
  });

  it('supports key rotation with more than one distinct trusted key', () => {
    const keyIds = DEMO_TRUST_STORE.map((key) => key.keyId);

    expect(keyIds.length).toBeGreaterThan(1);
    expect(new Set(keyIds).size).toBe(keyIds.length);
  });

  it('fails the signature when the demo bundle is tampered with', () => {
    const bundle = buildDemoSignedBundle();
    bundle.ledger[0]!.summary = 'Edited after signing';

    const result = verifyEvidenceBundle(bundle, { trustStore: DEMO_TRUST_STORE, now: NOW });

    expect(result.status).toBe('invalid');
    expect(result.authenticity).toBe('invalid');
    expect(result.issues.map((issue) => issue.code)).toContain('SIGNATURE_INVALID');
  });
});
