import { readFile } from 'node:fs/promises';
import { validateThreatModelJson } from '@/lib/workbench/threat-model';
import type { ThreatModelValidationResult } from '@/lib/workbench/threat-model-types';

/** Options for validating a threat model file from the command line. */
export interface ThreatModelFileOptions {
  /** Emit the structured result as JSON. */
  json?: boolean;
}

/** Outcome of validating a threat model file from the command line. */
export interface ThreatModelFileOutcome {
  /** Process exit code: 0 valid, 1 invalid model, 2 file error. */
  exitCode: 0 | 1 | 2;
  /** Plain-text or JSON output. */
  output: string;
  /** Structured validation result when the file could be read. */
  result?: ThreatModelValidationResult;
}

/**
 * Format a threat model validation result for a terminal.
 *
 * @param result - Threat model validation result
 * @returns Plain-text summary with issue lines
 */
export function formatThreatModelResult(result: ThreatModelValidationResult): string {
  const lines = [
    `Threat model: ${result.modelName ?? 'unknown'} (${result.modelId ?? 'unknown'})`,
    `Version: ${result.modelVersion ?? 'unknown'}`,
    `Assessed: ${result.assessedAt ?? 'unknown'}`,
    `Status: ${result.status === 'valid' ? 'VALID' : 'INVALID'}`,
    `Assets: ${result.summary.assets}`,
    `Boundaries: ${result.summary.boundaries}`,
    `Threats: ${result.summary.threats}`,
    `Mitigated: ${result.summary.mitigated}`,
    `Accepted: ${result.summary.accepted}`,
    `Open: ${result.summary.open}`,
    `Issues: ${result.summary.issues}`,
  ];

  lines.push('', 'Issues:');
  if (result.issues.length === 0) {
    lines.push('- None.');
  } else {
    for (const issue of result.issues) {
      lines.push(
        `- [${issue.severity.toUpperCase()}] ${issue.code} at ${issue.path}: ${issue.message}`
      );
    }
  }

  return lines.join('\n');
}

/**
 * Validate a threat model JSON file from disk.
 *
 * @param filePath - Path to the threat model JSON file
 * @param options - Output format options
 * @returns Exit code, output text, and structured validation result
 */
export async function validateThreatModelFile(
  filePath: string,
  options: ThreatModelFileOptions = {}
): Promise<ThreatModelFileOutcome> {
  let text: string;
  try {
    text = await readFile(filePath, 'utf8');
  } catch {
    return { exitCode: 2, output: `Could not read threat model file: ${filePath}` };
  }
  const result = validateThreatModelJson(text);
  return {
    exitCode: result.status === 'valid' ? 0 : 1,
    output: options.json ? JSON.stringify(result, null, 2) : formatThreatModelResult(result),
    result,
  };
}
