import { describe, expect, it } from 'vitest';
import {
  validateControlMapping,
  type MappingPack,
  type MappingValidationResult,
} from '@/lib/workbench/control-mapping';
import { loadControlPack } from '@/lib/workbench/control-pack';
import {
  DEMO_MAPPING_PACK,
  MAPPING_CONTROLS,
  MAPPING_FRAMEWORKS,
} from '@/lib/workbench/mapping-catalog';

const sourcePack = loadControlPack('essential-eight-demo');

function sampleMappingPack(): MappingPack {
  return structuredClone(DEMO_MAPPING_PACK);
}

function issueCodes(result: MappingValidationResult): string[] {
  return result.issues.map((issue) => issue.code);
}

describe('mapping catalog', () => {
  it('resolves every demo target framework and target control', () => {
    const frameworkIds = new Set(MAPPING_FRAMEWORKS.map((framework) => framework.id));
    const controlIds = new Set(
      MAPPING_CONTROLS.map((control) => `${control.framework}:${control.id}`)
    );

    expect(DEMO_MAPPING_PACK.mappings).toHaveLength(24);
    for (const mapping of DEMO_MAPPING_PACK.mappings) {
      expect(frameworkIds.has(mapping.targetFramework)).toBe(true);
      expect(controlIds.has(`${mapping.targetFramework}:${mapping.targetControlId}`)).toBe(true);
    }
  });
});

describe('control mapping validator', () => {
  it('validates the demo crosswalk with one partial warning', () => {
    const result = validateControlMapping({
      sourcePack,
      mappingPack: sampleMappingPack(),
    });

    expect(result.status).toBe('valid');
    expect(result.summary.sourceControls).toBe(8);
    expect(result.summary.targetFrameworks).toBe(3);
    expect(result.summary.validMappings).toBe(24);
    expect(result.summary.highIssues).toBe(0);
    expect(result.summary.warnings).toBe(1);
    expect(issueCodes(result)).toEqual(['PARTIAL_COVERAGE']);
    expect(result.frameworks.map((row) => row.status)).toEqual(['complete', 'complete', 'partial']);
    const soc2 = result.frameworks.find((row) => row.framework === 'soc-2');
    expect(soc2?.coverage).toBe(1);
    expect(soc2?.fullCoverage).toBe(7 / 8);
    expect(soc2?.partialCoverageControls).toBe(1);
  });

  it('rejects an unknown target control and reports the resulting coverage gap', () => {
    const mappingPack = sampleMappingPack();
    const mapping = mappingPack.mappings.find((row) => row.id === 'map-e8-backups-iso-8-13');
    expect(mapping).toBeDefined();
    mapping!.targetControlId = 'A.99.99';

    const result = validateControlMapping({ sourcePack, mappingPack });

    expect(result.status).toBe('invalid');
    expect(issueCodes(result)).toContain('UNKNOWN_TARGET_CONTROL');
    expect(issueCodes(result)).toContain('MISSING_CONTROL_COVERAGE');
    expect(result.summary.validMappings).toBe(23);
    expect(result.rows).toHaveLength(23);
    const iso = result.frameworks.find((row) => row.framework === 'iso-27001-2022');
    expect(iso?.mappedSourceControls).toBe(7);
    expect(iso?.coverage).toBe(7 / 8);
    expect(iso?.status).toBe('partial');
  });

  it('rejects unknown source controls and unknown or undeclared target frameworks', () => {
    const unknownSource = sampleMappingPack();
    unknownSource.mappings[0]!.sourceControlId = 'control-that-does-not-exist';
    const unknownFramework = sampleMappingPack();
    unknownFramework.mappings[0]!.targetFramework =
      'iso-9001' as unknown as MappingPack['mappings'][number]['targetFramework'];
    const undeclaredFramework = sampleMappingPack();
    undeclaredFramework.targetFrameworks = ['iso-27001-2022', 'nist-csf-2'];

    const sourceResult = validateControlMapping({ sourcePack, mappingPack: unknownSource });
    const frameworkResult = validateControlMapping({ sourcePack, mappingPack: unknownFramework });
    const undeclaredResult = validateControlMapping({
      sourcePack,
      mappingPack: undeclaredFramework,
    });

    expect(issueCodes(sourceResult)).toContain('UNKNOWN_SOURCE_CONTROL');
    expect(issueCodes(frameworkResult)).toContain('UNKNOWN_TARGET_FRAMEWORK');
    expect(issueCodes(undeclaredResult)).toContain('TARGET_FRAMEWORK_NOT_DECLARED');
  });

  it('rejects duplicate mappings without double counting them', () => {
    const mappingPack = sampleMappingPack();
    mappingPack.mappings.push(structuredClone(mappingPack.mappings[0]!));

    const result = validateControlMapping({ sourcePack, mappingPack });

    expect(result.status).toBe('invalid');
    expect(issueCodes(result)).toContain('DUPLICATE_MAPPING');
    expect(result.summary.validMappings).toBe(24);
  });

  it('reports one framework gap when an entire target framework has no mappings', () => {
    const mappingPack = sampleMappingPack();
    mappingPack.mappings = mappingPack.mappings.filter((row) => row.targetFramework !== 'soc-2');

    const result = validateControlMapping({ sourcePack, mappingPack });

    const gapIssues = result.issues.filter((issue) => issue.code === 'MISSING_FRAMEWORK_COVERAGE');
    const controlGapIssues = result.issues.filter(
      (issue) => issue.code === 'MISSING_CONTROL_COVERAGE' && issue.path.includes('soc-2')
    );
    const soc2 = result.frameworks.find((row) => row.framework === 'soc-2');

    expect(gapIssues).toHaveLength(1);
    expect(controlGapIssues).toHaveLength(0);
    expect(soc2?.status).toBe('missing');
    expect(soc2?.coverage).toBe(0);
  });

  it('keeps partial-only mappings as warnings', () => {
    const mappingPack = sampleMappingPack();
    const mapping = mappingPack.mappings.find(
      (row) =>
        row.sourceControlId === 'e8-patch-applications' && row.targetFramework === 'iso-27001-2022'
    );
    expect(mapping).toBeDefined();
    mapping!.coverage = 'partial';

    const result = validateControlMapping({ sourcePack, mappingPack });

    expect(result.status).toBe('valid');
    expect(issueCodes(result)).toContain('PARTIAL_COVERAGE');
    expect(result.issues.some((issue) => issue.path.includes('iso-27001-2022'))).toBe(true);
    expect(result.summary.highIssues).toBe(0);
  });

  it('rejects malformed mapping records and malformed mapping packs', () => {
    const mappingPack = sampleMappingPack();
    mappingPack.mappings[0]!.rationale = '';

    const malformedMapping = validateControlMapping({ sourcePack, mappingPack });
    const malformedPack = validateControlMapping({
      sourcePack,
      mappingPack: {
        ...sampleMappingPack(),
        mappings: 'not-an-array' as unknown as MappingPack['mappings'],
      },
    });

    expect(issueCodes(malformedMapping)).toContain('INVALID_MAPPING');
    expect(issueCodes(malformedPack)).toContain('INVALID_MAPPING_PACK');
    expect(malformedPack.status).toBe('invalid');
  });
});
