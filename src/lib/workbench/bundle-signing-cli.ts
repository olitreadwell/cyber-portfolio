import { readFile, stat, writeFile } from 'node:fs/promises';
import { ed25519 } from '@noble/curves/ed25519.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import { formatVerificationResult } from '@/lib/workbench/bundle-cli';
import { signEvidenceBundle, verifyBundleSignature } from '@/lib/workbench/bundle-signature';
import { verifyEvidenceBundle } from '@/lib/workbench/evidence-bundle-verifier';
import type { EvidenceBundle, TrustedSigningKey } from '@/lib/workbench/types';

/** Options for signing a bundle file from the command line. */
export interface SignBundleFileOptions {
  /** Path to an owner-only file containing a 32-byte Ed25519 private key as hex. */
  keyPath: string;
  /** Key identifier recorded in the signature. Must match a future trust-store entry. */
  keyId: string;
  /** Optional output path. When omitted, signed JSON is returned in the output text. */
  outPath?: string;
  /** Optional ISO timestamp for deterministic signing. Defaults to the current time. */
  signedAt?: string;
}

/** Outcome of signing a bundle file from the command line. */
export interface SignBundleFileOutcome {
  /** Process exit code: 0 signed, 1 refused, 2 missing or unreadable file. */
  exitCode: 0 | 1 | 2;
  /** Status text, error text, or signed JSON when no output path is set. */
  output: string;
  /** Signed bundle when signing succeeded. */
  signed?: EvidenceBundle;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function withoutSignature(value: unknown): unknown {
  if (!isPlainObject(value)) return value;
  const { signature: _signature, ...rest } = value;
  return rest;
}

function normalizeBundle(value: Record<string, unknown>): EvidenceBundle {
  return {
    schemaVersion: value.schemaVersion as 1,
    bundleId: value.bundleId as string,
    generatedAt: value.generatedAt as string,
    pack: value.pack as EvidenceBundle['pack'],
    target: value.target as EvidenceBundle['target'],
    ledger: value.ledger as EvidenceBundle['ledger'],
    exceptions: value.exceptions as EvidenceBundle['exceptions'],
    report: value.report as EvidenceBundle['report'],
    manifest: value.manifest as EvidenceBundle['manifest'],
  };
}

async function loadPrivateKey(
  keyPath: string
): Promise<{ ok: true; privateKeyHex: string } | { ok: false; exitCode: 1 | 2; message: string }> {
  let keyStats;
  try {
    keyStats = await stat(keyPath);
  } catch {
    return { ok: false, exitCode: 2, message: `Could not read private key file: ${keyPath}` };
  }
  if ((keyStats.mode & 0o077) !== 0) {
    return {
      ok: false,
      exitCode: 1,
      message: 'Private key file must be owner-only (chmod 600).',
    };
  }
  let text: string;
  try {
    text = await readFile(keyPath, 'utf8');
  } catch {
    return { ok: false, exitCode: 2, message: `Could not read private key file: ${keyPath}` };
  }
  const privateKeyHex = text.trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(privateKeyHex)) {
    return {
      ok: false,
      exitCode: 1,
      message: 'Private key file must contain exactly 64 hex characters for a 32-byte Ed25519 key.',
    };
  }
  return { ok: true, privateKeyHex };
}

/**
 * Sign a verified evidence bundle file with a local Ed25519 private key.
 *
 * The input bundle must pass integrity checks before signing. Any existing
 * signature is removed for the integrity check and replaced on success. The
 * private key file must not be readable by group or others, and key bytes are
 * never included in output.
 *
 * @param bundlePath - Path to the JSON bundle to sign
 * @param options - Key file, key id, optional output path, and optional signing time
 * @returns Exit code, output text, and signed bundle when successful
 */
export async function signBundleFile(
  bundlePath: string,
  options: SignBundleFileOptions
): Promise<SignBundleFileOutcome> {
  let bundleText: string;
  try {
    bundleText = await readFile(bundlePath, 'utf8');
  } catch {
    return { exitCode: 2, output: `Could not read bundle file: ${bundlePath}` };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(bundleText);
  } catch {
    return { exitCode: 1, output: 'Refusing to sign invalid bundle: input is not valid JSON.' };
  }

  const keyResult = await loadPrivateKey(options.keyPath);
  if (!keyResult.ok) {
    return { exitCode: keyResult.exitCode, output: keyResult.message };
  }

  const unsignedCandidate = withoutSignature(parsed);
  if (!isPlainObject(unsignedCandidate)) {
    return { exitCode: 1, output: 'Refusing to sign invalid bundle: input is not an object.' };
  }
  const verification = verifyEvidenceBundle(unsignedCandidate);
  if (verification.status !== 'valid') {
    return {
      exitCode: 1,
      output: `Refusing to sign invalid bundle.\n\n${formatVerificationResult(verification)}`,
    };
  }

  const unsignedBundle = normalizeBundle(unsignedCandidate);
  const signedAt = options.signedAt ?? new Date().toISOString();
  let signature;
  try {
    signature = signEvidenceBundle({
      bundle: unsignedBundle,
      keyId: options.keyId,
      signedAt,
      privateKeyHex: keyResult.privateKeyHex,
    });
  } catch (error) {
    return {
      exitCode: 1,
      output: error instanceof Error ? error.message : String(error),
    };
  }

  const signed: EvidenceBundle = { ...unsignedBundle, signature };
  const publicKeyHex = bytesToHex(ed25519.getPublicKey(hexToBytes(keyResult.privateKeyHex)));
  const selfCheckKey: TrustedSigningKey = {
    keyId: options.keyId,
    algorithm: 'ed25519',
    publicKey: publicKeyHex,
    owner: 'Local self-check',
    validFrom: '1970-01-01T00:00:00.000Z',
    validTo: '9999-12-31T00:00:00.000Z',
    revokedAt: null,
  };
  const selfCheck = verifyBundleSignature({
    bundle: signed,
    signature: signed.signature,
    trustStore: [selfCheckKey],
    now: signedAt,
  });
  if (selfCheck.authenticity !== 'signed') {
    return {
      exitCode: 1,
      output: `Refusing to write bundle: generated signature failed self-check (${selfCheck.issues.map((issue) => issue.code).join(', ') || 'unknown error'}).`,
    };
  }

  const signedJson = `${JSON.stringify(signed, null, 2)}\n`;
  if (options.outPath) {
    try {
      await writeFile(options.outPath, signedJson, 'utf8');
    } catch {
      return { exitCode: 2, output: `Could not write signed bundle file: ${options.outPath}` };
    }
    return {
      exitCode: 0,
      output: `Signed bundle written to ${options.outPath} (${options.keyId}, ${signedAt}).`,
      signed,
    };
  }
  return { exitCode: 0, output: signedJson, signed };
}
