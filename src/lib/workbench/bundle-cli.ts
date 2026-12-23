import { readFile } from 'node:fs/promises';
import { verifyEvidenceBundleJson } from '@/lib/workbench/evidence-bundle-verifier';
import type { VerificationResult } from '@/lib/workbench/types';

/** Outcome of verifying a bundle file from the command line. */
export interface BundleFileOutcome {
  /** Process exit code: 0 valid, 1 invalid, 2 file error. */
  exitCode: 0 | 1 | 2;
  /** Human-readable or JSON output. */
  output: string;
  /** Structured result when the file could be read. */
  result?: VerificationResult;
}

/**
 * Format a verification result for a terminal.
 *
 * @param result - Verification result to format
 * @returns Plain-text summary with issue lines
 */
export function formatVerificationResult(result: VerificationResult): string {
  const passedChecks = result.checks.filter((check) => check.passed).length;
  const lines = [
    `Evidence bundle: ${result.bundleId ?? 'unknown'}`,
    `Status: ${result.status === 'valid' ? 'VALID' : 'INVALID'}`,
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
  options: { json?: boolean } = {}
): Promise<BundleFileOutcome> {
  try {
    const text = await readFile(filePath, 'utf8');
    const result = verifyEvidenceBundleJson(text);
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
