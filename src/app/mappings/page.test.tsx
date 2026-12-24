import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import MappingsPage from '@/app/mappings/page';

describe('MappingsPage', () => {
  it('renders the mapping validator heading', () => {
    render(<MappingsPage />);
    expect(screen.getByRole('heading', { name: 'Control Mapping Validator' })).toBeInTheDocument();
    expect(screen.getByText('Valid', { exact: true })).toBeInTheDocument();
  });
});
