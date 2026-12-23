import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import WorkbenchPage from '@/app/workbench/page';

describe('WorkbenchPage', () => {
  it('renders the workbench heading', () => {
    render(<WorkbenchPage />);
    expect(screen.getByRole('heading', { name: 'Control Evidence Workbench' })).toBeInTheDocument();
  });
});
