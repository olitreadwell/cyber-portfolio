import { describe, expect, it } from 'vitest';
import { loadControlPack } from '@/lib/workbench/control-pack';
import { loadSampleChecks, loadSampleTarget } from '@/lib/workbench/sample-target';

describe('sample target', () => {
  it('supports every Essential Eight control with at least one check', () => {
    const pack = loadControlPack('essential-eight-demo');
    const checks = loadSampleChecks();
    const checkedControlIds = new Set(checks.flatMap((check) => check.controlIds));

    for (const control of pack.controls) {
      expect(checkedControlIds.has(control.id)).toBe(true);
    }
  });

  it('includes automated and manual checks against a bundled snapshot', () => {
    const checks = loadSampleChecks();
    const target = loadSampleTarget();

    expect(checks.filter((check) => check.mode === 'automated').length).toBeGreaterThanOrEqual(5);
    expect(checks.filter((check) => check.mode === 'manual').length).toBeGreaterThanOrEqual(2);
    expect(target.files['package.json']).toContain('"dependencies"');
    expect(target.settings.mfaEnforced).toBe(true);
  });
});
