import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import VerifierPage from '@/app/verifier/page';

describe('VerifierPage', () => {
  it('renders the verifier heading', () => {
    render(<VerifierPage />);
    expect(screen.getByRole('heading', { name: 'Evidence Bundle Verifier' })).toBeInTheDocument();
  });
});
