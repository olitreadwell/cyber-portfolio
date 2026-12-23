import type { Metadata } from 'next';
import { EvidenceVerifier } from '@/components/verifier/evidence-verifier';
import { buildEvidenceBundle } from '@/lib/workbench/evidence-bundle';
import { createSampleSession } from '@/lib/workbench/sample-session';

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
  const timestamp = new Date().toISOString();
  const session = createSampleSession(timestamp);
  const sampleBundle = buildEvidenceBundle({ session, generatedAt: timestamp });
  return <EvidenceVerifier sampleBundle={sampleBundle} />;
}
