import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ControlMappingValidator } from '@/components/mappings/control-mapping-validator';
import { loadControlPack } from '@/lib/workbench/control-pack';
import { DEMO_MAPPING_PACK } from '@/lib/workbench/mapping-catalog';

const sourcePack = loadControlPack('essential-eight-demo');

function renderValidator() {
  return render(
    <ControlMappingValidator sourcePack={sourcePack} mappingPack={DEMO_MAPPING_PACK} />
  );
}

describe('ControlMappingValidator', () => {
  it('shows the clean demo crosswalk as valid with coverage per framework', () => {
    renderValidator();

    expect(screen.getByRole('heading', { name: 'Control Mapping Validator' })).toBeInTheDocument();
    expect(screen.getByText('Valid', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('24')).toBeInTheDocument();
    expect(screen.getByText('ISO/IEC 27001:2022 Annex A')).toBeInTheDocument();
    expect(screen.getByText('NIST Cybersecurity Framework 2.0')).toBeInTheDocument();
    expect(screen.getByText('SOC 2 Trust Services Criteria')).toBeInTheDocument();
    expect(screen.getAllByText('Complete')).toHaveLength(2);
    expect(screen.getByText('Partial')).toBeInTheDocument();
    expect(screen.getByText('PARTIAL_COVERAGE')).toBeInTheDocument();
    expect(screen.getAllByText('A.8.19').length).toBeGreaterThan(0);
  });

  it('reports broken references and missing coverage after tampering', () => {
    renderValidator();

    fireEvent.click(screen.getByRole('button', { name: 'Simulate broken mapping' }));

    expect(screen.getByText('Invalid', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('UNKNOWN_TARGET_CONTROL')).toBeInTheDocument();
    expect(screen.getByText('MISSING_CONTROL_COVERAGE')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Load clean sample' }));
    expect(screen.getByText('Valid', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('PARTIAL_COVERAGE')).toBeInTheDocument();
  });
});
