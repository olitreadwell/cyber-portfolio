import { readFile } from 'node:fs/promises';
import { compareEvidenceBundleJson } from '@/lib/workbench/evidence-bundle-compare';
import {
  formatBundleComparisonText,
  renderBundleComparisonMarkdown,
} from '@/lib/workbench/bundle-comparison-report';
import type { BundleComparison } from '@/lib/workbench/types';

/** Options for comparing two bundle files from the command line. */
export interface BundleCompareFileOptions {
  /** Emit the structured comparison as JSON. */
  json?: boolean;
  /** Emit the comparison as a Markdown drift report. */
  markdown?: boolean;
}

/** Outcome of comparing two bundle files from the command line. */
export interface BundleCompareFileOutcome {
  /** Process exit code: 0 compared, 1 invalid bundle, 2 file error. */
  exitCode: 0 | 1 | 2;
  /** Plain-text, JSON, or Markdown output. */
  output: string;
  /** Structured comparison when both bundles passed integrity checks. */
  comparison?: BundleComparison;
}

/**
 * Compare two evidence bundle files from disk.
 *
 * @param baselinePath - Path to the baseline bundle JSON
 * @param currentPath - Path to the current bundle JSON
 * @param options - Output format options
 * @returns Exit code, formatted output, and structured comparison
 */
export async function compareBundleFiles(
  baselinePath: string,
  currentPath: string,
  options: BundleCompareFileOptions = {}
): Promise<BundleCompareFileOutcome> {
  let baselineText: string;
  try {
    baselineText = await readFile(baselinePath, 'utf8');
  } catch {
    return {
      exitCode: 2,
      output: `Could not read baseline bundle file: ${baselinePath}`,
    };
  }
  let currentText: string;
  try {
    currentText = await readFile(currentPath, 'utf8');
  } catch {
    return {
      exitCode: 2,
      output: `Could not read current bundle file: ${currentPath}`,
    };
  }

  const outcome = compareEvidenceBundleJson(baselineText, currentText);
  if (!outcome.ok) {
    return { exitCode: 1, output: outcome.message };
  }
  const output = options.json
    ? JSON.stringify(outcome.comparison, null, 2)
    : options.markdown
      ? renderBundleComparisonMarkdown(outcome.comparison)
      : formatBundleComparisonText(outcome.comparison);
  return { exitCode: 0, output, comparison: outcome.comparison };
}
