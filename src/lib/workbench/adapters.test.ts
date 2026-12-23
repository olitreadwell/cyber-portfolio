import { describe, expect, it } from 'vitest';
import { createDefaultAdapters } from '@/lib/workbench/adapters';
import { runSecurityChecks } from '@/lib/workbench/check-runner';
import { loadSampleChecks, loadSampleTarget } from '@/lib/workbench/sample-target';

describe('default check adapters', () => {
  it('runs the sample target and returns a visible gap plus manual checks', () => {
    const runs = runSecurityChecks({
      checks: loadSampleChecks(),
      target: loadSampleTarget(),
      adapters: createDefaultAdapters(),
      runId: 'sample',
      observedAt: '2026-12-23T00:00:00.000Z',
    });

    expect(runs.filter((run) => run.status === 'pass')).toHaveLength(5);
    expect(runs.filter((run) => run.status === 'fail')).toHaveLength(1);
    expect(runs.filter((run) => run.status === 'manual')).toHaveLength(2);
    expect(runs.find((run) => run.checkId === 'check-os-patching')?.summary).toContain('21 days');
  });

  it('turns malformed allowlist JSON into a failed check', () => {
    const target = loadSampleTarget();
    target.files['security/application-allowlist.json'] = '{not-json';
    const checks = loadSampleChecks().filter((check) => check.id === 'check-application-allowlist');

    const runs = runSecurityChecks({
      checks,
      target,
      adapters: createDefaultAdapters(),
      runId: 'malformed',
      observedAt: '2026-12-23T00:00:00.000Z',
    });

    expect(runs[0]?.status).toBe('fail');
    expect(runs[0]?.summary).toContain('could not be read');
  });

  it('reports failed branches for each automated adapter', () => {
    const checks = loadSampleChecks();
    const runCheck = (
      id: string,
      mutate: (target: ReturnType<typeof loadSampleTarget>) => void
    ) => {
      const target = loadSampleTarget();
      mutate(target);
      const [run] = runSecurityChecks({
        checks: checks.filter((check) => check.id === id),
        target,
        adapters: createDefaultAdapters(),
        runId: 'fail-branch',
        observedAt: '2026-12-23T00:00:00.000Z',
      });
      return run;
    };

    expect(
      runCheck('check-application-allowlist', (target) => {
        target.files['security/application-allowlist.json'] = JSON.stringify({
          mode: 'allowlist',
          lastReviewedAt: '2020-01-01T00:00:00.000Z',
        });
      })?.summary
    ).toBe('Allowlist review is older than 90 days');
    expect(
      runCheck('check-patch-applications', (target) => {
        delete target.files['package.json'];
      })?.summary
    ).toBe('package.json is missing');
    expect(
      runCheck('check-patch-applications', (target) => {
        delete target.files['pnpm-lock.yaml'];
      })?.summary
    ).toBe('Dependency lockfile is missing');
    expect(
      runCheck('check-patch-applications', (target) => {
        target.settings.dependencyScanAgeDays = 30;
      })?.summary
    ).toBe('Dependency scan is older than 14 days');
    expect(
      runCheck('check-office-macros', (target) => {
        target.settings.macroPolicy = 'allow-all';
      })?.summary
    ).toBe('Untrusted Office macros are not blocked');
    expect(
      runCheck('check-user-hardening', (target) => {
        target.files['security/browser-hardening.json'] = JSON.stringify({
          blockInsecureDownloads: false,
          disableLegacyPlugins: true,
        });
      })?.summary
    ).toBe('Browser hardening settings are incomplete');
    expect(
      runCheck('check-user-hardening', (target) => {
        delete target.files['security/browser-hardening.json'];
      })?.summary
    ).toBe('Browser hardening file could not be read');
    expect(
      runCheck('check-mfa', (target) => {
        target.settings.mfaEnforced = false;
      })?.summary
    ).toBe('Multi-factor authentication is not enforced');
    expect(
      runCheck('check-os-patching', (target) => {
        target.settings.osPatchAgeDays = 7;
      })?.summary
    ).toBe('Operating system patch age is within 14 days');
  });
});
