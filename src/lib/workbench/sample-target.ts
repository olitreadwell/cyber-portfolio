import type { CheckDefinition, TargetSnapshot } from '@/lib/workbench/types';

const sampleChecks: CheckDefinition[] = [
  {
    id: 'check-application-allowlist',
    controlIds: ['e8-application-control'],
    title: 'Application allowlist review',
    mode: 'automated',
    adapterId: 'application-allowlist',
    description: 'Checks that an allowlist policy exists and was reviewed in the last 90 days.',
  },
  {
    id: 'check-patch-applications',
    controlIds: ['e8-patch-applications'],
    title: 'Application dependency scan',
    mode: 'automated',
    adapterId: 'patch-applications',
    description: 'Checks for a lockfile and a dependency scan inside the last 14 days.',
  },
  {
    id: 'check-office-macros',
    controlIds: ['e8-office-macros'],
    title: 'Office macro policy',
    mode: 'automated',
    adapterId: 'office-macros',
    description: 'Checks that untrusted macros are blocked.',
  },
  {
    id: 'check-user-hardening',
    controlIds: ['e8-user-hardening'],
    title: 'Browser hardening policy',
    mode: 'automated',
    adapterId: 'browser-hardening',
    description: 'Checks that the browser hardening settings are present and enabled.',
  },
  {
    id: 'check-admin-review',
    controlIds: ['e8-admin-privileges'],
    title: 'Privileged access review',
    mode: 'manual',
    adapterId: 'manual-admin-review',
    description: 'Needs a signed review of privileged accounts from the last 90 days.',
  },
  {
    id: 'check-os-patching',
    controlIds: ['e8-patch-operating-systems'],
    title: 'Operating system patch age',
    mode: 'automated',
    adapterId: 'os-patching',
    description: 'Checks that the measured operating system patch age is 14 days or less.',
  },
  {
    id: 'check-mfa',
    controlIds: ['e8-mfa'],
    title: 'Multi-factor authentication enforcement',
    mode: 'automated',
    adapterId: 'mfa-enforcement',
    description: 'Checks that multi-factor authentication is enforced.',
  },
  {
    id: 'check-backup-restore',
    controlIds: ['e8-backups'],
    title: 'Backup restore test',
    mode: 'manual',
    adapterId: 'manual-backup-restore',
    description: 'Needs a successful restore test from the last 90 days.',
  },
];

const sampleTarget: TargetSnapshot = {
  id: 'sample-saas-snapshot',
  name: 'Sample SaaS workspace snapshot',
  capturedAt: '2026-12-20T00:00:00.000Z',
  files: {
    'package.json': JSON.stringify(
      {
        name: 'sample-saas',
        dependencies: {
          next: '16.4.6',
          react: '19.3.1',
        },
        scripts: {
          test: 'vitest run',
        },
      },
      null,
      2
    ),
    'pnpm-lock.yaml': "lockfileVersion: '9.0'\n",
    'security/application-allowlist.json': JSON.stringify(
      {
        mode: 'allowlist',
        lastReviewedAt: '2026-12-18T00:00:00.000Z',
      },
      null,
      2
    ),
    'security/browser-hardening.json': JSON.stringify(
      {
        blockInsecureDownloads: true,
        disableLegacyPlugins: true,
      },
      null,
      2
    ),
  },
  settings: {
    dependencyScanAgeDays: 5,
    macroPolicy: 'block-untrusted',
    osPatchAgeDays: 21,
    mfaEnforced: true,
    lastPrivilegedAccessReviewAt: null,
    lastRestoreTestAt: null,
  },
};

/**
 * Load the sample check definitions used by the workbench demo.
 *
 * @returns Check definitions in control pack order
 */
export function loadSampleChecks(): CheckDefinition[] {
  return sampleChecks.map((check) => ({ ...check, controlIds: [...check.controlIds] }));
}

/**
 * Load the bundled target snapshot used by the public demo.
 *
 * @returns A copy of the sample target
 */
export function loadSampleTarget(): TargetSnapshot {
  return {
    ...sampleTarget,
    files: { ...sampleTarget.files },
    settings: { ...sampleTarget.settings },
  };
}
