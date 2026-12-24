/** STRIDE threat categories supported by the threat model validator. */
export const STRIDE_CATEGORIES = [
  'spoofing',
  'tampering',
  'repudiation',
  'information-disclosure',
  'denial-of-service',
  'elevation-of-privilege',
] as const;

/** One STRIDE threat category. */
export type ThreatCategory = (typeof STRIDE_CATEGORIES)[number];

/** Risk level used for likelihood and residual risk. */
export type ThreatRiskLevel = 'low' | 'medium' | 'high' | 'critical';

/** Lifecycle state for one threat. */
export type ThreatStatus = 'open' | 'mitigated' | 'accepted';

/** An asset that the threat model protects. */
export interface ThreatAsset {
  /** Stable asset identifier. */
  id: string;
  /** Short asset name. */
  name: string;
  /** What the asset holds or does. */
  description: string;
  /** Person accountable for the asset. */
  owner: string;
}

/** A trust boundary crossed by data or control. */
export interface TrustBoundary {
  /** Stable boundary identifier. */
  id: string;
  /** Short boundary name. */
  name: string;
  /** What crosses the boundary. */
  description: string;
  /** Component on the trusted or originating side. */
  from: string;
  /** Component on the less trusted or receiving side. */
  to: string;
}

/** One mitigation with a pointer to verification evidence. */
export interface ThreatMitigation {
  /** Stable mitigation identifier within its threat. */
  id: string;
  /** What the mitigation does. */
  description: string;
  /** Test, command, or document path that verifies the mitigation. */
  verification: string;
}

/** Time-boxed decision to accept residual risk. */
export interface RiskAcceptance {
  /** Why the risk is accepted. */
  reason: string;
  /** Person accountable for the acceptance. */
  owner: string;
  /** ISO timestamp when the acceptance expires. */
  expiresAt: string;
}

/** One threat in a threat model. */
export interface ThreatEntry {
  /** Stable threat identifier. */
  id: string;
  /** Short threat title. */
  title: string;
  /** STRIDE category. */
  category: ThreatCategory;
  /** Asset at risk. */
  assetId: string;
  /** Trust boundary where the threat occurs. */
  boundaryId: string;
  /** Attack or failure story. */
  scenario: string;
  /** What happens if the threat succeeds. */
  impact: string;
  /** Rough likelihood before or after mitigation, depending on review style. */
  likelihood: ThreatRiskLevel;
  /** Risk left after mitigations are considered. */
  residualRisk: ThreatRiskLevel;
  /** Current threat status. */
  status: ThreatStatus;
  /** Person accountable for the threat. */
  owner: string;
  /** Mitigations for the threat. */
  mitigations: ThreatMitigation[];
  /** Optional time-boxed risk acceptance. */
  riskAcceptance?: RiskAcceptance | null;
}

/** Versioned threat model for one system or portfolio. */
export interface ThreatModel {
  /** Schema version for the threat model shape. */
  schemaVersion: 1;
  /** Stable model identifier. */
  id: string;
  /** Human-readable model name. */
  name: string;
  /** Model version. */
  version: string;
  /** ISO timestamp the model was assessed. */
  assessedAt: string;
  /** Assets covered by the model. */
  assets: ThreatAsset[];
  /** Trust boundaries covered by the model. */
  boundaries: TrustBoundary[];
  /** Threats in the model. */
  threats: ThreatEntry[];
}

/** Machine-readable threat model validation issue code. */
export type ThreatModelIssueCode =
  | 'INVALID_JSON'
  | 'INPUT_TOO_LARGE'
  | 'INVALID_MODEL_SHAPE'
  | 'INVALID_TIMESTAMP'
  | 'DUPLICATE_ASSET_ID'
  | 'DUPLICATE_BOUNDARY_ID'
  | 'DUPLICATE_THREAT_ID'
  | 'DUPLICATE_MITIGATION_ID'
  | 'UNKNOWN_ASSET_REFERENCE'
  | 'UNKNOWN_BOUNDARY_REFERENCE'
  | 'MISSING_OWNER'
  | 'MISSING_MITIGATION'
  | 'MISSING_VERIFICATION'
  | 'MISSING_RISK_ACCEPTANCE'
  | 'EXPIRED_RISK_ACCEPTANCE'
  | 'UNMITIGATED_HIGH_RISK';

/** One problem found while validating a threat model. */
export interface ThreatModelIssue {
  /** Stable issue code. */
  code: ThreatModelIssueCode;
  /** How much the issue affects the model. */
  severity: 'high';
  /** JSON path to the affected field. */
  path: string;
  /** Plain-English explanation. */
  message: string;
}

/** Counts shown with a threat model validation result. */
export interface ThreatModelSummary {
  /** Number of assets. */
  assets: number;
  /** Number of trust boundaries. */
  boundaries: number;
  /** Number of threats. */
  threats: number;
  /** Threats marked mitigated. */
  mitigated: number;
  /** Threats marked accepted. */
  accepted: number;
  /** Threats marked open. */
  open: number;
  /** Number of validation issues. */
  issues: number;
}

/** Result of validating one threat model. */
export interface ThreatModelValidationResult {
  /** Overall validation status. */
  status: 'valid' | 'invalid';
  /** Model identifier when one could be read. */
  modelId: string | null;
  /** Model name when one could be read. */
  modelName: string | null;
  /** Model version when one could be read. */
  modelVersion: string | null;
  /** Assessment time when one could be read. */
  assessedAt: string | null;
  /** Threat counts and issue total. */
  summary: ThreatModelSummary;
  /** Threat count by STRIDE category. */
  byCategory: Record<ThreatCategory, number>;
  /** Validation issues in discovery order. */
  issues: ThreatModelIssue[];
}
