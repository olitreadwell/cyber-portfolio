import { z } from 'zod';
import type { ControlPack } from '@/lib/workbench/types';
import { CONTROL_FRAMEWORKS } from '@/lib/workbench/types';

const controlDefinitionSchema = z.object({
  id: z.string().min(1),
  framework: z.enum(CONTROL_FRAMEWORKS),
  title: z.string().min(1),
  outcome: z.string().min(1),
  evidenceExpectation: z.string().min(1),
  reference: z.string().min(1).optional(),
});

const controlPackSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  version: z.string().min(1),
  framework: z.enum(CONTROL_FRAMEWORKS),
  controls: z.array(controlDefinitionSchema).min(1),
});

const essentialEightPack: ControlPack = {
  id: 'essential-eight-demo',
  name: 'Essential Eight demo pack',
  version: '1.0.0',
  framework: 'essential-eight',
  controls: [
    {
      id: 'e8-application-control',
      framework: 'essential-eight',
      title: 'Application control',
      outcome: 'Only approved applications can run on user workstations.',
      evidenceExpectation: 'An allowlist policy and a review date inside the last 90 days.',
      reference:
        'https://www.cyber.gov.au/resources-business-and-government/essential-cyber-security/essential-eight',
    },
    {
      id: 'e8-patch-applications',
      framework: 'essential-eight',
      title: 'Patch applications',
      outcome: 'Known application vulnerabilities are patched within a set window.',
      evidenceExpectation: 'A dependency lockfile and a recent vulnerability scan result.',
    },
    {
      id: 'e8-office-macros',
      framework: 'essential-eight',
      title: 'Configure Microsoft Office macro settings',
      outcome: 'Untrusted macros cannot run from the internet or email.',
      evidenceExpectation: 'A policy setting that blocks untrusted macros.',
    },
    {
      id: 'e8-user-hardening',
      framework: 'essential-eight',
      title: 'User application hardening',
      outcome: 'Browsers and common applications are configured to resist common attacks.',
      evidenceExpectation: 'A browser hardening configuration with the required controls enabled.',
    },
    {
      id: 'e8-admin-privileges',
      framework: 'essential-eight',
      title: 'Restrict administrative privileges',
      outcome: 'Privileged access is limited, reviewed, and separated from daily work.',
      evidenceExpectation: 'A privileged account review signed off inside the last 90 days.',
    },
    {
      id: 'e8-patch-operating-systems',
      framework: 'essential-eight',
      title: 'Patch operating systems',
      outcome: 'Operating system vulnerabilities are patched within a set window.',
      evidenceExpectation: 'A measured patch age below the target threshold.',
    },
    {
      id: 'e8-mfa',
      framework: 'essential-eight',
      title: 'Multi-factor authentication',
      outcome: 'Users must present more than one factor before access is granted.',
      evidenceExpectation: 'A policy setting that enforces multi-factor authentication.',
    },
    {
      id: 'e8-backups',
      framework: 'essential-eight',
      title: 'Regular backups',
      outcome: 'Important data can be restored after loss or ransomware.',
      evidenceExpectation: 'A successful restore test recorded inside the last 90 days.',
    },
  ],
};

const packs = new Map<string, ControlPack>([[essentialEightPack.id, essentialEightPack]]);

/**
 * Validate a control pack before it reaches the runner or report builder.
 *
 * @param pack - Pack to validate
 * @returns The same pack when valid
 */
export function validateControlPack(pack: ControlPack): ControlPack {
  const parsed = controlPackSchema.parse(pack);
  const ids = new Set<string>();

  for (const control of parsed.controls) {
    if (ids.has(control.id)) {
      throw new Error(`duplicate control id: ${control.id}`);
    }
    ids.add(control.id);
  }

  return parsed;
}

/**
 * Load a known control pack by id.
 *
 * @param packId - Pack identifier
 * @returns The validated control pack
 */
export function loadControlPack(packId: string): ControlPack {
  const pack = packs.get(packId);
  if (!pack) {
    throw new Error(`unknown control pack: ${packId}`);
  }
  return validateControlPack(pack);
}
