import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { formatThreatModelResult, validateThreatModelFile } from '@/lib/workbench/threat-model-cli';
import { buildBrokenThreatModel, buildDemoThreatModel } from '@/lib/workbench/demo-threat-model';
import { validateThreatModel } from '@/lib/workbench/threat-model';

const tempDirectories: string[] = [];

async function writeModel(name: string, value: unknown): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'cyber-portfolio-threat-'));
  tempDirectories.push(directory);
  const filePath = join(directory, name);
  await writeFile(filePath, JSON.stringify(value, null, 2), 'utf8');
  return filePath;
}

afterEach(async () => {
  await Promise.all(
    tempDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true }))
  );
});

describe('threat model CLI', () => {
  it('accepts the clean demo model with exit code 0', async () => {
    const filePath = await writeModel('threat-model.json', buildDemoThreatModel());

    const outcome = await validateThreatModelFile(filePath);

    expect(outcome.exitCode).toBe(0);
    expect(outcome.output).toContain('Status: VALID');
    expect(outcome.output).toContain('Threats: 9');
    expect(outcome.output).toContain('Mitigated: 8');
    expect(outcome.output).toContain('Accepted: 1');
    expect(outcome.output).toContain('Issues: 0');
  });

  it('rejects the broken demo model with issue paths and exit code 1', async () => {
    const filePath = await writeModel('broken-model.json', buildBrokenThreatModel());

    const outcome = await validateThreatModelFile(filePath);

    expect(outcome.exitCode).toBe(1);
    expect(outcome.output).toContain('Status: INVALID');
    expect(outcome.output).toContain('UNKNOWN_ASSET_REFERENCE');
    expect(outcome.output).toContain('$.threats[0].assetId');
    expect(outcome.result?.status).toBe('invalid');
  });

  it('emits JSON when requested', async () => {
    const filePath = await writeModel('threat-model.json', buildDemoThreatModel());

    const outcome = await validateThreatModelFile(filePath, { json: true });
    const parsed = JSON.parse(outcome.output) as { status: string; summary: { threats: number } };

    expect(outcome.exitCode).toBe(0);
    expect(parsed.status).toBe('valid');
    expect(parsed.summary.threats).toBe(9);
  });

  it('returns exit code 1 for invalid JSON and invalid model shape', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'cyber-portfolio-threat-'));
    tempDirectories.push(directory);
    const badJsonPath = join(directory, 'bad.json');
    const badShapePath = join(directory, 'shape.json');
    await writeFile(badJsonPath, '{not json', 'utf8');
    await writeFile(badShapePath, JSON.stringify({ schemaVersion: 1 }), 'utf8');

    const badJson = await validateThreatModelFile(badJsonPath);
    const badShape = await validateThreatModelFile(badShapePath);

    expect(badJson.exitCode).toBe(1);
    expect(badJson.output).toContain('INVALID_JSON');
    expect(badShape.exitCode).toBe(1);
    expect(badShape.output).toContain('INVALID_MODEL_SHAPE');
  });

  it('returns exit code 2 for a missing file', async () => {
    const outcome = await validateThreatModelFile(
      '/tmp/cyber-portfolio-threat-model-does-not-exist.json'
    );

    expect(outcome.exitCode).toBe(2);
    expect(outcome.output).toContain('Could not read threat model file');
  });

  it('formats a result with issues and category coverage', () => {
    const result = validateThreatModel(buildBrokenThreatModel());

    expect(formatThreatModelResult(result)).toContain('Status: INVALID');
    expect(formatThreatModelResult(result)).toContain('EXPIRED_RISK_ACCEPTANCE');
  });
});
