import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { compareBundleFiles } from '@/lib/workbench/bundle-compare-cli';
import { buildDemoBundlePair } from '@/lib/workbench/demo-bundle-comparison';
import type { EvidenceBundle } from '@/lib/workbench/types';

const tempDirectories: string[] = [];

async function writeBundle(name: string, bundle: EvidenceBundle): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'cyber-portfolio-compare-'));
  tempDirectories.push(directory);
  const filePath = join(directory, name);
  await writeFile(filePath, JSON.stringify(bundle, null, 2), 'utf8');
  return filePath;
}

async function writeText(name: string, text: string): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'cyber-portfolio-compare-'));
  tempDirectories.push(directory);
  const filePath = join(directory, name);
  await writeFile(filePath, text, 'utf8');
  return filePath;
}

afterEach(async () => {
  await Promise.all(
    tempDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true }))
  );
});

describe('bundle compare CLI', () => {
  it('compares two valid bundle files as plain text', async () => {
    const { baseline, current } = buildDemoBundlePair();
    const baselinePath = await writeBundle('baseline.json', baseline);
    const currentPath = await writeBundle('current.json', current);

    const outcome = await compareBundleFiles(baselinePath, currentPath);

    expect(outcome.exitCode).toBe(0);
    expect(outcome.output).toContain('Status: CHANGED');
    expect(outcome.output).toContain('Coverage: 50% to 75% (+25 percentage points)');
    expect(outcome.comparison?.summary.controlChanges).toBe(3);
  });

  it('emits JSON when requested', async () => {
    const { baseline, current } = buildDemoBundlePair();
    const baselinePath = await writeBundle('baseline.json', baseline);
    const currentPath = await writeBundle('current.json', current);

    const outcome = await compareBundleFiles(baselinePath, currentPath, { json: true });
    const parsed = JSON.parse(outcome.output) as {
      status: string;
      summary: { controlChanges: number };
    };

    expect(outcome.exitCode).toBe(0);
    expect(parsed.status).toBe('changed');
    expect(parsed.summary.controlChanges).toBe(3);
  });

  it('emits a Markdown drift report when requested', async () => {
    const { baseline, current } = buildDemoBundlePair();
    const baselinePath = await writeBundle('baseline.json', baseline);
    const currentPath = await writeBundle('current.json', current);

    const outcome = await compareBundleFiles(baselinePath, currentPath, { markdown: true });

    expect(outcome.exitCode).toBe(0);
    expect(outcome.output).toContain('# Evidence drift report');
    expect(outcome.output).toContain('## Control status changes');
  });

  it('refuses a tampered current bundle with the verifier issue code', async () => {
    const { baseline, current } = buildDemoBundlePair();
    const tampered = structuredClone(current);
    tampered.ledger[0]!.summary = 'Edited outside the app';
    const baselinePath = await writeBundle('baseline.json', baseline);
    const currentPath = await writeBundle('current.json', tampered);

    const outcome = await compareBundleFiles(baselinePath, currentPath);

    expect(outcome.exitCode).toBe(1);
    expect(outcome.output).toContain('Current bundle failed integrity checks.');
    expect(outcome.output).toContain('CONTENT_HASH_MISMATCH');
    expect(outcome.comparison).toBeUndefined();
  });

  it('returns exit code 1 for invalid JSON', async () => {
    const { current } = buildDemoBundlePair();
    const baselinePath = await writeText('baseline.json', '{not json');
    const currentPath = await writeBundle('current.json', current);

    const outcome = await compareBundleFiles(baselinePath, currentPath);

    expect(outcome.exitCode).toBe(1);
    expect(outcome.output).toContain('Baseline bundle is not valid JSON.');
  });

  it('returns exit code 2 when either file is missing', async () => {
    const { baseline, current } = buildDemoBundlePair();
    const baselinePath = await writeBundle('baseline.json', baseline);
    const currentPath = await writeBundle('current.json', current);

    const missingBaseline = await compareBundleFiles(
      '/tmp/cyber-portfolio-missing-baseline.json',
      currentPath
    );
    const missingCurrent = await compareBundleFiles(
      baselinePath,
      '/tmp/cyber-portfolio-missing-current.json'
    );

    expect(missingBaseline.exitCode).toBe(2);
    expect(missingBaseline.output).toContain('Could not read baseline bundle file');
    expect(missingCurrent.exitCode).toBe(2);
    expect(missingCurrent.output).toContain('Could not read current bundle file');
  });
});
