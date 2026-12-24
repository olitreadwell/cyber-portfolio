import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { ThreatModelValidator } from '@/components/threat-model/threat-model-validator';
import { buildBrokenThreatModel, buildDemoThreatModel } from '@/lib/workbench/demo-threat-model';

function renderValidator() {
  return render(
    <ThreatModelValidator
      initialModel={buildDemoThreatModel()}
      brokenModel={buildBrokenThreatModel()}
    />
  );
}

describe('ThreatModelValidator', () => {
  it('shows the clean model as valid across all STRIDE categories', () => {
    renderValidator();

    expect(screen.getByRole('heading', { name: 'Threat Model Validator' })).toBeInTheDocument();
    expect(screen.getByText('Valid', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('8 mitigated, 1 accepted, 0 open')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tampering' })).toBeInTheDocument();
    expect(screen.getByText('Bundle tampering')).toBeInTheDocument();
    expect(screen.getAllByText('Browser verifier to untrusted bundle').length).toBeGreaterThan(0);
    expect(screen.getByText('No issues found.')).toBeInTheDocument();
    expect(
      screen.getAllByText('src/lib/workbench/bundle-signature.test.ts').length
    ).toBeGreaterThan(0);
  });

  it('shows the broken model issues and recovers with the clean sample', () => {
    renderValidator();

    fireEvent.click(screen.getByRole('button', { name: 'Simulate broken model' }));

    expect(screen.getByText('Invalid', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('UNKNOWN_ASSET_REFERENCE')).toBeInTheDocument();
    expect(screen.getByText('MISSING_MITIGATION')).toBeInTheDocument();
    expect(screen.getByText('EXPIRED_RISK_ACCEPTANCE')).toBeInTheDocument();
    expect(screen.getByText('$.threats[0].assetId')).toBeInTheDocument();
    expect(screen.getByText('Unknown asset (missing-asset)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Load clean sample' }));

    expect(screen.getByText('Valid', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('No issues found.')).toBeInTheDocument();
  });

  it('reports invalid pasted JSON', () => {
    renderValidator();

    fireEvent.change(screen.getByLabelText('Threat model JSON'), {
      target: { value: '{not json' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Validate model' }));

    expect(screen.getByText('Invalid', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('INVALID_JSON')).toBeInTheDocument();
    expect(screen.getByText('Threat model is not valid JSON.')).toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    const { container } = renderValidator();
    expect(await axe(container)).toHaveNoViolations();
  });
});
