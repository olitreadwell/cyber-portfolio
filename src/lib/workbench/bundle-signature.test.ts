import { ed25519 } from '@noble/curves/ed25519.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { describe, expect, it } from 'vitest';
import { canonicalJson } from '@/lib/workbench/canonical-hash';
import {
  buildSignaturePayload,
  signEvidenceBundle,
  verifyBundleSignature,
} from '@/lib/workbench/bundle-signature';
import { buildEvidenceBundle, hashBundlePayload } from '@/lib/workbench/evidence-bundle';
import { createSampleSession } from '@/lib/workbench/sample-session';
import type { EvidenceBundle, TrustedSigningKey } from '@/lib/workbench/types';

const TIMESTAMP = '2026-12-23T00:00:00.000Z';
const SIGNED_AT = '2026-12-24T01:00:00.000Z';
const NOW = '2026-12-24T02:00:00.000Z';

function sampleBundle(): EvidenceBundle {
  const session = createSampleSession(TIMESTAMP);
  return JSON.parse(
    JSON.stringify(buildEvidenceBundle({ session, generatedAt: TIMESTAMP }))
  ) as EvidenceBundle;
}

function keyPair() {
  const { secretKey, publicKey } = ed25519.keygen();
  return { privateKeyHex: bytesToHex(secretKey), publicKeyHex: bytesToHex(publicKey) };
}

function trustedKey(
  publicKeyHex: string,
  overrides: Partial<TrustedSigningKey> = {}
): TrustedSigningKey {
  return {
    keyId: 'demo-key-2026',
    algorithm: 'ed25519',
    publicKey: publicKeyHex,
    owner: 'Demo auditor',
    validFrom: '2026-12-01T00:00:00.000Z',
    validTo: '2027-03-01T00:00:00.000Z',
    revokedAt: null,
    ...overrides,
  };
}

describe('bundle signature payload', () => {
  it('canonicalizes the bundle and signature metadata', () => {
    const bundle = sampleBundle();
    const payload = buildSignaturePayload(bundle, {
      algorithm: 'ed25519',
      keyId: 'demo-key-2026',
      signedAt: SIGNED_AT,
    });

    expect(payload).toBe(
      canonicalJson({
        algorithm: 'ed25519',
        bundleId: bundle.bundleId,
        declaredBundleDigest: bundle.manifest.bundleDigest,
        keyId: 'demo-key-2026',
        payloadDigest: hashBundlePayload(bundle),
        schemaVersion: 1,
        signedAt: SIGNED_AT,
      })
    );
  });

  it('changes when the key id or signing time changes', () => {
    const bundle = sampleBundle();
    const base = { algorithm: 'ed25519' as const };
    const left = buildSignaturePayload(bundle, { ...base, keyId: 'key-a', signedAt: SIGNED_AT });
    const right = buildSignaturePayload(bundle, { ...base, keyId: 'key-b', signedAt: SIGNED_AT });
    const later = buildSignaturePayload(bundle, {
      ...base,
      keyId: 'key-a',
      signedAt: '2026-12-25T01:00:00.000Z',
    });

    expect(left).not.toBe(right);
    expect(left).not.toBe(later);
  });
});

