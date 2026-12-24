import { buildEvidenceBundle } from '@/lib/workbench/evidence-bundle';
import { createSampleSession } from '@/lib/workbench/sample-session';
import type {
  EvidenceBundle,
  EvidenceBundleSignature,
  TrustedSigningKey,
} from '@/lib/workbench/types';

/** Fixed timestamp for the signed demo bundle so its signature stays stable. */
export const DEMO_SAMPLE_TIMESTAMP = '2026-12-23T00:00:00.000Z';

/**
 * Demo trust store with an active key and one rotated key.
 *
 * The matching private keys were generated for this repository and discarded.
 * These keys exist only to demonstrate verification. Never reuse them for real
 * bundles.
 */
export const DEMO_TRUST_STORE: TrustedSigningKey[] = [
  {
    keyId: 'demo-auditor-2025',
    algorithm: 'ed25519',
    publicKey: 'f32a26ddda9ce90616d36578af643297dbe8fa4c0ba03afbadacfbfdf3431d41',
    owner: 'Demo auditor (rotated key)',
    validFrom: '2025-01-01T00:00:00.000Z',
    validTo: '2026-11-30T23:59:59.000Z',
    revokedAt: null,
  },
  {
    keyId: 'demo-auditor-2026',
    algorithm: 'ed25519',
    publicKey: 'f9c9a35cc14800035cd88e59c60d247d6f87d804de0330e7206311bdd13e07d4',
    owner: 'Demo auditor',
    validFrom: '2026-12-01T00:00:00.000Z',
    validTo: '2027-03-31T23:59:59.000Z',
    revokedAt: null,
  },
];

/** Precomputed signature for the fixed demo bundle. */
export const DEMO_SAMPLE_SIGNATURE: EvidenceBundleSignature = {
  algorithm: 'ed25519',
  keyId: 'demo-auditor-2026',
  signedAt: '2026-12-24T00:00:00.000Z',
  signature:
    'a9e87e67572eb3be4e5fa65f91e058f12408bff5a9c4081317f47edb82b4fb670122a50e0407227dee9e90404d3a1ab68430773167cbde03efa6afc55f9bb30e',
};

/**
 * Build the fixed signed demo bundle shown on the public verifier page.
 *
 * @returns Sample bundle with its precomputed Ed25519 signature attached
 */
export function buildDemoSignedBundle(): EvidenceBundle {
  const session = createSampleSession(DEMO_SAMPLE_TIMESTAMP);
  const bundle = buildEvidenceBundle({
    session,
    generatedAt: DEMO_SAMPLE_TIMESTAMP,
  });
  return { ...bundle, signature: DEMO_SAMPLE_SIGNATURE };
}
