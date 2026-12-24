import type { Metadata } from 'next';
import { EvidenceVerifier } from '@/components/verifier/evidence-verifier';
import { DEMO_TRUST_STORE, buildDemoSignedBundle } from '@/lib/workbench/demo-signed-bundle';

export const metadata: Metadata = {
  title: 'Evidence Bundle Verifier',
  description:
    'Verify an exported control evidence bundle offline and detect changed evidence, reviews, exceptions, or reports.',
};

/**
 * Public demo route for the Evidence Bundle Verifier.
 *
 * @returns The verifier page
 */
export default function VerifierPage() {
  const sampleBundle = buildDemoSignedBundle();
  return <EvidenceVerifier sampleBundle={sampleBundle} trustStore={DEMO_TRUST_STORE} />;
}
