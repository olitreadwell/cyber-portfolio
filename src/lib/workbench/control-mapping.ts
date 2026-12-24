import type { ControlDefinition, ControlPack } from '@/lib/workbench/types';
import { MAPPING_CONTROLS, MAPPING_FRAMEWORKS } from '@/lib/workbench/mapping-catalog';

/** Framework identifiers used by mapping packs and the mapping catalog. */
export type MappingFrameworkId = 'essential-eight' | 'iso-27001-2022' | 'nist-csf-2' | 'soc-2';

/** A framework version that a mapping pack can target. */
export interface MappingFramework {
  /** Stable framework identifier used in mapping packs. */
  id: MappingFrameworkId;
  /** Human-readable framework name. */
  name: string;
  /** Framework edition or version label. */
  version: string;
  /** Public source for the framework. */
  reference: string;
}

/** One target control that a mapping can reference. */
export interface MappingControl {
  /** Control identifier within its framework. */
  id: string;
  /** Framework that owns the control. */
  framework: MappingFrameworkId;
  /** Short control title. */
  title: string;
  /** Short summary of the control outcome. */
  summary: string;
}

/** How much of a source control outcome a target control covers. */
export type MappingCoverage = 'full' | 'partial';

/** One link from a source control to a target control. */
export interface ControlMapping {
  /** Stable mapping identifier. */
  id: string;
  /** Source control id from the source control pack. */
  sourceControlId: string;
  /** Framework targeted by this mapping. */
  targetFramework: MappingFrameworkId;
  /** Target control id from the mapping catalog. */
  targetControlId: string;
  /** Whether the target control covers the source outcome fully or partly. */
  coverage: MappingCoverage;
  /** Why the mapping is reasonable. */
  rationale: string;
}

/** A versioned crosswalk from one source framework to target frameworks. */
export interface MappingPack {
  /** Stable mapping pack identifier. */
  id: string;
  /** Human-readable mapping pack name. */
  name: string;
  /** Mapping pack version. */
  version: string;
  /** Framework that owns the source controls. */
  sourceFramework: MappingFrameworkId;
  /** Target frameworks the pack claims to cover. */
  targetFrameworks: MappingFrameworkId[];
  /** Mapping rows in display order. */
  mappings: ControlMapping[];
}

/** Machine-readable validation issue code for a mapping pack. */
export type MappingIssueCode =
  | 'INVALID_MAPPING_PACK'
  | 'INVALID_MAPPING'
  | 'UNKNOWN_SOURCE_CONTROL'
  | 'UNKNOWN_TARGET_FRAMEWORK'
  | 'UNKNOWN_TARGET_CONTROL'
  | 'TARGET_FRAMEWORK_NOT_DECLARED'
  | 'DUPLICATE_MAPPING'
  | 'MISSING_FRAMEWORK_COVERAGE'
  | 'MISSING_CONTROL_COVERAGE'
  | 'PARTIAL_COVERAGE';

/** How much a mapping issue affects trust in the crosswalk. */
export type MappingIssueSeverity = 'high' | 'medium' | 'low';

/** One problem found while validating a mapping pack. */
export interface MappingIssue {
  /** Stable issue code. */
  code: MappingIssueCode;
  /** High issues make the crosswalk invalid. Medium and low issues are warnings. */
  severity: MappingIssueSeverity;
  /** JSON-style path to the affected field. */
  path: string;
  /** Plain-English explanation. */
  message: string;
}

/** Coverage and completeness for one declared target framework. */
export interface MappingFrameworkCoverage {
  /** Framework identifier. */
  framework: MappingFrameworkId;
  /** Framework display name. */
  frameworkName: string;
  /** Source controls with at least one valid mapping. */
  mappedSourceControls: number;
  /** Total source controls in the pack. */
  totalSourceControls: number;
  /** Source controls with at least one full mapping. */
  fullCoverageControls: number;
  /** Source controls with only partial mappings. */
  partialCoverageControls: number;
  /** Share of source controls with at least one valid mapping, from 0 to 1. */
  coverage: number;
  /** Share of source controls with at least one full mapping, from 0 to 1. */
  fullCoverage: number;
  /** Derived completeness for the framework. */
  status: 'complete' | 'partial' | 'missing';
}

