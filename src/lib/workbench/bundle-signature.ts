import { ed25519 } from '@noble/curves/ed25519.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import { canonicalJson } from '@/lib/workbench/canonical-hash';
import { hashBundlePayload } from '@/lib/workbench/evidence-bundle';
import type {
  EvidenceBundle,
  EvidenceBundleSignature,
  SignatureAuthenticity,
  TrustedSigningKey,
  VerificationIssue,
} from '@/lib/workbench/types';

/** Signature metadata that is covered by the signed payload. */
export type SignableBundleSignature = Pick<
  EvidenceBundleSignature,
  'algorithm' | 'keyId' | 'signedAt'
>;

/** Input for signing an evidence bundle with a local private key. */
export interface SignEvidenceBundleInput {
  /** Bundle to sign. The signature field is ignored. */
  bundle: EvidenceBundle;
  /** Key identifier stored in the signature. */
  keyId: string;
  /** ISO timestamp for the signing event. */
  signedAt: string;
  /** Lowercase hex Ed25519 private key (32 bytes). Never commit this value. */
  privateKeyHex: string;
}

/** Input for checking a bundle signature against trusted public keys. */
export interface VerifyBundleSignatureInput {
  /** Bundle whose payload digest is signed. */
  bundle: EvidenceBundle;
  /** Raw signature value from the untrusted bundle input. */
  signature: unknown;
  /** Public keys the verifier accepts. */
  trustStore: TrustedSigningKey[];
  /** ISO timestamp used for revocation checks. Defaults to the current time. */
  now?: string;
}

