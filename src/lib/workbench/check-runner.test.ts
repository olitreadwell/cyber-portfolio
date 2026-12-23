import { describe, expect, it } from 'vitest';
import { runSecurityChecks } from '@/lib/workbench/check-runner';
import type { CheckAdapter, CheckDefinition, TargetSnapshot } from '@/lib/workbench/types';

const target: TargetSnapshot = {
  id: 'target-1',
  name: 'Test target',
  capturedAt: '2026-12-20T00:00:00.000Z',
  files: {},
  settings: {},
};

const check: CheckDefinition = {
  id: 'check-1',
  controlIds: ['control-1'],
  title: 'Test check',
  mode: 'automated',
  adapterId: 'adapter-1',
  description: 'Runs a test check.',
};

describe('check runner', () => {
  it('records a thrown adapter as an error, never a pass', () => {
    const adapter: CheckAdapter = {
      adapterId: 'adapter-1',
      run: () => {
        throw new Error('fixture unavailable');
      },
    };

    const runs = runSecurityChecks({
      checks: [check],
      target,
      adapters: [adapter],
      runId: 'run-1',
      observedAt: '2026-12-23T00:00:00.000Z',
    });

    expect(runs[0]).toMatchObject({
      id: 'run-1:check-1',
      checkId: 'check-1',
      status: 'error',
      summary: 'Check could not run',
    });
    expect(runs[0]?.detail).toContain('fixture unavailable');
  });

  it('records a missing adapter as an error', () => {
    const runs = runSecurityChecks({
      checks: [check],
      target,
      adapters: [],
      runId: 'run-1',
      observedAt: '2026-12-23T00:00:00.000Z',
    });

    expect(runs[0]?.status).toBe('error');
    expect(runs[0]?.summary).toBe('Check adapter is missing');
  });
});
