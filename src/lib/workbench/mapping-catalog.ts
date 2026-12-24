import type {
  MappingControl,
  MappingFramework,
  MappingPack,
} from '@/lib/workbench/control-mapping';

/**
 * Framework catalog used to resolve mapping references.
 *
 * Versioned ids are part of the contract. A new framework edition needs a new
 * id or a migration, because old mapping packs keep the old references.
 */
export const MAPPING_FRAMEWORKS: MappingFramework[] = [
  {
    id: 'essential-eight',
    name: 'ACSC Essential Eight',
    version: '2023',
    reference:
      'https://www.cyber.gov.au/resources-business-and-government/essential-cyber-security/essential-eight',
  },
  {
    id: 'iso-27001-2022',
    name: 'ISO/IEC 27001:2022 Annex A',
    version: '2022',
    reference: 'https://www.iso.org/standard/27001',
  },
  {
    id: 'nist-csf-2',
    name: 'NIST Cybersecurity Framework 2.0',
    version: '2.0',
    reference: 'https://www.nist.gov/cyberframework',
  },
  {
    id: 'soc-2',
    name: 'SOC 2 Trust Services Criteria',
    version: '2017 with 2022 points of focus',
    reference:
      'https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-2',
  },
];

/**
 * Target control catalog used by the demo crosswalk.
 *
 * Descriptions are short paraphrases for the demo. A control owner must check
 * the published framework text before using a mapping in a real assessment.
 */
export const MAPPING_CONTROLS: MappingControl[] = [
  {
    id: 'A.8.2',
    framework: 'iso-27001-2022',
    title: 'Privileged access rights',
    summary: 'Restricts and manages privileged access rights.',
  },
  {
    id: 'A.8.5',
    framework: 'iso-27001-2022',
    title: 'Secure authentication',
    summary: 'Requires secure authentication methods for user access.',
  },
  {
    id: 'A.8.7',
    framework: 'iso-27001-2022',
    title: 'Protection against malware',
    summary: 'Protects systems against malware across common execution paths.',
  },
  {
    id: 'A.8.8',
    framework: 'iso-27001-2022',
    title: 'Management of technical vulnerabilities',
    summary: 'Identifies and removes technical vulnerabilities within a timeframe.',
  },
  {
    id: 'A.8.9',
    framework: 'iso-27001-2022',
    title: 'Configuration management',
    summary: 'Defines and applies secure configuration baselines.',
  },
  {
    id: 'A.8.13',
    framework: 'iso-27001-2022',
    title: 'Information backup',
    summary: 'Maintains and tests backups of information.',
  },
  {
    id: 'A.8.19',
    framework: 'iso-27001-2022',
    title: 'Installation of software on operational systems',
    summary: 'Controls installation and use of software on operational systems.',
  },
  {
    id: 'PR.AA-03',
    framework: 'nist-csf-2',
    title: 'Users are authenticated',
    summary: 'Authenticates users, services, and hardware before access.',
  },
  {
    id: 'PR.AA-05',
    framework: 'nist-csf-2',
    title: 'Access permissions are managed',
    summary: 'Defines and manages permissions, entitlements, and authorizations.',
  },
  {
    id: 'PR.DS-11',
    framework: 'nist-csf-2',
    title: 'Backups are created and tested',
    summary: 'Creates, protects, maintains, and tests backups of data.',
  },
  {
    id: 'PR.PS-01',
    framework: 'nist-csf-2',
    title: 'Configuration management is applied',
    summary: 'Applies configuration management practices to software and hardware.',
  },
  {
    id: 'PR.PS-02',
    framework: 'nist-csf-2',
    title: 'Software is maintained',
    summary: 'Maintains, replaces, and removes software commensurate with risk.',
  },
  {
    id: 'PR.PS-05',
    framework: 'nist-csf-2',
    title: 'Unauthorized software is prevented',
    summary: 'Prevents installation and execution of unauthorized software.',
  },
  {
    id: 'ID.RA-01',
    framework: 'nist-csf-2',
    title: 'Vulnerabilities are identified',
    summary: 'Identifies, validates, and records vulnerabilities in assets.',
  },
  {
    id: 'CC6.1',
    framework: 'soc-2',
    title: 'Logical access security',
    summary: 'Restricts logical access through authentication and access controls.',
  },
  {
    id: 'CC6.3',
    framework: 'soc-2',
    title: 'Role-based access and least privilege',
    summary: 'Authorizes and manages role-based access with least privilege.',
  },
  {
    id: 'CC6.6',
    framework: 'soc-2',
    title: 'External threats',
    summary: 'Addresses threats from outside the system boundary.',
  },
  {
    id: 'CC6.8',
    framework: 'soc-2',
    title: 'Malicious software prevention',
    summary: 'Prevents or detects unauthorized or malicious software.',
  },
  {
    id: 'CC7.1',
    framework: 'soc-2',
    title: 'Configuration changes and vulnerabilities',
    summary: 'Detects configuration changes and vulnerabilities that need action.',
  },
  {
    id: 'A1.2',
    framework: 'soc-2',
    title: 'Backup and recovery',
    summary: 'Provides backup and recovery capability for data and systems.',
  },
];

