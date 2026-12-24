import { ed25519 } from '@noble/curves/ed25519.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { describe, expect, it } from 'vitest';
import { signEvidenceBundle } from '@/lib/workbench/bundle-signature';
import { hashCanonicalJson } from '@/lib/workbench/canonical-hash';
import { buildEvidenceBundle, hashBundlePayload } from '@/lib/workbench/evidence-bundle';
import {
  MAX_BUNDLE_BYTES,
  verifyEvidenceBundle,
  verifyEvidenceBundleJson,
} from '@/lib/workbench/evidence-bundle-verifier';
import { createEvidenceException } from '@/lib/workbench/exception-register';
import { createSampleSession } from '@/lib/workbench/sample-session';
import type { EvidenceBundle, TrustedSigningKey } from '@/lib/workbench/types';

const TIMESTAMP = '2026-12-23T00:00:00.000Z';

function sampleBundle(): EvidenceBundle {
  const session = createSampleSession(TIMESTAMP);
  const withException = {
    ...session,
    exceptions: [
      createEvidenceException({
        id: 'exception-os-patch',
        controlId: 'e8-patch-operating-systems',
        reason: 'Vendor patch is delayed.',
        owner: 'Oli Treadwell',
        createdAt: TIMESTAMP,
        expiresAt: '2027-01-15T00:00:00.000Z',
      }),
    ],
  };
  const built = buildEvidenceBundle({ session: withException, generatedAt: TIMESTAMP });
  return JSON.parse(JSON.stringify(built)) as EvidenceBundle;
}

function issueCodes(result: ReturnType<typeof verifyEvidenceBundle>): string[] {
  return result.issues.map((issue) => issue.code);
}

function signedSample(): { bundle: EvidenceBundle; trustStore: TrustedSigningKey[] } {
  const bundle = sampleBundle();
  const { secretKey, publicKey } = ed25519.keygen();
  bundle.signature = signEvidenceBundle({
    bundle,
    keyId: 'demo-key-2026',
    signedAt: '2026-12-24T01:00:00.000Z',
    privateKeyHex: bytesToHex(secretKey),
  });
  return {
    bundle,
    trustStore: [
      {
        keyId: 'demo-key-2026',
        algorithm: 'ed25519',
        publicKey: bytesToHex(publicKey),
        owner: 'Demo auditor',
        validFrom: '2026-12-01T00:00:00.000Z',
        validTo: '2027-03-01T00:00:00.000Z',
        revokedAt: null,
      },
    ],
  };
}

function refreshManifest(bundle: EvidenceBundle): void {
  bundle.manifest.recordDigests = bundle.ledger.map((record) => ({
    id: record.id,
    digest: hashCanonicalJson(record),
  }));
  bundle.manifest.exceptionsDigest = hashCanonicalJson(bundle.exceptions);
  bundle.manifest.reportDigest = hashCanonicalJson(bundle.report);
  bundle.manifest.bundleDigest = hashBundlePayload(bundle);
}

describe('evidence bundle builder', () => {
  it('builds a deterministic versioned bundle with manifest digests', () => {
    const first = sampleBundle();
    const second = sampleBundle();

    expect(first).toEqual(second);
    expect(first.schemaVersion).toBe(1);
    expect(first.bundleId).toBe('bundle:sample-saas-snapshot:2026-12-23T00:00:00.000Z');
    expect(first.manifest.algorithm).toBe('sha256');
    expect(first.manifest.recordDigests).toHaveLength(first.ledger.length);
    expect(first.manifest.exceptionsDigest).toMatch(/^[a-f0-9]{64}$/);
    expect(first.manifest.reportDigest).toMatch(/^[a-f0-9]{64}$/);
    expect(first.manifest.bundleDigest).toMatch(/^[a-f0-9]{64}$/);
    expect(first.report.summary.exception).toBe(1);
  });
});

