import {
  STRIDE_CATEGORIES,
  type RiskAcceptance,
  type ThreatAsset,
  type ThreatCategory,
  type ThreatEntry,
  type ThreatMitigation,
  type ThreatModel,
  type ThreatModelIssue,
  type ThreatModelIssueCode,
  type ThreatModelSummary,
  type ThreatModelValidationResult,
  type ThreatRiskLevel,
  type ThreatStatus,
  type TrustBoundary,
} from '@/lib/workbench/threat-model-types';

/** Largest threat model JSON text the validator accepts. */
export const MAX_THREAT_MODEL_BYTES = 512 * 1024;

const RISK_LEVELS: ThreatRiskLevel[] = ['low', 'medium', 'high', 'critical'];
const THREAT_STATUSES: ThreatStatus[] = ['open', 'mitigated', 'accepted'];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isRiskLevel(value: unknown): value is ThreatRiskLevel {
  return typeof value === 'string' && RISK_LEVELS.includes(value as ThreatRiskLevel);
}

function isThreatCategory(value: unknown): value is ThreatCategory {
  return typeof value === 'string' && STRIDE_CATEGORIES.includes(value as ThreatCategory);
}

function isThreatStatus(value: unknown): value is ThreatStatus {
  return typeof value === 'string' && THREAT_STATUSES.includes(value as ThreatStatus);
}

function isAssetShape(value: unknown): value is ThreatAsset {
  return (
    isPlainObject(value) &&
    isString(value.id) &&
    isString(value.name) &&
    isString(value.description) &&
    isString(value.owner)
  );
}

function isBoundaryShape(value: unknown): value is TrustBoundary {
  return (
    isPlainObject(value) &&
    isString(value.id) &&
    isString(value.name) &&
    isString(value.description) &&
    isString(value.from) &&
    isString(value.to)
  );
}

function isMitigationShape(value: unknown): value is ThreatMitigation {
  return (
    isPlainObject(value) &&
    isString(value.id) &&
    isString(value.description) &&
    isString(value.verification)
  );
}

function isRiskAcceptanceShape(value: unknown): value is RiskAcceptance {
  return (
    isPlainObject(value) &&
    isString(value.reason) &&
    isString(value.owner) &&
    isString(value.expiresAt)
  );
}

function isThreatShape(value: unknown): value is ThreatEntry {
  if (!isPlainObject(value)) return false;
  const riskAcceptance = value.riskAcceptance;
  return (
    isString(value.id) &&
    isString(value.title) &&
    isThreatCategory(value.category) &&
    isString(value.assetId) &&
    isString(value.boundaryId) &&
    isString(value.scenario) &&
    isString(value.impact) &&
    isRiskLevel(value.likelihood) &&
    isRiskLevel(value.residualRisk) &&
    isThreatStatus(value.status) &&
    isString(value.owner) &&
    Array.isArray(value.mitigations) &&
    value.mitigations.every(isMitigationShape) &&
    (riskAcceptance === undefined ||
      riskAcceptance === null ||
      isRiskAcceptanceShape(riskAcceptance))
  );
}

function isValidThreatModelShape(value: unknown): value is ThreatModel {
  return (
    isPlainObject(value) &&
    value.schemaVersion === 1 &&
    isString(value.id) &&
    isString(value.name) &&
    isString(value.version) &&
    isString(value.assessedAt) &&
    Array.isArray(value.assets) &&
    value.assets.every(isAssetShape) &&
    Array.isArray(value.boundaries) &&
    value.boundaries.every(isBoundaryShape) &&
    Array.isArray(value.threats) &&
    value.threats.every(isThreatShape)
  );
}

function emptyCategoryCounts(): Record<ThreatCategory, number> {
  return {
    spoofing: 0,
    tampering: 0,
    repudiation: 0,
    'information-disclosure': 0,
    'denial-of-service': 0,
    'elevation-of-privilege': 0,
  };
}

