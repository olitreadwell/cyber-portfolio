import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EvidenceVerifier } from '@/components/verifier/evidence-verifier';
import { DEMO_TRUST_STORE, buildDemoSignedBundle } from '@/lib/workbench/demo-signed-bundle';
import { buildEvidenceBundle } from '@/lib/workbench/evidence-bundle';
import { createSampleSession } from '@/lib/workbench/sample-session';

const TIMESTAMP = '2026-12-23T00:00:00.000Z';

function sampleBundle() {
  const session = createSampleSession(TIMESTAMP);
  return buildEvidenceBundle({ session, generatedAt: TIMESTAMP });
}

describe('EvidenceVerifier', () => {
  it('shows a clean sample bundle as valid with every check passed', () => {
    render(
      <EvidenceVerifier sampleBundle={buildDemoSignedBundle()} trustStore={DEMO_TRUST_STORE} />
    );

    expect(screen.getByRole('heading', { name: 'Evidence Bundle Verifier' })).toBeInTheDocument();
    expect(screen.getByText('Valid')).toBeInTheDocument();
    expect(screen.getByText('Signed', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('Signed by Demo auditor (demo-auditor-2026).')).toBeInTheDocument();
    expect(screen.getByText('No issues found.')).toBeInTheDocument();
    expect(screen.getByText('Bundle shape')).toBeInTheDocument();
  });

  it('shows an unsigned bundle as integrity valid and authenticity unsigned', () => {
    render(<EvidenceVerifier sampleBundle={sampleBundle()} trustStore={[]} />);

    expect(screen.getByText('Valid')).toBeInTheDocument();
    expect(screen.getByText('Unsigned', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('No signature supplied. Integrity checks only.')).toBeInTheDocument();
  });

  it('detects a simulated tamper and recovers with the clean sample', () => {
    render(
      <EvidenceVerifier sampleBundle={buildDemoSignedBundle()} trustStore={DEMO_TRUST_STORE} />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Simulate tamper' }));
    expect(screen.getByText('Invalid')).toBeInTheDocument();
    expect(screen.getByText('CONTENT_HASH_MISMATCH')).toBeInTheDocument();
    expect(screen.getByText('RECORD_DIGEST_MISMATCH')).toBeInTheDocument();
    expect(screen.getByText('REPORT_DERIVATION_MISMATCH')).toBeInTheDocument();
    expect(screen.getByText('SIGNATURE_INVALID')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Load clean sample' }));
    expect(screen.getByText('Valid')).toBeInTheDocument();
    expect(screen.getByText('Signed', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('No issues found.')).toBeInTheDocument();
  });

  it('reports invalid pasted JSON', () => {
    render(
      <EvidenceVerifier sampleBundle={buildDemoSignedBundle()} trustStore={DEMO_TRUST_STORE} />
    );

    fireEvent.change(screen.getByLabelText('Paste or edit bundle JSON'), {
      target: { value: '{not json' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Verify bundle' }));

    expect(screen.getByText('Invalid')).toBeInTheDocument();
    expect(screen.getByText('INVALID_JSON')).toBeInTheDocument();
  });
});
