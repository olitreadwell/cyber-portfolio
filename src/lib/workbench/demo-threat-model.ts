import type { ThreatModel } from '@/lib/workbench/threat-model-types';

function buildModel(): ThreatModel {
  return {
    schemaVersion: 1,
    id: 'portfolio-threat-model',
    name: 'Cyber portfolio threat model',
    version: '1.0.0',
    assessedAt: '2026-12-24T00:00:00.000Z',
    assets: [
      {
        id: 'evidence-bundle',
        name: 'Evidence bundle',
        description: 'Exported JSON package with ledger, report, manifest, and optional signature.',
        owner: 'Security lead',
      },
      {
        id: 'signing-key',
        name: 'Ed25519 private key',
        description: 'Local key used to sign an evidence bundle.',
        owner: 'Platform lead',
      },
      {
        id: 'trust-store',
        name: 'Reviewer trust store',
        description: 'Public keys the reviewer accepts for bundle signatures.',
        owner: 'Security reviewer',
      },
      {
        id: 'browser-verifier',
        name: 'Browser verifier',
        description: 'Local verifier that parses untrusted bundle JSON.',
        owner: 'Frontend lead',
      },
      {
        id: 'cli-tools',
        name: 'Signing and verification CLI',
        description: 'Local commands that read bundle and key files.',
        owner: 'Developer',
      },
    ],
    boundaries: [
      {
        id: 'browser-to-bundle',
        name: 'Browser verifier to untrusted bundle',
        description: 'The browser parses JSON supplied by another party.',
        from: 'Browser verifier',
        to: 'Evidence bundle',
      },
      {
        id: 'cli-to-key-file',
        name: 'Signing CLI to private key file',
        description: 'The signer reads a secret key from local storage.',
        from: 'Signing CLI',
        to: 'Owner-only key file',
      },
      {
        id: 'reviewer-to-trust-store',
        name: 'Reviewer workstation to trust store',
        description: 'The verifier loads accepted public keys from reviewer-controlled storage.',
        from: 'Reviewer workstation',
        to: 'Trust store JSON',
      },
      {
        id: 'bundle-to-ledger',
        name: 'Exported bundle to evidence ledger',
        description: 'The bundle carries ledger records and review decisions.',
        from: 'Exported bundle',
        to: 'Append-only evidence ledger',
      },
    ],
    threats: [
      {
        id: 'bundle-tamper',
        title: 'Bundle tampering',
        category: 'tampering',
        assetId: 'evidence-bundle',
        boundaryId: 'browser-to-bundle',
        scenario: 'Someone edits evidence or a review decision and rewrites the stored hashes.',
        impact: 'A reviewer trusts evidence that no longer matches the ledger.',
        likelihood: 'high',
        residualRisk: 'low',
        status: 'mitigated',
        owner: 'Security lead',
        mitigations: [
          {
            id: 'manifest-digests',
            description: 'Recompute record, exception, report, and bundle digests.',
            verification: 'src/lib/workbench/evidence-bundle-verifier.test.ts',
          },
          {
            id: 'signature-check',
            description: 'Verify an Ed25519 signature against a reviewer trust store.',
            verification: 'src/lib/workbench/bundle-signature.test.ts',
          },
        ],
      },
      {
        id: 'report-drift',
        title: 'Report drift',
        category: 'tampering',
        assetId: 'evidence-bundle',
        boundaryId: 'browser-to-bundle',
        scenario: 'A stored report changes while the ledger stays the same.',
        impact: 'Coverage and control status differ from the evidence.',
        likelihood: 'medium',
        residualRisk: 'low',
        status: 'mitigated',
        owner: 'Security lead',
        mitigations: [
          {
            id: 'derived-report',
            description: 'Derive the report from the ledger and exceptions during verification.',
            verification: 'src/lib/workbench/report-builder.test.ts',
          },
          {
            id: 'report-digest',
            description: 'Compare the stored report against the manifest digest.',
            verification: 'src/lib/workbench/evidence-bundle-verifier.test.ts',
          },
        ],
      },
      {
        id: 'ledger-rewrite',
        title: 'Ledger history rewrite',
        category: 'repudiation',
        assetId: 'evidence-bundle',
        boundaryId: 'bundle-to-ledger',
        scenario: 'A previous evidence record or review disappears from the exported ledger.',
        impact: 'The audit trail loses what happened earlier.',
        likelihood: 'medium',
        residualRisk: 'low',
        status: 'mitigated',
        owner: 'Security lead',
        mitigations: [
          {
            id: 'append-only-ledger',
            description: 'Corrections create new records instead of changing history.',
            verification: 'src/lib/workbench/evidence-ledger.test.ts',
          },
          {
            id: 'full-record-digests',
            description: 'Digest every full record in ledger order.',
            verification: 'src/lib/workbench/evidence-bundle.test.ts',
          },
        ],
      },
      {
        id: 'private-key-exposure',
        title: 'Private key exposure',
        category: 'information-disclosure',
        assetId: 'signing-key',
        boundaryId: 'cli-to-key-file',
        scenario: 'The signing command prints or logs private key bytes.',
        impact: 'Another party can sign bundles as the trusted signer.',
        likelihood: 'medium',
        residualRisk: 'low',
        status: 'mitigated',
        owner: 'Platform lead',
        mitigations: [
          {
            id: 'no-key-output',
            description: 'Never include key bytes in command output or errors.',
            verification: 'src/lib/workbench/bundle-signing-cli.test.ts',
          },
          {
            id: 'local-key-file',
            description: 'Keep the key in a local file outside the repository.',
            verification: 'scripts/security-checks.sh',
          },
        ],
      },
      {
        id: 'key-file-permission-bypass',
        title: 'Key file permission bypass',
        category: 'elevation-of-privilege',
        assetId: 'signing-key',
        boundaryId: 'cli-to-key-file',
        scenario: 'The signer accepts a key file readable by other local users.',
        impact: 'Another local user can read the key and sign bundles.',
        likelihood: 'medium',
        residualRisk: 'low',
        status: 'mitigated',
        owner: 'Platform lead',
        mitigations: [
          {
            id: 'owner-only-check',
            description: 'Refuse group or world permission bits before reading the key.',
            verification: 'src/lib/workbench/bundle-signing-cli.test.ts',
          },
          {
            id: 'signature-self-check',
            description: 'Self-check the generated signature before writing output.',
            verification: 'src/lib/workbench/bundle-signing-cli.ts',
          },
        ],
      },
      {
        id: 'self-signed-bundle',
        title: 'Self-signed bundle',
        category: 'spoofing',
        assetId: 'trust-store',
        boundaryId: 'reviewer-to-trust-store',
        scenario: 'A bundle carries its own public key and appears authentic.',
        impact: 'An attacker vouches for their own bundle.',
        likelihood: 'high',
        residualRisk: 'low',
        status: 'mitigated',
        owner: 'Security reviewer',
        mitigations: [
          {
            id: 'external-trust-store',
            description: 'Take trusted public keys from a separate reviewer trust store.',
            verification: 'src/lib/workbench/bundle-signature.test.ts',
          },
          {
            id: 'no-embedded-key',
            description: 'Never read a public key from the bundle itself.',
            verification: 'src/lib/workbench/evidence-bundle-verifier.test.ts',
          },
        ],
      },
      {
        id: 'rotation-window-bypass',
        title: 'Rotation window bypass',
        category: 'spoofing',
        assetId: 'trust-store',
        boundaryId: 'reviewer-to-trust-store',
        scenario: 'A signature from an expired or revoked key passes verification.',
        impact: 'A retired signer still authenticates bundles.',
        likelihood: 'medium',
        residualRisk: 'low',
        status: 'mitigated',
        owner: 'Security reviewer',
        mitigations: [
          {
            id: 'validity-window',
            description: 'Check the signing time against the key validity window.',
            verification: 'src/lib/workbench/bundle-signature.test.ts',
          },
          {
            id: 'revocation-check',
            description: 'Check revocation at verification time.',
            verification: 'src/lib/workbench/bundle-signature.test.ts',
          },
        ],
      },
      {
        id: 'oversized-bundle',
        title: 'Oversized bundle input',
        category: 'denial-of-service',
        assetId: 'browser-verifier',
        boundaryId: 'browser-to-bundle',
        scenario: 'A very large JSON document stalls the browser or CLI.',
        impact: 'A reviewer cannot verify the bundle.',
        likelihood: 'medium',
        residualRisk: 'low',
        status: 'mitigated',
        owner: 'Frontend lead',
        mitigations: [
          {
            id: 'size-limit',
            description: 'Reject bundles larger than the configured byte limit.',
            verification: 'src/lib/workbench/evidence-bundle-verifier.test.ts',
          },
          {
            id: 'safe-parse',
            description: 'Parse untrusted JSON and return issues instead of throwing.',
            verification: 'src/lib/workbench/evidence-bundle-verifier.test.ts',
          },
        ],
      },
      {
        id: 'browser-devtools-exposure',
        title: 'Browser developer tool exposure',
        category: 'information-disclosure',
        assetId: 'browser-verifier',
        boundaryId: 'browser-to-bundle',
        scenario: 'A local browser extension reads bundle content from the page.',
        impact: 'The extension sees the sample bundle while the page is open.',
        likelihood: 'low',
        residualRisk: 'low',
        status: 'accepted',
        owner: 'Frontend lead',
        mitigations: [
          {
            id: 'sample-data-only',
            description: 'Use bundled sample data with no real system secrets.',
            verification: 'src/lib/workbench/demo-signed-bundle.test.ts',
          },
        ],
        riskAcceptance: {
          reason: 'Demo data has no real system secrets.',
          owner: 'Frontend lead',
          expiresAt: '2027-03-31T23:59:59.000Z',
        },
      },
    ],
  };
}

/**
 * Build the clean portfolio threat model shown on the public page.
 *
 * @returns A fresh valid threat model
 */
export function buildDemoThreatModel(): ThreatModel {
  return buildModel();
}

/**
 * Build a broken threat model for the public failure simulation.
 *
 * @returns A fresh threat model with one issue for each validation rule
 */
export function buildBrokenThreatModel(): ThreatModel {
  const model = buildModel();
  model.threats[0]!.assetId = 'missing-asset';
  model.threats[0]!.boundaryId = 'missing-boundary';
  model.threats[1]!.mitigations = [];
  model.threats[2]!.mitigations[0]!.verification = '';
  model.threats[3]!.owner = '';
  model.threats[4]!.residualRisk = 'high';
  model.threats[4]!.status = 'open';
  model.threats[8]!.riskAcceptance = {
    ...model.threats[8]!.riskAcceptance!,
    expiresAt: '2026-01-01T00:00:00.000Z',
  };
  model.threats.push(structuredClone(model.threats[5]!));
  return model;
}
