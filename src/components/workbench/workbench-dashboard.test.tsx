import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { WorkbenchDashboard } from '@/components/workbench/workbench-dashboard';
import { createSampleSession } from '@/lib/workbench/sample-session';

function renderDashboard() {
  return render(<WorkbenchDashboard session={createSampleSession('2026-12-23T00:00:00.000Z')} />);
}

describe('WorkbenchDashboard', () => {
  it('shows the sample gap and coverage', () => {
    renderDashboard();

    expect(screen.getByRole('heading', { name: 'Control Evidence Workbench' })).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByRole('rowheader', { name: 'Patch operating systems' })).toBeInTheDocument();
    expect(screen.getAllByText('Operating system patch age is 21 days').length).toBeGreaterThan(0);
  });

  it('accepts unreviewed evidence and raises coverage', () => {
    renderDashboard();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Accept evidence for Multi-factor authentication is enforced',
      })
    );

    expect(screen.getByText('63%')).toBeInTheDocument();
  });

  it('records a time-boxed exception for a failed control', () => {
    renderDashboard();

    fireEvent.change(screen.getByLabelText('Control'), {
      target: { value: 'e8-patch-operating-systems' },
    });
    fireEvent.change(screen.getByLabelText('Reason'), {
      target: { value: 'Vendor patch is delayed.' },
    });
    fireEvent.change(screen.getByLabelText('Owner'), {
      target: { value: 'Oli Treadwell' },
    });
    fireEvent.change(screen.getByLabelText('Expires'), {
      target: { value: '2027-01-15' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record exception' }));

    expect(screen.getByText('Vendor patch is delayed.')).toBeInTheDocument();
    expect(screen.getAllByText('exception').length).toBeGreaterThan(0);
  });

  it('has no axe violations', async () => {
    const { container } = renderDashboard();
    expect(await axe(container)).toHaveNoViolations();
  });
});