describe('evidence bundle verifier', () => {
  it('accepts a clean bundle and reports every check passed', () => {
    const result = verifyEvidenceBundle(sampleBundle());

    expect(result.status).toBe('valid');
    expect(result.issues).toEqual([]);
    expect(result.summary.evidenceRecords).toBeGreaterThan(0);
    expect(result.checks.every((check) => check.passed)).toBe(true);
  });

  it('detects an edited evidence summary', () => {
    const bundle = sampleBundle();
    const latest = bundle.report.controls.find((row) => row.latestEvidence)?.latestEvidence;
    const record = bundle.ledger.find((item) => item.id === latest?.id);
    expect(record).toBeDefined();
    record!.summary = 'Edited after export';

    const result = verifyEvidenceBundle(bundle);

    expect(result.status).toBe('invalid');
    expect(issueCodes(result)).toEqual(
      expect.arrayContaining(['CONTENT_HASH_MISMATCH', 'RECORD_DIGEST_MISMATCH'])
    );
    expect(issueCodes(result)).toContain('REPORT_DERIVATION_MISMATCH');
  });

  it('detects a review decision changed outside the app', () => {
    const bundle = sampleBundle();
    const record = bundle.ledger.find((item) => item.reviewState === 'accepted');
    expect(record).toBeDefined();
    record!.reviewState = 'rejected';

    const result = verifyEvidenceBundle(bundle);

    expect(result.status).toBe('invalid');
    expect(issueCodes(result)).toContain('RECORD_DIGEST_MISMATCH');
    expect(issueCodes(result)).not.toContain('CONTENT_HASH_MISMATCH');
  });

  it('detects an edited exception', () => {
    const bundle = sampleBundle();
    bundle.exceptions[0]!.reason = 'Edited exception reason';

    const result = verifyEvidenceBundle(bundle);

    expect(result.status).toBe('invalid');
    expect(issueCodes(result)).toContain('EXCEPTIONS_DIGEST_MISMATCH');
  });

  it('detects a changed report and a report that no longer matches the ledger', () => {
    const bundle = sampleBundle();
    bundle.report.coverage = 1;

    const result = verifyEvidenceBundle(bundle);

    expect(result.status).toBe('invalid');
    expect(issueCodes(result)).toContain('REPORT_DIGEST_MISMATCH');
    expect(issueCodes(result)).toContain('REPORT_DERIVATION_MISMATCH');
  });

  it('still detects report drift when the report digest was rewritten', () => {
    const bundle = sampleBundle();
    bundle.report.coverage = 1;
    bundle.manifest.reportDigest = hashCanonicalJson(bundle.report);

    const result = verifyEvidenceBundle(bundle);

    expect(issueCodes(result)).toContain('REPORT_DERIVATION_MISMATCH');
  });

  it('detects a changed bundle timestamp', () => {
    const bundle = sampleBundle();
    bundle.generatedAt = '2027-01-01T00:00:00.000Z';

    const result = verifyEvidenceBundle(bundle);

    expect(result.status).toBe('invalid');
    expect(issueCodes(result)).toContain('BUNDLE_DIGEST_MISMATCH');
  });

  it('detects duplicate evidence ids and check runs', () => {
    const bundle = sampleBundle();
    bundle.ledger.push(structuredClone(bundle.ledger[0]!));

    const result = verifyEvidenceBundle(bundle);

    expect(result.status).toBe('invalid');
    expect(issueCodes(result)).toContain('DUPLICATE_EVIDENCE_ID');
    expect(issueCodes(result)).toContain('DUPLICATE_CHECK_RUN_ID');
  });

  it('detects unknown controls referenced by evidence', () => {
    const bundle = sampleBundle();
    bundle.ledger[0]!.controlIds = ['control-that-does-not-exist'];

    const result = verifyEvidenceBundle(bundle);

    expect(result.status).toBe('invalid');
    expect(issueCodes(result)).toContain('UNKNOWN_CONTROL_REFERENCE');
  });

  it('detects invalid target shape and an exception for an unknown control', () => {
    const badTarget = sampleBundle();
    (badTarget as unknown as { target: unknown }).target = { id: 'sample-saas-snapshot' };
    const badException = sampleBundle();
    badException.exceptions[0]!.controlId = 'control-that-does-not-exist';

    const targetResult = verifyEvidenceBundle(badTarget);
    const exceptionResult = verifyEvidenceBundle(badException);

    expect(issueCodes(targetResult)).toContain('INVALID_BUNDLE_SHAPE');
    expect(targetResult.issues.some((issue) => issue.path === '$.target')).toBe(true);
    expect(issueCodes(exceptionResult)).toContain('UNKNOWN_CONTROL_REFERENCE');
  });

  it('detects evidence for a different target than the bundle target', () => {
    const bundle = sampleBundle();
    bundle.ledger[0]!.targetId = 'other-target';

    const result = verifyEvidenceBundle(bundle);

    expect(result.status).toBe('invalid');
    expect(issueCodes(result)).toContain('TARGET_MISMATCH');
  });

  it('rejects an unsupported schema version and invalid JSON', () => {
    const bundle = sampleBundle();
    bundle.schemaVersion = 2 as 1;

    expect(issueCodes(verifyEvidenceBundle(bundle))).toContain('UNSUPPORTED_SCHEMA_VERSION');
    expect(verifyEvidenceBundleJson('{not json').issues[0]?.code).toBe('INVALID_JSON');
  });

  it('rejects non-string JSON input without throwing', () => {
    const result = verifyEvidenceBundleJson(null as unknown as string);

    expect(result.status).toBe('invalid');
    expect(result.authenticity).toBe('unsigned');
    expect(result.issues[0]?.code).toBe('INVALID_BUNDLE_SHAPE');
  });

  it('returns invalid for malformed dates instead of throwing', () => {
    const badReport = sampleBundle();
    badReport.report.generatedAt = 'not-a-date';

    const badException = sampleBundle();
    badException.exceptions[0]!.expiresAt = 'not-a-date';

    expect(() => verifyEvidenceBundle(badReport)).not.toThrow();
    expect(issueCodes(verifyEvidenceBundle(badReport))).toContain('INVALID_REPORT');
    expect(() => verifyEvidenceBundle(badException)).not.toThrow();
    expect(issueCodes(verifyEvidenceBundle(badException))).toContain('INVALID_EXCEPTION');
  });

  it('rejects oversized input before parsing', () => {
    const result = verifyEvidenceBundleJson(' '.repeat(MAX_BUNDLE_BYTES + 1));

    expect(result.status).toBe('invalid');
    expect(result.issues[0]?.code).toBe('INPUT_TOO_LARGE');
  });

  it('accepts a clean JSON text bundle', () => {
    const result = verifyEvidenceBundleJson(JSON.stringify(sampleBundle()));

    expect(result.status).toBe('valid');
    expect(result.authenticity).toBe('unsigned');
    expect(result.issues).toEqual([]);
  });

  it('reports an unsigned bundle as integrity valid and authenticity unsigned', () => {
    const result = verifyEvidenceBundle(sampleBundle(), { requireSignature: false });

    expect(result.status).toBe('valid');
    expect(result.authenticity).toBe('unsigned');
    expect(result.checks.find((check) => check.id === 'signature')?.passed).toBe(true);
  });

  it('accepts a signed bundle with a trusted key', () => {
    const { bundle, trustStore } = signedSample();
    const result = verifyEvidenceBundle(bundle, {
      trustStore,
      now: '2026-12-24T02:00:00.000Z',
    });

    expect(result.status).toBe('valid');
    expect(result.authenticity).toBe('signed');
    expect(result.issues).toEqual([]);
    expect(result.checks.find((check) => check.id === 'signature')?.detail).toContain(
      'Demo auditor'
    );
  });

  it('rejects a tampered signed bundle even when the manifest is recomputed', () => {
    const { bundle, trustStore } = signedSample();
    bundle.ledger[0]!.summary = 'Written by someone else';
    refreshManifest(bundle);

    const result = verifyEvidenceBundle(bundle, {
      trustStore,
      now: '2026-12-24T02:00:00.000Z',
    });

    expect(result.status).toBe('invalid');
    expect(result.authenticity).toBe('invalid');
    expect(issueCodes(result)).toContain('SIGNATURE_INVALID');
  });

  it('requires a signature when the caller asks for one', () => {
    const result = verifyEvidenceBundle(sampleBundle(), { requireSignature: true });

    expect(result.status).toBe('invalid');
    expect(result.authenticity).toBe('unsigned');
    expect(issueCodes(result)).toContain('SIGNATURE_MISSING');
  });

  it('rejects a signature when no trust store is supplied', () => {
    const { bundle } = signedSample();
    const result = verifyEvidenceBundle(bundle);

    expect(result.status).toBe('invalid');
    expect(result.authenticity).toBe('untrusted');
    expect(issueCodes(result)).toContain('SIGNATURE_KEY_UNTRUSTED');
  });

  it('passes verification options through JSON text input', () => {
    const { bundle, trustStore } = signedSample();
    const result = verifyEvidenceBundleJson(JSON.stringify(bundle), {
      trustStore,
      now: '2026-12-24T02:00:00.000Z',
    });

    expect(result.status).toBe('valid');
    expect(result.authenticity).toBe('signed');
  });
});
