import type { Metadata } from 'next';
import { WorkbenchDashboard } from '@/components/workbench/workbench-dashboard';
import { createSampleSession } from '@/lib/workbench/sample-session';

export const metadata: Metadata = {
  title: 'Control Evidence Workbench',
  description:
    'Turn security controls into checks, hashed evidence, reviews, exceptions, and reports.',
};

/**
 * Public demo route for the Control Evidence Workbench.
 *
 * @returns The workbench page
 */
export default function WorkbenchPage() {
  const session = createSampleSession(new Date().toISOString());
  return <WorkbenchDashboard session={session} />;
}