describe('bundle signature verification', () => {
  it('signs a bundle and verifies it against a trusted key', () => {
    const bundle = sampleBundle();
    const pair = keyPair();
    const signature = signEvidenceBundle({
      bundle,
      keyId: 'demo-key-2026',
      signedAt: SIGNED_AT,
      privateKeyHex: pair.privateKeyHex,
    });
    const result = verifyBundleSignature({
      bundle,
      signature,
      trustStore: [trustedKey(pair.publicKeyHex)],
      now: NOW,
    });

    expect(signature.algorithm).toBe('ed25519');
    expect(signature.signature).toMatch(/^[a-f0-9]{128}$/);
    expect(result.authenticity).toBe('signed');
    expect(result.issues).toEqual([]);
  });

  it('detects a bundle edited after signing', () => {
    const bundle = sampleBundle();
    const pair = keyPair();
    const signature = signEvidenceBundle({
      bundle,
      keyId: 'demo-key-2026',
      signedAt: SIGNED_AT,
      privateKeyHex: pair.privateKeyHex,
    });
    bundle.ledger[0]!.summary = 'Edited after signing';

    const result = verifyBundleSignature({
      bundle,
      signature,
      trustStore: [trustedKey(pair.publicKeyHex)],
      now: NOW,
    });

    expect(result.authenticity).toBe('invalid');
    expect(result.issues.map((issue) => issue.code)).toContain('SIGNATURE_INVALID');
  });

  it('treats a missing signature as unsigned', () => {
    const result = verifyBundleSignature({
      bundle: sampleBundle(),
      signature: undefined,
      trustStore: [],
      now: NOW,
    });

    expect(result.authenticity).toBe('unsigned');
    expect(result.issues).toEqual([]);
  });

  it('treats a null signature as unsigned', () => {
    const result = verifyBundleSignature({
      bundle: sampleBundle(),
      signature: null,
      trustStore: [],
      now: NOW,
    });

    expect(result.authenticity).toBe('unsigned');
    expect(result.issues).toEqual([]);
  });

  it('reports an unknown signing key as untrusted', () => {
    const bundle = sampleBundle();
    const pair = keyPair();
    const signature = signEvidenceBundle({
      bundle,
      keyId: 'missing-key',
      signedAt: SIGNED_AT,
      privateKeyHex: pair.privateKeyHex,
    });

    const result = verifyBundleSignature({
      bundle,
      signature,
      trustStore: [trustedKey(pair.publicKeyHex)],
      now: NOW,
    });

    expect(result.authenticity).toBe('untrusted');
    expect(result.issues[0]?.code).toBe('SIGNATURE_KEY_UNTRUSTED');
  });

  it('rejects a revoked key at verification time', () => {
    const bundle = sampleBundle();
    const pair = keyPair();
    const signature = signEvidenceBundle({
      bundle,
      keyId: 'demo-key-2026',
      signedAt: SIGNED_AT,
      privateKeyHex: pair.privateKeyHex,
    });

    const revoked = verifyBundleSignature({
      bundle,
      signature,
      trustStore: [trustedKey(pair.publicKeyHex, { revokedAt: '2026-12-24T01:30:00.000Z' })],
      now: NOW,
    });
    const beforeRevocation = verifyBundleSignature({
      bundle,
      signature,
      trustStore: [trustedKey(pair.publicKeyHex, { revokedAt: '2026-12-24T03:00:00.000Z' })],
      now: NOW,
    });

    expect(revoked.authenticity).toBe('invalid');
    expect(revoked.issues.map((issue) => issue.code)).toContain('SIGNATURE_KEY_REVOKED');
    expect(beforeRevocation.authenticity).toBe('signed');
  });

  it('rejects keys outside their signing window', () => {
    const bundle = sampleBundle();
    const pair = keyPair();
    const signature = signEvidenceBundle({
      bundle,
      keyId: 'demo-key-2026',
      signedAt: SIGNED_AT,
      privateKeyHex: pair.privateKeyHex,
    });

    const expired = verifyBundleSignature({
      bundle,
      signature,
      trustStore: [trustedKey(pair.publicKeyHex, { validTo: '2026-12-23T00:00:00.000Z' })],
      now: NOW,
    });
    const tooEarly = verifyBundleSignature({
      bundle,
      signature,
      trustStore: [trustedKey(pair.publicKeyHex, { validFrom: '2026-12-25T00:00:00.000Z' })],
      now: NOW,
    });

    expect(expired.issues.map((issue) => issue.code)).toContain('SIGNATURE_KEY_EXPIRED');
    expect(tooEarly.issues.map((issue) => issue.code)).toContain('SIGNATURE_KEY_NOT_YET_VALID');
  });

  it('rejects malformed signature records and bad signature bytes', () => {
    const bundle = sampleBundle();
    const pair = keyPair();
    const trustStore = [trustedKey(pair.publicKeyHex)];
    const good = signEvidenceBundle({
      bundle,
      keyId: 'demo-key-2026',
      signedAt: SIGNED_AT,
      privateKeyHex: pair.privateKeyHex,
    });
    const badBytes = { ...good, signature: `${good.signature.slice(0, -2)}00` };

    expect(
      verifyBundleSignature({ bundle, signature: { keyId: 'demo-key-2026' }, trustStore, now: NOW })
        .issues[0]?.code
    ).toBe('INVALID_SIGNATURE');
    expect(
      verifyBundleSignature({
        bundle,
        signature: { ...good, signedAt: 'not-a-date' },
        trustStore,
        now: NOW,
      }).issues[0]?.code
    ).toBe('INVALID_SIGNATURE');
    expect(
      verifyBundleSignature({ bundle, signature: badBytes, trustStore, now: NOW }).issues[0]?.code
    ).toBe('SIGNATURE_INVALID');
  });

  it('rejects a malformed or ambiguous trust store', () => {
    const bundle = sampleBundle();
    const pair = keyPair();
    const signature = signEvidenceBundle({
      bundle,
      keyId: 'demo-key-2026',
      signedAt: SIGNED_AT,
      privateKeyHex: pair.privateKeyHex,
    });

    const badPublicKey = verifyBundleSignature({
      bundle,
      signature,
      trustStore: [trustedKey('not-hex')],
      now: NOW,
    });
    const duplicate = verifyBundleSignature({
      bundle,
      signature,
      trustStore: [trustedKey(pair.publicKeyHex), trustedKey(pair.publicKeyHex)],
      now: NOW,
    });

    expect(badPublicKey.issues[0]?.code).toBe('INVALID_TRUST_STORE');
    expect(duplicate.issues[0]?.code).toBe('INVALID_TRUST_STORE');
  });

  it('rejects malformed trust-store dates and windows', () => {
    const bundle = sampleBundle();
    const pair = keyPair();
    const signature = signEvidenceBundle({
      bundle,
      keyId: 'demo-key-2026',
      signedAt: SIGNED_AT,
      privateKeyHex: pair.privateKeyHex,
    });

    const badRevocation = verifyBundleSignature({
      bundle,
      signature,
      trustStore: [trustedKey(pair.publicKeyHex, { revokedAt: 'not-a-date' })],
      now: NOW,
    });
    const badWindow = verifyBundleSignature({
      bundle,
      signature,
      trustStore: [
        trustedKey(pair.publicKeyHex, {
          validFrom: '2027-01-01T00:00:00.000Z',
          validTo: '2026-01-01T00:00:00.000Z',
        }),
      ],
      now: NOW,
    });

    expect(badRevocation.issues[0]?.code).toBe('INVALID_TRUST_STORE');
    expect(badWindow.issues[0]?.code).toBe('INVALID_TRUST_STORE');
  });

  it('treats an invalid public key point as a failed signature', () => {
    const bundle = sampleBundle();
    const pair = keyPair();
    const signature = signEvidenceBundle({
      bundle,
      keyId: 'demo-key-2026',
      signedAt: SIGNED_AT,
      privateKeyHex: pair.privateKeyHex,
    });

    const result = verifyBundleSignature({
      bundle,
      signature,
      trustStore: [trustedKey('00'.repeat(32))],
      now: NOW,
    });

    expect(result.authenticity).toBe('invalid');
    expect(result.issues[0]?.code).toBe('SIGNATURE_INVALID');
  });

  it('rejects invalid signing inputs', () => {
    const bundle = sampleBundle();
    const pair = keyPair();

    expect(() =>
      signEvidenceBundle({
        bundle,
        keyId: 'demo-key-2026',
        signedAt: SIGNED_AT,
        privateKeyHex: 'abc',
      })
    ).toThrow('Ed25519 private key');
    expect(() =>
      signEvidenceBundle({
        bundle,
        keyId: '',
        signedAt: SIGNED_AT,
        privateKeyHex: pair.privateKeyHex,
      })
    ).toThrow('Signing key id');
    expect(() =>
      signEvidenceBundle({
        bundle,
        keyId: 'demo-key-2026',
        signedAt: 'not-a-date',
        privateKeyHex: pair.privateKeyHex,
      })
    ).toThrow('Signing timestamp');
  });
});