/** A mapping row whose source and target controls both resolved. */
export interface MappingRow {
  /** Validated mapping record. */
  mapping: ControlMapping;
  /** Resolved source control. */
  sourceControl: ControlDefinition;
  /** Resolved target control. */
  targetControl: MappingControl;
}

/** Counts shown with a mapping validation result. */
export interface MappingValidationSummary {
  /** Mapping rows declared in the pack. */
  declaredMappings: number;
  /** Mapping rows that resolved and were not duplicates. */
  validMappings: number;
  /** Valid mappings marked full. */
  fullMappings: number;
  /** Valid mappings marked partial. */
  partialMappings: number;
  /** Source controls in the source pack. */
  sourceControls: number;
  /** Declared target frameworks after removing duplicates. */
  targetFrameworks: number;
  /** Total issues and warnings. */
  issues: number;
  /** High issues that make the crosswalk invalid. */
  highIssues: number;
  /** Medium and low issues that need review. */
  warnings: number;
}

/** Result of validating one crosswalk against the mapping catalog. */
export interface MappingValidationResult {
  /** Valid when no high issues exist. */
  status: 'valid' | 'invalid';
  /** Mapping pack identifier. */
  mappingPackId: string;
  /** Source control pack name. */
  sourcePackName: string;
  /** Per-framework coverage rows. */
  frameworks: MappingFrameworkCoverage[];
  /** Valid resolved mapping rows. */
  rows: MappingRow[];
  /** Counts for the validation run. */
  summary: MappingValidationSummary;
  /** Issues and warnings in validation order. */
  issues: MappingIssue[];
}

