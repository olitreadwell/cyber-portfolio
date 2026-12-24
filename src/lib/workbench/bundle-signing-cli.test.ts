import { ed25519 } from '@noble/curves/ed25519.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { signBundleFile } from '@/lib/workbench/bundle-signing-cli';
import { buildDemoSignedBundle } from '@/lib/workbench/demo-signed-bundle';
import { buildEvidenceBundle } from '@/lib/workbench/evidence-bundle';
import { verifyEvidenceBundle } from '@/lib/workbench/evidence-bundle-verifier';
import { createSampleSession } from '@/lib/workbench/sample-session';
import type { EvidenceBundle, TrustedSigningKey } from '@/lib/workbench/types';

const TIMESTAMP = '2026-12-23T00:00:00.000Z';
const SIGNED_AT = '2026-12-24T01:00:00.000Z';
const NOW = '2026-12-24T02:00:00.000Z';
const tempDirectories: string[] = [];

function sampleBundle(): EvidenceBundle {
  const session = createSampleSession(TIMESTAMP);
  return buildEvidenceBundle({ session, generatedAt: TIMESTAMP });
}

function keyPair() {
  const { secretKey, publicKey } = ed25519.keygen();
  return { privateKeyHex: bytesToHex(secretKey), publicKeyHex: bytesToHex(publicKey) };
}

function trustedKey(publicKeyHex: string, keyId = 'test-key'): TrustedSigningKey {
  return {
    keyId,
    algorithm: 'ed25519',
    publicKey: publicKeyHex,
    owner: 'Test signer',
    validFrom: '2026-12-01T00:00:00.000Z',
    validTo: '2027-03-01T00:00:00.000Z',
    revokedAt: null,
  };
}

async function tempDirectory(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'cyber-portfolio-sign-'));
  tempDirectories.push(directory);
  return directory;
}

async function writeBundle(directory: string, bundle: EvidenceBundle): Promise<string> {
  const filePath = join(directory, 'bundle.json');
  await writeFile(filePath, JSON.stringify(bundle), 'utf8');
  return filePath;
}

async function writeKey(directory: string, keyText: string, mode = 0o600): Promise<string> {
  const filePath = join(directory, 'signing-key.hex');
  await writeFile(filePath, `${keyText}\n`, 'utf8');
  await chmod(filePath, mode);
  return filePath;
}

afterEach(async () => {
  await Promise.all(
    tempDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true }))
  );
});

