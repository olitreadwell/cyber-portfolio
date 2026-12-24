import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { BundleComparator } from '@/components/compare/bundle-comparator';
import { buildDemoBundlePair } from '@/lib/workbench/demo-bundle-comparison';

function renderComparator() {
  const pair = buildDemoBundlePair();
  return render(<BundleComparator baseline={pair.baseline} current={pair.current} />);
}

describe('BundleComparator', () => {
  it('shows the deterministic drift sample on first render', () => {
    renderComparator();

    expect(screen.getByRole('heading', { name: 'Evidence Bundle Comparator' })).toBeInTheDocument();
    expect(screen.getByText('Changed', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('Comparable', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('Yes', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('50% to 75%')).toBeInTheDocument();
    expect(screen.getByText('fail to exception')).toBeInTheDocument();
    expect(screen.getByText('evidence:demo-current:check-backup-restore')).toBeInTheDocument();
    expect(screen.getByText('demo-exception-os-patch')).toBeInTheDocument();
    expect(screen.getByText('Signed (demo-auditor-2026) to Unsigned')).toBeInTheDocument();
  });

  it('shows an unchanged comparison when the current bundle is compared with itself', () => {
    renderComparator();

    fireEvent.click(screen.getByRole('button', { name: 'Show unchanged' }));

    expect(screen.getByText('Unchanged', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('0 percentage points')).toBeInTheDocument();
    expect(screen.getByText('No evidence changes.')).toBeInTheDocument();
  });

  it('restores the drift sample after showing an unchanged comparison', () => {
    renderComparator();

    fireEvent.click(screen.getByRole('button', { name: 'Show unchanged' }));
    fireEvent.click(screen.getByRole('button', { name: 'Load drift sample' }));

    expect(screen.getByText('Changed', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('50% to 75%')).toBeInTheDocument();
  });

  it('reports invalid JSON and removes the stale comparison', () => {
    renderComparator();

    fireEvent.change(screen.getByLabelText('Current bundle JSON'), {
      target: { value: '{not json' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Compare bundles' }));

    expect(screen.getByText('Current bundle is not valid JSON.')).toBeInTheDocument();
    expect(screen.queryByText('Changed', { exact: true })).not.toBeInTheDocument();
  });

  it('downloads the drift report as Markdown', () => {
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    const createObjectURL = vi.fn(() => 'blob:drift');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    try {
      renderComparator();
      fireEvent.click(screen.getByRole('button', { name: 'Download drift report' }));

      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:drift');
      expect(click).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Drift report downloaded.')).toBeInTheDocument();
    } finally {
      click.mockRestore();
      Object.defineProperty(URL, 'createObjectURL', {
        value: originalCreate,
        configurable: true,
      });
      Object.defineProperty(URL, 'revokeObjectURL', {
        value: originalRevoke,
        configurable: true,
      });
    }
  });

  it('has no axe violations', async () => {
    const { container } = renderComparator();
    expect(await axe(container)).toHaveNoViolations();
  });
});
