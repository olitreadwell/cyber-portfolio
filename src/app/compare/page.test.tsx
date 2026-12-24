import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ComparePage from '@/app/compare/page';

describe('ComparePage', () => {
  it('renders the comparator heading', () => {
    render(<ComparePage />);
    expect(screen.getByRole('heading', { name: 'Evidence Bundle Comparator' })).toBeInTheDocument();
  });
});