/**
 * Demo crosswalk from the Essential Eight pack to three target frameworks.
 *
 * The crosswalk is illustrative. A control owner must review every rationale
 * before using it as a compliance claim.
 */
export const DEMO_MAPPING_PACK: MappingPack = {
  id: 'essential-eight-crosswalk-demo',
  name: 'Essential Eight crosswalk demo',
  version: '1.0.0',
  sourceFramework: 'essential-eight',
  targetFrameworks: ['iso-27001-2022', 'nist-csf-2', 'soc-2'],
  mappings: [
    {
      id: 'map-e8-application-control-iso-8-19',
      sourceControlId: 'e8-application-control',
      targetFramework: 'iso-27001-2022',
      targetControlId: 'A.8.19',
      coverage: 'full',
      rationale:
        'Controls installation of software on operational systems, which supports an application allowlist.',
    },
    {
      id: 'map-e8-application-control-nist-ps-05',
      sourceControlId: 'e8-application-control',
      targetFramework: 'nist-csf-2',
      targetControlId: 'PR.PS-05',
      coverage: 'full',
      rationale: 'Prevents installation and execution of unauthorized software.',
    },
    {
      id: 'map-e8-application-control-soc-cc6-8',
      sourceControlId: 'e8-application-control',
      targetFramework: 'soc-2',
      targetControlId: 'CC6.8',
      coverage: 'full',
      rationale: 'Prevents or detects unauthorized or malicious software.',
    },
    {
      id: 'map-e8-patch-applications-iso-8-8',
      sourceControlId: 'e8-patch-applications',
      targetFramework: 'iso-27001-2022',
      targetControlId: 'A.8.8',
      coverage: 'full',
      rationale: 'Manages technical vulnerabilities in applications within a defined timeframe.',
    },
    {
      id: 'map-e8-patch-applications-nist-ps-02',
      sourceControlId: 'e8-patch-applications',
      targetFramework: 'nist-csf-2',
      targetControlId: 'PR.PS-02',
      coverage: 'full',
      rationale: 'Maintains, replaces, and removes software commensurate with risk.',
    },
    {
      id: 'map-e8-patch-applications-soc-cc7-1',
      sourceControlId: 'e8-patch-applications',
      targetFramework: 'soc-2',
      targetControlId: 'CC7.1',
      coverage: 'full',
      rationale: 'Detects configuration changes and vulnerabilities that need remediation.',
    },
    {
      id: 'map-e8-office-macros-iso-8-7',
      sourceControlId: 'e8-office-macros',
      targetFramework: 'iso-27001-2022',
      targetControlId: 'A.8.7',
      coverage: 'full',
      rationale: 'Protects against malware, including macro-based execution paths.',
    },
    {
      id: 'map-e8-office-macros-nist-ps-01',
      sourceControlId: 'e8-office-macros',
      targetFramework: 'nist-csf-2',
      targetControlId: 'PR.PS-01',
      coverage: 'full',
      rationale: 'Applies configuration management practices to software settings.',
    },
    {
      id: 'map-e8-office-macros-soc-cc6-8',
      sourceControlId: 'e8-office-macros',
      targetFramework: 'soc-2',
      targetControlId: 'CC6.8',
      coverage: 'full',
      rationale:
        'Prevents or detects unauthorized or malicious software, including untrusted macros.',
    },
    {
      id: 'map-e8-user-hardening-iso-8-9',
      sourceControlId: 'e8-user-hardening',
      targetFramework: 'iso-27001-2022',
      targetControlId: 'A.8.9',
      coverage: 'full',
      rationale: 'Manages secure configuration of browsers and user applications.',
    },
    {
      id: 'map-e8-user-hardening-nist-ps-01',
      sourceControlId: 'e8-user-hardening',
      targetFramework: 'nist-csf-2',
      targetControlId: 'PR.PS-01',
      coverage: 'full',
      rationale: 'Applies configuration management practices to user applications.',
    },
    {
      id: 'map-e8-user-hardening-soc-cc6-6',
      sourceControlId: 'e8-user-hardening',
      targetFramework: 'soc-2',
      targetControlId: 'CC6.6',
      coverage: 'partial',
      rationale:
        'Addresses external threats broadly, but does not name browser hardening settings.',
    },
    {
      id: 'map-e8-admin-privileges-iso-8-2',
      sourceControlId: 'e8-admin-privileges',
      targetFramework: 'iso-27001-2022',
      targetControlId: 'A.8.2',
      coverage: 'full',
      rationale: 'Restricts and manages privileged access rights.',
    },
    {
      id: 'map-e8-admin-privileges-nist-aa-05',
      sourceControlId: 'e8-admin-privileges',
      targetFramework: 'nist-csf-2',
      targetControlId: 'PR.AA-05',
      coverage: 'full',
      rationale: 'Defines and manages access permissions and entitlements.',
    },
    {
      id: 'map-e8-admin-privileges-soc-cc6-3',
      sourceControlId: 'e8-admin-privileges',
      targetFramework: 'soc-2',
      targetControlId: 'CC6.3',
      coverage: 'full',
      rationale: 'Authorizes and manages role-based access with least privilege.',
    },
    {
      id: 'map-e8-patch-os-iso-8-8',
      sourceControlId: 'e8-patch-operating-systems',
      targetFramework: 'iso-27001-2022',
      targetControlId: 'A.8.8',
      coverage: 'full',
      rationale:
        'Manages technical vulnerabilities in operating systems within a defined timeframe.',
    },
    {
      id: 'map-e8-patch-os-nist-ps-02',
      sourceControlId: 'e8-patch-operating-systems',
      targetFramework: 'nist-csf-2',
      targetControlId: 'PR.PS-02',
      coverage: 'full',
      rationale: 'Maintains and replaces operating system software commensurate with risk.',
    },
    {
      id: 'map-e8-patch-os-soc-cc7-1',
      sourceControlId: 'e8-patch-operating-systems',
      targetFramework: 'soc-2',
      targetControlId: 'CC7.1',
      coverage: 'full',
      rationale: 'Detects configuration changes and vulnerabilities that need remediation.',
    },
    {
      id: 'map-e8-mfa-iso-8-5',
      sourceControlId: 'e8-mfa',
      targetFramework: 'iso-27001-2022',
      targetControlId: 'A.8.5',
      coverage: 'full',
      rationale: 'Requires secure authentication methods for user access.',
    },
    {
      id: 'map-e8-mfa-nist-aa-03',
      sourceControlId: 'e8-mfa',
      targetFramework: 'nist-csf-2',
      targetControlId: 'PR.AA-03',
      coverage: 'full',
      rationale: 'Authenticates users, services, and hardware before access.',
    },
    {
      id: 'map-e8-mfa-soc-cc6-1',
      sourceControlId: 'e8-mfa',
      targetFramework: 'soc-2',
      targetControlId: 'CC6.1',
      coverage: 'full',
      rationale: 'Restricts logical access through authentication and access controls.',
    },
    {
      id: 'map-e8-backups-iso-8-13',
      sourceControlId: 'e8-backups',
      targetFramework: 'iso-27001-2022',
      targetControlId: 'A.8.13',
      coverage: 'full',
      rationale: 'Maintains and tests information backups.',
    },
    {
      id: 'map-e8-backups-nist-ds-11',
      sourceControlId: 'e8-backups',
      targetFramework: 'nist-csf-2',
      targetControlId: 'PR.DS-11',
      coverage: 'full',
      rationale: 'Creates, protects, maintains, and tests backups of data.',
    },
    {
      id: 'map-e8-backups-soc-a1-2',
      sourceControlId: 'e8-backups',
      targetFramework: 'soc-2',
      targetControlId: 'A1.2',
      coverage: 'full',
      rationale: 'Provides backup and recovery capability for data and systems.',
    },
  ],
};