/** Input for validating a crosswalk. */
export interface ValidateControlMappingInput {
  /** Source control pack that owns the source control ids. */
  sourcePack: ControlPack;
  /** Mapping pack to validate against the catalog. */
  mappingPack: MappingPack;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isValidMappingPackShape(value: unknown): value is MappingPack {
  if (!isPlainObject(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    isNonEmptyString(value.version) &&
    isNonEmptyString(value.sourceFramework) &&
    Array.isArray(value.targetFrameworks) &&
    value.targetFrameworks.every(isNonEmptyString) &&
    Array.isArray(value.mappings)
  );
}

function isValidMappingShape(value: unknown): value is ControlMapping {
  if (!isPlainObject(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.sourceControlId) &&
    isNonEmptyString(value.targetFramework) &&
    isNonEmptyString(value.targetControlId) &&
    (value.coverage === 'full' || value.coverage === 'partial') &&
    isNonEmptyString(value.rationale)
  );
}

function addIssue(
  issues: MappingIssue[],
  code: MappingIssueCode,
  severity: MappingIssueSeverity,
  path: string,
  message: string
): void {
  issues.push({ code, severity, path, message });
}

function emptySummary(): MappingValidationSummary {
  return {
    declaredMappings: 0,
    validMappings: 0,
    fullMappings: 0,
    partialMappings: 0,
    sourceControls: 0,
    targetFrameworks: 0,
    issues: 0,
    highIssues: 0,
    warnings: 0,
  };
}

function invalidPackResult(
  input: ValidateControlMappingInput,
  issue: MappingIssue
): MappingValidationResult {
  return {
    status: 'invalid',
    mappingPackId:
      isPlainObject(input.mappingPack) && isNonEmptyString(input.mappingPack.id)
        ? input.mappingPack.id
        : 'unknown',
    sourcePackName:
      isPlainObject(input.sourcePack) && isNonEmptyString(input.sourcePack.name)
        ? input.sourcePack.name
        : 'unknown',
    frameworks: [],
    rows: [],
    summary: {
      ...emptySummary(),
      sourceControls: Array.isArray(input.sourcePack?.controls)
        ? input.sourcePack.controls.length
        : 0,
      issues: 1,
      highIssues: 1,
    },
    issues: [issue],
  };
}

/**
 * Validate a control mapping pack against the source controls and mapping catalog.
 *
 * @param input - Source control pack and mapping pack
 * @returns Coverage, valid rows, summary counts, and issues
 */
export function validateControlMapping(
  input: ValidateControlMappingInput
): MappingValidationResult {
  const mappingPack = input.mappingPack;
  if (!isValidMappingPackShape(mappingPack) || !Array.isArray(input.sourcePack?.controls)) {
    return invalidPackResult(input, {
      code: 'INVALID_MAPPING_PACK',
      severity: 'high',
      path: '$.mappingPack',
      message: 'Mapping pack must include an id, name, version, target frameworks, and mappings.',
    });
  }

  const issues: MappingIssue[] = [];
  const frameworkById = new Map(MAPPING_FRAMEWORKS.map((framework) => [framework.id, framework]));
  const controlByKey = new Map(
    MAPPING_CONTROLS.map((control) => [`${control.framework}:${control.id}`, control])
  );
  const sourceById = new Map(input.sourcePack.controls.map((control) => [control.id, control]));
  const declaredFrameworks = [...new Set(mappingPack.targetFrameworks)];
  if (declaredFrameworks.length !== mappingPack.targetFrameworks.length) {
    addIssue(
      issues,
      'INVALID_MAPPING_PACK',
      'high',
      '$.mappingPack.targetFrameworks',
      'Mapping pack declares a target framework more than once.'
    );
  }

  const rows: MappingRow[] = [];
  const seenMappings = new Set<string>();
  const frameworkRows = new Map<string, MappingRow[]>();

  mappingPack.mappings.forEach((candidate, index) => {
    const path = `$.mappings[${index}]`;
    if (!isValidMappingShape(candidate)) {
      addIssue(
        issues,
        'INVALID_MAPPING',
        'high',
        path,
        'Mapping is missing required fields or has the wrong type.'
      );
      return;
    }
    const sourceControl = sourceById.get(candidate.sourceControlId);
    if (!sourceControl) {
      addIssue(
        issues,
        'UNKNOWN_SOURCE_CONTROL',
        'high',
        `${path}.sourceControlId`,
        `Mapping references unknown source control: ${candidate.sourceControlId}.`
      );
      return;
    }
    if (!frameworkById.has(candidate.targetFramework)) {
      addIssue(
        issues,
        'UNKNOWN_TARGET_FRAMEWORK',
        'high',
        `${path}.targetFramework`,
        `Mapping references unknown target framework: ${candidate.targetFramework}.`
      );
      return;
    }
    if (!declaredFrameworks.includes(candidate.targetFramework)) {
      addIssue(
        issues,
        'TARGET_FRAMEWORK_NOT_DECLARED',
        'high',
        `${path}.targetFramework`,
        `Mapping targets ${candidate.targetFramework}, which the pack does not declare.`
      );
      return;
    }
    const targetControl = controlByKey.get(
      `${candidate.targetFramework}:${candidate.targetControlId}`
    );
    if (!targetControl) {
      addIssue(
        issues,
        'UNKNOWN_TARGET_CONTROL',
        'high',
        `${path}.targetControlId`,
        `Mapping references unknown ${candidate.targetFramework} control: ${candidate.targetControlId}.`
      );
      return;
    }
    const duplicateKey = `${candidate.sourceControlId}|${candidate.targetFramework}|${candidate.targetControlId}`;
    if (seenMappings.has(duplicateKey)) {
      addIssue(
        issues,
        'DUPLICATE_MAPPING',
        'high',
        path,
        `Mapping duplicates ${candidate.sourceControlId} to ${candidate.targetFramework} ${candidate.targetControlId}.`
      );
      return;
    }
    seenMappings.add(duplicateKey);
    const row: MappingRow = { mapping: candidate, sourceControl, targetControl };
    rows.push(row);
    const key = `${candidate.targetFramework}|${candidate.sourceControlId}`;
    const grouped = frameworkRows.get(key) ?? [];
    grouped.push(row);
    frameworkRows.set(key, grouped);
  });

  const totalSourceControls = input.sourcePack.controls.length;
  const frameworks: MappingFrameworkCoverage[] = [];
  declaredFrameworks.forEach((frameworkId, index) => {
    const framework = frameworkById.get(frameworkId);
    if (!framework) {
      addIssue(
        issues,
        'UNKNOWN_TARGET_FRAMEWORK',
        'high',
        `$.targetFrameworks[${index}]`,
        `Mapping pack declares unknown target framework: ${frameworkId}.`
      );
      return;
    }
    const rowsForFramework = rows.filter((row) => row.mapping.targetFramework === frameworkId);
    if (rowsForFramework.length === 0) {
      addIssue(
        issues,
        'MISSING_FRAMEWORK_COVERAGE',
        'high',
        `$.targetFrameworks[${index}]`,
        `Target framework ${framework.name} has no mappings.`
      );
    }
    let mappedSourceControls = 0;
    let fullCoverageControls = 0;
    let partialCoverageControls = 0;
    for (const sourceControl of input.sourcePack.controls) {
      const sourceRows = frameworkRows.get(`${frameworkId}|${sourceControl.id}`) ?? [];
      if (sourceRows.length === 0) {
        if (rowsForFramework.length > 0) {
          addIssue(
            issues,
            'MISSING_CONTROL_COVERAGE',
            'high',
            `$.coverage.${frameworkId}.${sourceControl.id}`,
            `Source control ${sourceControl.id} has no mapping to ${framework.name}.`
          );
        }
        continue;
      }
      mappedSourceControls += 1;
      if (sourceRows.some((row) => row.mapping.coverage === 'full')) {
        fullCoverageControls += 1;
      } else {
        partialCoverageControls += 1;
        addIssue(
          issues,
          'PARTIAL_COVERAGE',
          'medium',
          `$.coverage.${frameworkId}.${sourceControl.id}`,
          `Source control ${sourceControl.id} has only partial mappings to ${framework.name}.`
        );
      }
    }
    const coverage = totalSourceControls === 0 ? 0 : mappedSourceControls / totalSourceControls;
    const fullCoverage = totalSourceControls === 0 ? 0 : fullCoverageControls / totalSourceControls;
    const status =
      mappedSourceControls === 0
        ? 'missing'
        : mappedSourceControls < totalSourceControls || partialCoverageControls > 0
          ? 'partial'
          : 'complete';
    frameworks.push({
      framework: frameworkId,
      frameworkName: framework.name,
      mappedSourceControls,
      totalSourceControls,
      fullCoverageControls,
      partialCoverageControls,
      coverage,
      fullCoverage,
      status,
    });
  });

  const highIssues = issues.filter((issue) => issue.severity === 'high').length;
  const warnings = issues.filter((issue) => issue.severity !== 'high').length;
  return {
    status: highIssues > 0 ? 'invalid' : 'valid',
    mappingPackId: mappingPack.id,
    sourcePackName: input.sourcePack.name,
    frameworks,
    rows,
    summary: {
      declaredMappings: mappingPack.mappings.length,
      validMappings: rows.length,
      fullMappings: rows.filter((row) => row.mapping.coverage === 'full').length,
      partialMappings: rows.filter((row) => row.mapping.coverage === 'partial').length,
      sourceControls: totalSourceControls,
      targetFrameworks: declaredFrameworks.length,
      issues: issues.length,
      highIssues,
      warnings,
    },
    issues,
  };
}
