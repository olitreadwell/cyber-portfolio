import { readFile } from 'node:fs/promises';
import { verifyEvidenceBundleJson } from '@/lib/workbench/evidence-bundle-verifier';
import type { TrustedSigningKey, VerificationResult } from '@/lib/workbench/types';

/** Outcome of verifying a bundle file from the command line. */
export interface BundleFileOutcome {
  /** Process exit code: 0 valid, 1 invalid, 2 file error. */
  exitCode: 0 | 1 | 2;
  /** Human-readable or JSON output. */
  output: string;
  /** Structured result when the file could be read. */
  result?: VerificationResult;
}

/** Options for verifying a bundle file from the command line. */
export interface BundleFileOptions {
  /** Emit the structured verification result as JSON. */
  json?: boolean;
  /** Public keys the verifier accepts for bundle signatures. */
  trustStore?: TrustedSigningKey[];
  /** Reject bundles that do not carry a signature. */
  requireSignature?: boolean;
  /** ISO timestamp used for revocation checks. */
  now?: string;
}

/**
 * Format a verification result for a terminal.
 *
 * @param result - Verification result to format
 * @returns Plain-text summary with issue lines
 */
export function formatVerificationResult(result: VerificationResult): string {
  const passedChecks = result.checks.filter((check) => check.passed).length;
  const signatureCheck = result.checks.find((check) => check.id === 'signature');
  const lines = [
    `Evidence bundle: ${result.bundleId ?? 'unknown'}`,
    `Status: ${result.status === 'valid' ? 'VALID' : 'INVALID'}`,
    `Authenticity: ${result.authenticity.toUpperCase()}`,
    ...(signatureCheck ? [`Signature: ${signatureCheck.detail}`] : []),
    `Checks: ${passedChecks}/${result.checks.length} passed`,
    `Evidence records: ${result.summary.evidenceRecords}`,
    `Exceptions: ${result.summary.exceptions}`,
    `Controls: ${result.summary.controls}`,
    `Issues: ${result.summary.issues}`,
  ];

  if (result.issues.length > 0) {
    lines.push('', 'Issues:');
    for (const issue of result.issues) {
      lines.push(
        `- [${issue.severity.toUpperCase()}] ${issue.code} at ${issue.path}: ${issue.message}`
      );
    }
  }

  return lines.join('\n');
}

/**
 * Verify a JSON evidence bundle from disk.
 *
 * @param filePath - Path to a JSON bundle file
 * @param options - Output format options
 * @returns Exit code and formatted output
 */
export async function verifyBundleFile(
  filePath: string,
  options: BundleFileOptions = {}
): Promise<BundleFileOutcome> {
  try {
    const text = await readFile(filePath, 'utf8');
    const result = verifyEvidenceBundleJson(text, {
      trustStore: options.trustStore,
      requireSignature: options.requireSignature,
      now: options.now,
    });
    return {
      exitCode: result.status === 'valid' ? 0 : 1,
      output: options.json ? JSON.stringify(result, null, 2) : formatVerificationResult(result),
      result,
    };
  } catch {
    return {
      exitCode: 2,
      output: `Could not read bundle file: ${filePath}`,
    };
  }
}

/**
 * Load a trust store JSON array from disk.
 *
 * @param filePath - Path to a JSON file containing an array of trusted keys
 * @returns Trusted signing key records
 */
export async function loadTrustStoreFile(filePath: string): Promise<TrustedSigningKey[]> {
  const text = await readFile(filePath, 'utf8');
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Trust store is not valid JSON.');
  }
  if (!Array.isArray(parsed)) {
    throw new Error('Trust store must be a JSON array.');
  }
  return parsed as TrustedSigningKey[];
}