/** Result of checking a bundle signature. */
export interface BundleSignatureVerification {
  /** Derived authenticity state. */
  authenticity: SignatureAuthenticity;
  /** Trusted signer when the signature verified. */
  signer?: { keyId: string; owner: string };
  /** Structured issues found during signature verification. */
  issues: VerificationIssue[];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isValidDateString(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function isHexOfLength(value: unknown, bytes: number): value is string {
  return typeof value === 'string' && new RegExp(`^[a-f0-9]{${bytes * 2}}$`).test(value);
}

function isValidSignatureShape(value: unknown): value is EvidenceBundleSignature {
  if (!isPlainObject(value)) return false;
  return (
    value.algorithm === 'ed25519' &&
    isNonEmptyString(value.keyId) &&
    isValidDateString(value.signedAt) &&
    isHexOfLength(value.signature, 64)
  );
}

function isValidTrustedKey(value: unknown): value is TrustedSigningKey {
  if (!isPlainObject(value)) return false;
  const revokedAt = value.revokedAt;
  return (
    isNonEmptyString(value.keyId) &&
    value.algorithm === 'ed25519' &&
    isHexOfLength(value.publicKey, 32) &&
    isNonEmptyString(value.owner) &&
    isValidDateString(value.validFrom) &&
    isValidDateString(value.validTo) &&
    Date.parse(value.validFrom) <= Date.parse(value.validTo) &&
    (revokedAt === undefined || revokedAt === null || isValidDateString(revokedAt))
  );
}

function makeIssue(
  code: VerificationIssue['code'],
  severity: VerificationIssue['severity'],
  path: string,
  message: string
): VerificationIssue {
  return { code, severity, path, message };
}

/**
 * Build the canonical text signed by an Ed25519 bundle signature.
 *
 * The payload covers both the recomputed payload digest and the declared
 * manifest digest, so an edit to the payload or the manifest invalidates the
 * signature.
 *
 * @param bundle - Bundle whose current payload is being signed
 * @param signature - Signature metadata covered by the signature
 * @returns Canonical JSON text to sign or verify
 */
export function buildSignaturePayload(
  bundle: EvidenceBundle,
  signature: SignableBundleSignature
): string {
  return canonicalJson({
    algorithm: signature.algorithm,
    bundleId: bundle.bundleId,
    declaredBundleDigest: bundle.manifest.bundleDigest,
    keyId: signature.keyId,
    payloadDigest: hashBundlePayload(bundle),
    schemaVersion: bundle.schemaVersion,
    signedAt: signature.signedAt,
  });
}

/**
 * Sign an evidence bundle with a local Ed25519 private key.
 *
 * Callers own the private key. The returned signature is intended to be stored
 * in `bundle.signature` and never contains key material.
 *
 * @param input - Bundle, key id, signing time, and private key hex
 * @returns Detached signature record ready to attach to the bundle
 */
export function signEvidenceBundle(input: SignEvidenceBundleInput): EvidenceBundleSignature {
  if (!isHexOfLength(input.privateKeyHex, 32)) {
    throw new Error('Ed25519 private key must be 32 bytes of lowercase hex.');
  }
  if (!isNonEmptyString(input.keyId)) {
    throw new Error('Signing key id must be a non-empty string.');
  }
  if (!isValidDateString(input.signedAt)) {
    throw new Error('Signing timestamp must be a valid ISO date string.');
  }
  const metadata: SignableBundleSignature = {
    algorithm: 'ed25519',
    keyId: input.keyId,
    signedAt: input.signedAt,
  };
  const payload = buildSignaturePayload(input.bundle, metadata);
  const signature = ed25519.sign(utf8ToBytes(payload), hexToBytes(input.privateKeyHex));
  return { ...metadata, signature: bytesToHex(signature) };
}

/**
 * Verify an optional bundle signature against an explicit trust store.
 *
 * A missing signature returns `unsigned` with no issue. A signature that cannot
 * be matched to one valid trusted key returns `untrusted` or `invalid` with a
 * specific issue code.
 *
 * @param input - Bundle, raw signature value, trust store, and verification time
 * @returns Authenticity state and structured issues
 */
export function verifyBundleSignature(
  input: VerifyBundleSignatureInput
): BundleSignatureVerification {
  if (input.signature === undefined || input.signature === null) {
    return { authenticity: 'unsigned', issues: [] };
  }
  if (!isValidSignatureShape(input.signature)) {
    return {
      authenticity: 'invalid',
      issues: [
        makeIssue(
          'INVALID_SIGNATURE',
          'high',
          '$.signature',
          'Signature must use Ed25519 and include a key id, signed time, and 64-byte hex signature.'
        ),
      ],
    };
  }
  const signature = input.signature;
  const matchingKeys = input.trustStore.filter(
    (key) => isPlainObject(key) && key.keyId === signature.keyId
  );
  if (matchingKeys.length === 0) {
    return {
      authenticity: 'untrusted',
      issues: [
        makeIssue(
          'SIGNATURE_KEY_UNTRUSTED',
          'high',
          '$.signature.keyId',
          `Signing key ${signature.keyId} is not in the verifier trust store.`
        ),
      ],
    };
  }
  if (matchingKeys.length > 1) {
    return {
      authenticity: 'invalid',
      issues: [
        makeIssue(
          'INVALID_TRUST_STORE',
          'high',
          '$.signature.keyId',
          `Trust store contains more than one key for ${signature.keyId}.`
        ),
      ],
    };
  }
  const trustedKey = matchingKeys[0];
  if (!isValidTrustedKey(trustedKey)) {
    return {
      authenticity: 'invalid',
      issues: [
        makeIssue(
          'INVALID_TRUST_STORE',
          'high',
          '$.trustStore',
          `Trust store record for ${signature.keyId} is malformed.`
        ),
      ],
    };
  }

  const nowMs = isValidDateString(input.now) ? Date.parse(input.now) : Date.now();
  if (
    trustedKey.revokedAt !== undefined &&
    trustedKey.revokedAt !== null &&
    Date.parse(trustedKey.revokedAt) <= nowMs
  ) {
    return {
      authenticity: 'invalid',
      issues: [
        makeIssue(
          'SIGNATURE_KEY_REVOKED',
          'critical',
          '$.signature.keyId',
          `Signing key ${signature.keyId} was revoked at ${trustedKey.revokedAt}.`
        ),
      ],
    };
  }

  const signedAtMs = Date.parse(signature.signedAt);
  if (signedAtMs < Date.parse(trustedKey.validFrom)) {
    return {
      authenticity: 'invalid',
      issues: [
        makeIssue(
          'SIGNATURE_KEY_NOT_YET_VALID',
          'high',
          '$.signature.signedAt',
          `Signing key ${signature.keyId} was not valid until ${trustedKey.validFrom}.`
        ),
      ],
    };
  }
  if (signedAtMs > Date.parse(trustedKey.validTo)) {
    return {
      authenticity: 'invalid',
      issues: [
        makeIssue(
          'SIGNATURE_KEY_EXPIRED',
          'high',
          '$.signature.signedAt',
          `Signing key ${signature.keyId} expired at ${trustedKey.validTo}.`
        ),
      ],
    };
  }

  const payload = buildSignaturePayload(input.bundle, signature);
  let verified = false;
  try {
    verified = ed25519.verify(
      hexToBytes(signature.signature),
      utf8ToBytes(payload),
      hexToBytes(trustedKey.publicKey),
      { zip215: false }
    );
  } catch {
    verified = false;
  }
  if (!verified) {
    return {
      authenticity: 'invalid',
      issues: [
        makeIssue(
          'SIGNATURE_INVALID',
          'critical',
          '$.signature.signature',
          'Signature does not match the current bundle payload and manifest digest.'
        ),
      ],
    };
  }

  return {
    authenticity: 'signed',
    signer: { keyId: trustedKey.keyId, owner: trustedKey.owner },
    issues: [],
  };
}
