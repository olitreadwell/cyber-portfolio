import type { CheckAdapter, CheckObservation, TargetSnapshot } from '@/lib/workbench/types';

const DAY_MS = 24 * 60 * 60 * 1000;

function parseJsonObject(value: string | undefined): Record<string, unknown> | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

function isRecentWithinDays(earlierIso: unknown, laterIso: string, days: number): boolean {
  if (typeof earlierIso !== 'string') return false;
  const earlier = Date.parse(earlierIso);
  const later = Date.parse(laterIso);
  if (Number.isNaN(earlier) || Number.isNaN(later) || earlier > later) return false;
  return later - earlier <= days * DAY_MS;
}

function fail(summary: string, detail: string, source: string): CheckObservation {
  return { status: 'fail', summary, detail, source };
}

function pass(summary: string, detail: string, source: string): CheckObservation {
  return { status: 'pass', summary, detail, source };
}

function readAllowlist({ target }: { target: TargetSnapshot }): CheckObservation {
  const source = `snapshot:${target.id}#security/application-allowlist.json`;
  const parsed = parseJsonObject(target.files['security/application-allowlist.json']);
  if (!parsed) {
    return fail(
      'Allowlist file could not be read',
      'Missing or invalid security/application-allowlist.json.',
      source
    );
  }
  if (parsed.mode !== 'allowlist') {
    return fail('Application mode is not allowlist', 'Mode must be allowlist.', source);
  }
  if (!isRecentWithinDays(parsed.lastReviewedAt, target.capturedAt, 90)) {
    return fail(
      'Allowlist review is older than 90 days',
      `Last reviewed ${String(parsed.lastReviewedAt)}.`,
      source
    );
  }
  return pass(
    'Application allowlist reviewed within 90 days',
    `Mode is allowlist. Last reviewed ${String(parsed.lastReviewedAt)}.`,
    source
  );
}

function readApplicationPatching({ target }: { target: TargetSnapshot }): CheckObservation {
  const source = `snapshot:${target.id}#package.json`;
  if (!target.files['package.json']) {
    return fail('package.json is missing', 'The target snapshot has no package.json.', source);
  }
  if (!target.files['pnpm-lock.yaml']) {
    return fail(
      'Dependency lockfile is missing',
      'The target snapshot has no pnpm-lock.yaml.',
      source
    );
  }
  const scanAge = target.settings.dependencyScanAgeDays;
  if (typeof scanAge !== 'number' || scanAge > 14) {
    return fail(
      'Dependency scan is older than 14 days',
      `Measured scan age is ${String(scanAge)} days.`,
      source
    );
  }
  return pass(
    'Application dependency scan is current',
    `Last dependency scan was ${scanAge} days before the snapshot.`,
    source
  );
}

function readOfficeMacros({ target }: { target: TargetSnapshot }): CheckObservation {
  const source = `snapshot:${target.id}#settings.macroPolicy`;
  if (target.settings.macroPolicy !== 'block-untrusted') {
    return fail(
      'Untrusted Office macros are not blocked',
      `Macro policy is ${String(target.settings.macroPolicy)}.`,
      source
    );
  }
  return pass('Untrusted Office macros are blocked', 'Macro policy is block-untrusted.', source);
}

function readBrowserHardening({ target }: { target: TargetSnapshot }): CheckObservation {
  const source = `snapshot:${target.id}#security/browser-hardening.json`;
  const parsed = parseJsonObject(target.files['security/browser-hardening.json']);
  if (!parsed) {
    return fail(
      'Browser hardening file could not be read',
      'Missing or invalid security/browser-hardening.json.',
      source
    );
  }
  if (parsed.blockInsecureDownloads !== true || parsed.disableLegacyPlugins !== true) {
    return fail(
      'Browser hardening settings are incomplete',
      'Both blockInsecureDownloads and disableLegacyPlugins must be true.',
      source
    );
  }
  return pass(
    'Browser hardening settings are enabled',
    'Insecure downloads are blocked and legacy plugins are disabled.',
    source
  );
}

function readOsPatching({ target }: { target: TargetSnapshot }): CheckObservation {
  const source = `snapshot:${target.id}#settings.osPatchAgeDays`;
  const age = target.settings.osPatchAgeDays;
  if (typeof age !== 'number' || age > 14) {
    return fail(
      `Operating system patch age is ${String(age)} days`,
      'Threshold is 14 days.',
      source
    );
  }
  return pass(
    'Operating system patch age is within 14 days',
    `Measured patch age is ${age} days.`,
    source
  );
}

function readMfaEnforcement({ target }: { target: TargetSnapshot }): CheckObservation {
  const source = `snapshot:${target.id}#settings.mfaEnforced`;
  if (target.settings.mfaEnforced !== true) {
    return fail('Multi-factor authentication is not enforced', 'MFA policy is off.', source);
  }
  return pass('Multi-factor authentication is enforced', 'MFA policy is enabled.', source);
}

function manualAdminReview(): CheckObservation {
  return {
    status: 'manual',
    summary: 'Manual privileged access review needed',
    detail: 'Attach a signed privileged account review from the last 90 days, then accept it.',
    source: 'manual:privileged-access-review',
  };
}

function manualBackupRestore(): CheckObservation {
  return {
    status: 'manual',
    summary: 'Manual backup restore test needed',
    detail: 'Attach a successful restore test from the last 90 days, then accept it.',
    source: 'manual:backup-restore',
  };
}

/**
 * Build the default adapter set for the sample workbench.
 *
 * @returns Check adapters keyed by adapter id
 */
export function createDefaultAdapters(): CheckAdapter[] {
  return [
    { adapterId: 'application-allowlist', run: readAllowlist },
    { adapterId: 'patch-applications', run: readApplicationPatching },
    { adapterId: 'office-macros', run: readOfficeMacros },
    { adapterId: 'browser-hardening', run: readBrowserHardening },
    { adapterId: 'manual-admin-review', run: manualAdminReview },
    { adapterId: 'os-patching', run: readOsPatching },
    { adapterId: 'mfa-enforcement', run: readMfaEnforcement },
    { adapterId: 'manual-backup-restore', run: manualBackupRestore },
  ];
}