describe('bundle signing CLI', () => {
  it('signs a clean bundle to a file and the result verifies', async () => {
    const directory = await tempDirectory();
    const pair = keyPair();
    const bundlePath = await writeBundle(directory, sampleBundle());
    const keyPath = await writeKey(directory, pair.privateKeyHex);
    const outPath = join(directory, 'signed.json');

    const outcome = await signBundleFile(bundlePath, {
      keyPath,
      keyId: 'test-key',
      outPath,
      signedAt: SIGNED_AT,
    });
    const written = JSON.parse(await readFile(outPath, 'utf8')) as EvidenceBundle;
    const verification = verifyEvidenceBundle(written, {
      trustStore: [trustedKey(pair.publicKeyHex)],
      now: NOW,
    });

    expect(outcome.exitCode).toBe(0);
    expect(outcome.output).toContain('Signed bundle written to');
    expect(outcome.signed?.signature?.keyId).toBe('test-key');
    expect(written.signature?.algorithm).toBe('ed25519');
    expect(verification.status).toBe('valid');
    expect(verification.authenticity).toBe('signed');
  });

  it('writes signed JSON to stdout when no output file is given', async () => {
    const directory = await tempDirectory();
    const pair = keyPair();
    const bundlePath = await writeBundle(directory, sampleBundle());
    const keyPath = await writeKey(directory, pair.privateKeyHex);

    const outcome = await signBundleFile(bundlePath, {
      keyPath,
      keyId: 'test-key',
      signedAt: SIGNED_AT,
    });
    const parsed = JSON.parse(outcome.output) as EvidenceBundle;

    expect(outcome.exitCode).toBe(0);
    expect(parsed.signature?.keyId).toBe('test-key');
    expect(parsed.signature?.signature).toMatch(/^[a-f0-9]{128}$/);
  });

  it('refuses to sign a tampered bundle and writes no output file', async () => {
    const directory = await tempDirectory();
    const pair = keyPair();
    const tampered = sampleBundle();
    tampered.ledger[0]!.summary = 'Tampered before signing';
    const bundlePath = await writeBundle(directory, tampered);
    const keyPath = await writeKey(directory, pair.privateKeyHex);
    const outPath = join(directory, 'should-not-exist.json');

    const outcome = await signBundleFile(bundlePath, {
      keyPath,
      keyId: 'test-key',
      outPath,
      signedAt: SIGNED_AT,
    });

    expect(outcome.exitCode).toBe(1);
    expect(outcome.output).toContain('Refusing to sign invalid bundle');
    expect(outcome.output).toContain('CONTENT_HASH_MISMATCH');
    expect(outcome.signed).toBeUndefined();
    await expect(readFile(outPath, 'utf8')).rejects.toThrow();
  });

  it('refuses a key file readable by group or others without echoing the key', async () => {
    const directory = await tempDirectory();
    const pair = keyPair();
    const bundlePath = await writeBundle(directory, sampleBundle());
    const keyPath = await writeKey(directory, pair.privateKeyHex, 0o644);

    const outcome = await signBundleFile(bundlePath, {
      keyPath,
      keyId: 'test-key',
      signedAt: SIGNED_AT,
    });

    expect(outcome.exitCode).toBe(1);
    expect(outcome.output).toContain('owner-only');
    expect(outcome.output).not.toContain(pair.privateKeyHex);
  });

  it('refuses a malformed key file without echoing its contents', async () => {
    const directory = await tempDirectory();
    const bundlePath = await writeBundle(directory, sampleBundle());
    const keyPath = await writeKey(directory, 'not-a-private-key');

    const outcome = await signBundleFile(bundlePath, {
      keyPath,
      keyId: 'test-key',
      signedAt: SIGNED_AT,
    });

    expect(outcome.exitCode).toBe(1);
    expect(outcome.output).toContain('64 hex characters');
    expect(outcome.output).not.toContain('not-a-private-key');
  });

  it('replaces an existing signature after verifying integrity', async () => {
    const directory = await tempDirectory();
    const pair = keyPair();
    const bundlePath = await writeBundle(directory, buildDemoSignedBundle());
    const keyPath = await writeKey(directory, pair.privateKeyHex);

    const outcome = await signBundleFile(bundlePath, {
      keyPath,
      keyId: 'test-key',
      signedAt: SIGNED_AT,
    });
    const verification = verifyEvidenceBundle(outcome.signed!, {
      trustStore: [trustedKey(pair.publicKeyHex)],
      now: NOW,
    });

    expect(outcome.exitCode).toBe(0);
    expect(outcome.signed?.signature?.keyId).toBe('test-key');
    expect(verification.status).toBe('valid');
    expect(verification.authenticity).toBe('signed');
  });

  it('returns exit code 2 when a required file is missing', async () => {
    const directory = await tempDirectory();
    const pair = keyPair();
    const bundlePath = await writeBundle(directory, sampleBundle());
    const keyPath = await writeKey(directory, pair.privateKeyHex);

    const missingBundle = await signBundleFile(join(directory, 'missing.json'), {
      keyPath,
      keyId: 'test-key',
      signedAt: SIGNED_AT,
    });
    const missingKey = await signBundleFile(bundlePath, {
      keyPath: join(directory, 'missing-key.hex'),
      keyId: 'test-key',
      signedAt: SIGNED_AT,
    });

    expect(missingBundle.exitCode).toBe(2);
    expect(missingBundle.output).toContain('Could not read bundle file');
    expect(missingKey.exitCode).toBe(2);
    expect(missingKey.output).toContain('Could not read private key file');
  });

  it('rejects invalid signing metadata', async () => {
    const directory = await tempDirectory();
    const pair = keyPair();
    const bundlePath = await writeBundle(directory, sampleBundle());
    const keyPath = await writeKey(directory, pair.privateKeyHex);

    const badTime = await signBundleFile(bundlePath, {
      keyPath,
      keyId: 'test-key',
      signedAt: 'not-a-date',
    });
    const emptyKeyId = await signBundleFile(bundlePath, {
      keyPath,
      keyId: '',
      signedAt: SIGNED_AT,
    });

    expect(badTime.exitCode).toBe(1);
    expect(badTime.output).toContain('Signing timestamp');
    expect(emptyKeyId.exitCode).toBe(1);
    expect(emptyKeyId.output).toContain('Signing key id');
  });

  it('refuses malformed JSON and non-object bundles', async () => {
    const directory = await tempDirectory();
    const pair = keyPair();
    const keyPath = await writeKey(directory, pair.privateKeyHex);
    const badJsonPath = join(directory, 'bad.json');
    const nullPath = join(directory, 'null.json');
    await writeFile(badJsonPath, '{not json', 'utf8');
    await writeFile(nullPath, 'null', 'utf8');

    const badJson = await signBundleFile(badJsonPath, {
      keyPath,
      keyId: 'test-key',
      signedAt: SIGNED_AT,
    });
    const nullBundle = await signBundleFile(nullPath, {
      keyPath,
      keyId: 'test-key',
      signedAt: SIGNED_AT,
    });

    expect(badJson.exitCode).toBe(1);
    expect(badJson.output).toContain('not valid JSON');
    expect(nullBundle.exitCode).toBe(1);
    expect(nullBundle.output).toContain('not an object');
  });

  it('returns exit code 2 when the key path is a directory or output cannot be written', async () => {
    const directory = await tempDirectory();
    await chmod(directory, 0o700);
    const pair = keyPair();
    const bundlePath = await writeBundle(directory, sampleBundle());
    const keyPath = await writeKey(directory, pair.privateKeyHex);

    const directoryKey = await signBundleFile(bundlePath, {
      keyPath: directory,
      keyId: 'test-key',
      signedAt: SIGNED_AT,
    });
    const directoryOutput = await signBundleFile(bundlePath, {
      keyPath,
      keyId: 'test-key',
      outPath: directory,
      signedAt: SIGNED_AT,
    });

    expect(directoryKey.exitCode).toBe(2);
    expect(directoryKey.output).toContain('Could not read private key file');
    expect(directoryOutput.exitCode).toBe(2);
    expect(directoryOutput.output).toContain('Could not write signed bundle file');
  });
});
