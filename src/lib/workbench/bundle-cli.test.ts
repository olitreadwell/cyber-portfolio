import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { formatVerificationResult, verifyBundleFile } from '@/lib/workbench/bundle-cli';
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
    expect(outcome.output).toContain('Issues: 0');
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
