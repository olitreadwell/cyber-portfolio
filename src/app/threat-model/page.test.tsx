import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ThreatModelPage from '@/app/threat-model/page';

describe('ThreatModelPage', () => {
  it('renders the threat model heading', () => {
    render(<ThreatModelPage />);
    expect(screen.getByRole('heading', { name: 'Threat Model Validator' })).toBeInTheDocument();
  });
});