function invalidJsonResult(
  code: ThreatModelIssueCode,
  message: string
): ThreatModelValidationResult {
  return {
    status: 'invalid',
    modelId: null,
    modelName: null,
    modelVersion: null,
    assessedAt: null,
    summary: {
      assets: 0,
      boundaries: 0,
      threats: 0,
      mitigated: 0,
      accepted: 0,
      open: 0,
      issues: 1,
    },
    byCategory: emptyCategoryCounts(),
    issues: [{ code, severity: 'high', path: '$', message }],
  };
}

function addIssue(
  issues: ThreatModelIssue[],
  code: ThreatModelIssueCode,
  path: string,
  message: string
): void {
  issues.push({ code, severity: 'high', path, message });
}

/**
 * Validate a threat model for broken references, missing ownership, missing
 * mitigations and verification, high residual risk, and expired acceptance.
 *
 * @param model - Threat model to validate
 * @returns Validation result with counts, STRIDE coverage, and issue paths
 */
export function validateThreatModel(model: ThreatModel): ThreatModelValidationResult {
  const issues: ThreatModelIssue[] = [];
  const assessedAtMs = Date.parse(model.assessedAt);
  if (Number.isNaN(assessedAtMs)) {
    addIssue(
      issues,
      'INVALID_TIMESTAMP',
      '$.assessedAt',
      'Assessment time must be a valid ISO date string.'
    );
  }

  const assetIds = new Set<string>();
  model.assets.forEach((asset, index) => {
    if (assetIds.has(asset.id)) {
      addIssue(
        issues,
        'DUPLICATE_ASSET_ID',
        `$.assets[${index}].id`,
        `Asset id ${asset.id} is duplicated.`
      );
    }
    assetIds.add(asset.id);
    if (!asset.owner.trim()) {
      addIssue(
        issues,
        'MISSING_OWNER',
        `$.assets[${index}].owner`,
        `Asset ${asset.id} needs an owner.`
      );
    }
  });

  const boundaryIds = new Set<string>();
  model.boundaries.forEach((boundary, index) => {
    if (boundaryIds.has(boundary.id)) {
      addIssue(
        issues,
        'DUPLICATE_BOUNDARY_ID',
        `$.boundaries[${index}].id`,
        `Boundary id ${boundary.id} is duplicated.`
      );
    }
    boundaryIds.add(boundary.id);
  });

  const threatIds = new Set<string>();
  const statusCounts = { mitigated: 0, accepted: 0, open: 0 };
  const byCategory = emptyCategoryCounts();
  model.threats.forEach((threat, index) => {
    if (threatIds.has(threat.id)) {
      addIssue(
        issues,
        'DUPLICATE_THREAT_ID',
        `$.threats[${index}].id`,
        `Threat id ${threat.id} is duplicated.`
      );
    }
    threatIds.add(threat.id);
    statusCounts[threat.status] += 1;
    byCategory[threat.category] += 1;

    if (!threat.owner.trim()) {
      addIssue(
        issues,
        'MISSING_OWNER',
        `$.threats[${index}].owner`,
        `Threat ${threat.id} needs an owner.`
      );
    }
    if (!assetIds.has(threat.assetId)) {
      addIssue(
        issues,
        'UNKNOWN_ASSET_REFERENCE',
        `$.threats[${index}].assetId`,
        `Threat ${threat.id} references unknown asset ${threat.assetId}.`
      );
    }
    if (!boundaryIds.has(threat.boundaryId)) {
      addIssue(
        issues,
        'UNKNOWN_BOUNDARY_REFERENCE',
        `$.threats[${index}].boundaryId`,
        `Threat ${threat.id} references unknown boundary ${threat.boundaryId}.`
      );
    }
    if (threat.status !== 'accepted' && threat.mitigations.length === 0) {
      addIssue(
        issues,
        'MISSING_MITIGATION',
        `$.threats[${index}].mitigations`,
        `Threat ${threat.id} needs at least one mitigation or a risk acceptance.`
      );
    }

    const mitigationIds = new Set<string>();
    threat.mitigations.forEach((mitigation, mitigationIndex) => {
      if (mitigationIds.has(mitigation.id)) {
        addIssue(
          issues,
          'DUPLICATE_MITIGATION_ID',
          `$.threats[${index}].mitigations[${mitigationIndex}].id`,
          `Mitigation id ${mitigation.id} is duplicated inside threat ${threat.id}.`
        );
      }
      mitigationIds.add(mitigation.id);
      if (!mitigation.description.trim()) {
        addIssue(
          issues,
          'MISSING_MITIGATION',
          `$.threats[${index}].mitigations[${mitigationIndex}].description`,
          `Mitigation ${mitigation.id} needs a description.`
        );
      }
      if (!mitigation.verification.trim()) {
        addIssue(
          issues,
          'MISSING_VERIFICATION',
          `$.threats[${index}].mitigations[${mitigationIndex}].verification`,
          `Mitigation ${mitigation.id} needs a verification path or command.`
        );
      }
    });

    if (threat.status === 'accepted') {
      const acceptance = threat.riskAcceptance;
      if (
        !acceptance ||
        !acceptance.reason.trim() ||
        !acceptance.owner.trim() ||
        !acceptance.expiresAt.trim()
      ) {
        addIssue(
          issues,
          'MISSING_RISK_ACCEPTANCE',
          `$.threats[${index}].riskAcceptance`,
          `Accepted threat ${threat.id} needs a reason, owner, and expiry.`
        );
      } else {
        const expiresAtMs = Date.parse(acceptance.expiresAt);
        if (Number.isNaN(expiresAtMs)) {
          addIssue(
            issues,
            'INVALID_TIMESTAMP',
            `$.threats[${index}].riskAcceptance.expiresAt`,
            `Risk acceptance expiry for ${threat.id} must be a valid ISO date string.`
          );
        } else if (!Number.isNaN(assessedAtMs) && expiresAtMs <= assessedAtMs) {
          addIssue(
            issues,
            'EXPIRED_RISK_ACCEPTANCE',
            `$.threats[${index}].riskAcceptance.expiresAt`,
            `Risk acceptance for ${threat.id} expired at ${acceptance.expiresAt}.`
          );
        }
      }
    }

    if (
      (threat.residualRisk === 'high' || threat.residualRisk === 'critical') &&
      threat.status !== 'accepted'
    ) {
      addIssue(
        issues,
        'UNMITIGATED_HIGH_RISK',
        `$.threats[${index}].residualRisk`,
        `Threat ${threat.id} has ${threat.residualRisk} residual risk without a risk acceptance.`
      );
    }
  });

  const summary: ThreatModelSummary = {
    assets: model.assets.length,
    boundaries: model.boundaries.length,
    threats: model.threats.length,
    mitigated: statusCounts.mitigated,
    accepted: statusCounts.accepted,
    open: statusCounts.open,
    issues: issues.length,
  };

  return {
    status: issues.length === 0 ? 'valid' : 'invalid',
    modelId: model.id,
    modelName: model.name,
    modelVersion: model.version,
    assessedAt: model.assessedAt,
    summary,
    byCategory,
    issues,
  };
}

/**
 * Parse threat model JSON, check its shape, and validate it.
 *
 * @param text - Threat model JSON text
 * @returns Validation result or a readable parse and shape failure
 */
export function validateThreatModelJson(text: string): ThreatModelValidationResult {
  if (new TextEncoder().encode(text).length > MAX_THREAT_MODEL_BYTES) {
    return invalidJsonResult(
      'INPUT_TOO_LARGE',
      `Threat model is larger than ${MAX_THREAT_MODEL_BYTES} bytes.`
    );
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return invalidJsonResult('INVALID_JSON', 'Threat model is not valid JSON.');
  }
  if (!isValidThreatModelShape(parsed)) {
    return invalidJsonResult(
      'INVALID_MODEL_SHAPE',
      'Threat model must include schema version 1, metadata, assets, boundaries, and valid threats.'
    );
  }
  return validateThreatModel(parsed);
}
