import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import HomePage from '@/app/page';

describe('HomePage', () => {
  it('renders the title and workbench link', () => {
    render(<HomePage />);
    expect(screen.getByRole('heading', { name: 'Cyber Portfolio' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open the workbench' })).toHaveAttribute(
      'href',
      '/workbench'
    );
    expect(screen.getByRole('link', { name: 'Verify a bundle' })).toHaveAttribute(
      'href',
      '/verifier'
    );
    expect(screen.getByRole('link', { name: 'Validate mappings' })).toHaveAttribute(
      'href',
      '/mappings'
    );
    expect(screen.getByRole('link', { name: 'Compare bundles' })).toHaveAttribute(
      'href',
      '/compare'
    );
    expect(screen.getByRole('link', { name: 'Validate threat model' })).toHaveAttribute(
      'href',
      '/threat-model'
    );
  });

  it('has no axe violations', async () => {
    const { container } = render(<HomePage />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
