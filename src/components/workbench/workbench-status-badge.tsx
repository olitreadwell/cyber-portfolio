import type { ControlStatus } from '@/lib/workbench/types';

const STATUS_STYLES: Record<ControlStatus, string> = {
  pass: 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200',
  manual: 'bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200',
  'needs-review': 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  fail: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
  error: 'bg-red-200 text-red-950 dark:bg-red-900 dark:text-red-100',
  exception: 'bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-200',
  'not-tested': 'bg-neutral-200 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200',
};

/**
 * Coloured status badge for a control row.
 *
 * @param props - Derived control status
 * @returns A status badge
 */
export function WorkbenchStatusBadge({ status }: { status: ControlStatus }) {
  return (
    <span
      className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}
