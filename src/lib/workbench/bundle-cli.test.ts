import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  formatVerificationResult,
  loadTrustStoreFile,
  verifyBundleFile,
} from '@/lib/workbench/bundle-cli';
import { DEMO_TRUST_STORE, buildDemoSignedBundle } from '@/lib/workbench/demo-signed-bundle';
import { buildEvidenceBundle } from '@/lib/workbench/evidence-bundle';
import { createSampleSession } from '@/lib/workbench/sample-session';
import type { EvidenceBundle } from '@/lib/workbench/types';

const TIMESTAMP = '2026-12-23T00:00:00.000Z';
const tempDirectories: string[] = [];

function sampleBundle(): EvidenceBundle {
  const session = createSampleSession(TIMESTAMP);
  return buildEvidenceBundle({ session, generatedAt: TIMESTAMP });
}

async function writeBundleFile(bundle: EvidenceBundle): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'cyber-portfolio-bundle-'));
  tempDirectories.push(directory);
  const filePath = join(directory, 'bundle.json');
  await writeFile(filePath, JSON.stringify(bundle), 'utf8');
  return filePath;
}

afterEach(async () => {
  await Promise.all(
    tempDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true }))
  );
});

describe('evidence bundle CLI', () => {
  it('reports a clean bundle with exit code 0', async () => {
    const filePath = await writeBundleFile(sampleBundle());

    const outcome = await verifyBundleFile(filePath);

    expect(outcome.exitCode).toBe(0);
    expect(outcome.output).toContain('Status: VALID');
    expect(outcome.output).toContain('Authenticity: UNSIGNED');
    expect(outcome.output).toContain('Signature: No signature supplied.');
    expect(outcome.output).toContain('Issues: 0');
  });

  it('verifies a signed bundle when a trust store is supplied', async () => {
    const filePath = await writeBundleFile(buildDemoSignedBundle() as EvidenceBundle);

    const outcome = await verifyBundleFile(filePath, {
      json: true,
      trustStore: DEMO_TRUST_STORE,
      now: '2026-12-24T02:00:00.000Z',
    });
    const parsed = JSON.parse(outcome.output) as { status: string; authenticity: string };

    expect(outcome.exitCode).toBe(0);
    expect(parsed.status).toBe('valid');
    expect(parsed.authenticity).toBe('signed');
  });

  it('rejects a signed bundle when no trust store verifies the key', async () => {
    const filePath = await writeBundleFile(buildDemoSignedBundle() as EvidenceBundle);

    const outcome = await verifyBundleFile(filePath);

    expect(outcome.exitCode).toBe(1);
    expect(outcome.output).toContain('SIGNATURE_KEY_UNTRUSTED');
  });

  it('loads a trust store from a JSON file and rejects a non-array file', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'cyber-portfolio-trust-'));
    tempDirectories.push(directory);
    const validPath = join(directory, 'trust-store.json');
    const invalidPath = join(directory, 'invalid-trust-store.json');
    const badJsonPath = join(directory, 'bad-json.json');
    await writeFile(validPath, JSON.stringify(DEMO_TRUST_STORE), 'utf8');
    await writeFile(invalidPath, JSON.stringify({ keys: [] }), 'utf8');
    await writeFile(badJsonPath, '{not json', 'utf8');

    await expect(loadTrustStoreFile(validPath)).resolves.toEqual(DEMO_TRUST_STORE);
    await expect(loadTrustStoreFile(invalidPath)).rejects.toThrow(
      'Trust store must be a JSON array.'
    );
    await expect(loadTrustStoreFile(badJsonPath)).rejects.toThrow('Trust store is not valid JSON.');
  });

  it('reports tampered bundles with exit code 1 and the issue code', async () => {
    const bundle = sampleBundle();
    bundle.ledger[0]!.summary = 'Tampered';
    const filePath = await writeBundleFile(bundle);

    const outcome = await verifyBundleFile(filePath);

    expect(outcome.exitCode).toBe(1);
    expect(outcome.output).toContain('Status: INVALID');
    expect(outcome.output).toContain('CONTENT_HASH_MISMATCH');
  });

  it('emits JSON when requested', async () => {
    const filePath = await writeBundleFile(sampleBundle());

    const outcome = await verifyBundleFile(filePath, { json: true });
    const parsed = JSON.parse(outcome.output) as { status: string };

    expect(outcome.exitCode).toBe(0);
    expect(parsed.status).toBe('valid');
  });

  it('returns exit code 2 for a missing file', async () => {
    const outcome = await verifyBundleFile('/tmp/cyber-portfolio-does-not-exist.json');

    expect(outcome.exitCode).toBe(2);
    expect(outcome.output).toContain('Could not read bundle file');
  });

  it('formats invalid results with check counts and paths', () => {
    expect(
      formatVerificationResult({
        status: 'invalid',
        bundleId: 'bundle:test',
        authenticity: 'unsigned',
        summary: {
          evidenceRecords: 1,
          exceptions: 0,
          controls: 1,
          issues: 1,
          criticalIssues: 1,
        },
        checks: [
          { id: 'bundle-digest', label: 'Bundle digest', passed: false, detail: '1 issue found.' },
        ],
        issues: [
          {
            code: 'BUNDLE_DIGEST_MISMATCH',
            severity: 'critical',
            path: '$.manifest.bundleDigest',
            message: 'Bundle payload does not match the manifest digest.',
          },
        ],
      })
    ).toContain('$.manifest.bundleDigest');
  });
});
