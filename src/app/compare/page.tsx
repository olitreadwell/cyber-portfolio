import type { Metadata } from 'next';
import { BundleComparator } from '@/components/compare/bundle-comparator';
import { buildDemoBundlePair } from '@/lib/workbench/demo-bundle-comparison';

export const metadata: Metadata = {
  title: 'Evidence Bundle Comparator',
  description:
    'Compare two verified evidence bundles and report coverage, control, evidence, review, exception, and signature drift.',
};

/**
 * Public demo route for the Evidence Bundle Comparator.
 *
 * @returns The comparator page
 */
export default function ComparePage() {
  const pair = buildDemoBundlePair();
  return <BundleComparator baseline={pair.baseline} current={pair.current} />;
}
