'use client';

import { useId, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { downloadTextFile } from '@/lib/download-file';
import { renderBundleComparisonMarkdown } from '@/lib/workbench/bundle-comparison-report';
import {
  compareEvidenceBundleJson,
  compareEvidenceBundles,
} from '@/lib/workbench/evidence-bundle-compare';
import type { BundleComparison, EvidenceBundle } from '@/lib/workbench/types';

const STATUS_STYLES = {
  changed: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  unchanged: 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200',
} as const;

const CHANGE_STYLES = {
  added: 'bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200',
  modified: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  removed: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
} as const;

function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

function deltaLabel(delta: number): string {
  const points = Math.round(delta * 100);
  if (points === 0) return '0 percentage points';
  return `${points > 0 ? '+' : ''}${points} percentage points`;
}

function signatureLabel(snapshot: BundleComparison['signature']['baseline']): string {
  if (!snapshot.signed) return 'Unsigned';
  return `Signed (${snapshot.keyId ?? 'unknown key'})`;
}

function SummaryCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <p className="text-sm text-neutral-600 dark:text-neutral-400">{label}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

/**
 * Interactive comparator for two exported evidence bundles.
 *
 * @param props - Baseline and current sample bundles
 * @returns The bundle comparator dashboard
 */
export function BundleComparator({
  baseline,
  current,
}: {
  baseline: EvidenceBundle;
  current: EvidenceBundle;
}) {
  const baselineJson = useMemo(() => JSON.stringify(baseline, null, 2), [baseline]);
  const currentJson = useMemo(() => JSON.stringify(current, null, 2), [current]);
  const demoComparison = useMemo(
    () => compareEvidenceBundles(baseline, current),
    [baseline, current]
  );
  const [baselineText, setBaselineText] = useState(baselineJson);
  const [currentText, setCurrentText] = useState(currentJson);
  const [comparison, setComparison] = useState<BundleComparison | null>(demoComparison);
  const [message, setMessage] = useState('Drift sample loaded and compared.');
  const baselineFieldId = useId();
  const currentFieldId = useId();

  function applyComparison(nextBaselineText: string, nextCurrentText: string) {
    const outcome = compareEvidenceBundleJson(nextBaselineText, nextCurrentText);
    if (!outcome.ok) {
      setComparison(null);
      setMessage(outcome.message);
      return;
    }
    setComparison(outcome.comparison);
    setMessage(
      outcome.comparison.status === 'changed'
        ? `Comparison found ${outcome.comparison.summary.controlChanges} control change${outcome.comparison.summary.controlChanges === 1 ? '' : 's'}.`
        : 'No drift found between the two bundles.'
    );
  }

  function handleCompare() {
    applyComparison(baselineText, currentText);
  }

  function handleShowUnchanged() {
    setBaselineText(currentText);
    applyComparison(currentText, currentText);
  }

  function handleLoadDriftSample() {
    setBaselineText(baselineJson);
    setCurrentText(currentJson);
    setComparison(demoComparison);
    setMessage('Drift sample loaded and compared.');
  }

  function handleDownload() {
    if (!comparison) {
      setMessage('No comparison available to download.');
      return;
    }
    const downloaded = downloadTextFile({
      content: renderBundleComparisonMarkdown(comparison),
      filename: 'evidence-drift-report.md',
      mimeType: 'text/markdown',
    });
    setMessage(
      downloaded
        ? 'Drift report downloaded.'
        : 'Drift report download is unavailable in this environment.'
    );
  }

  return (
    <main id="main-content" className="mx-auto max-w-5xl scroll-mt-20 px-6 py-10">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
            Portfolio piece 04
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Evidence Bundle Comparator</h1>
          <p className="mt-2 max-w-2xl text-neutral-700 dark:text-neutral-300">
            Compare two verified bundles by stable identifiers. See coverage movement, control
            status changes, evidence and review drift, exception changes, and signing key changes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={handleCompare}>
            Compare bundles
          </Button>
          <Button type="button" onClick={handleLoadDriftSample} className="bg-neutral-700">
            Load drift sample
          </Button>
        </div>
      </div>

      <p
        role="status"
        aria-live="polite"
        className="mb-4 min-h-6 whitespace-pre-line text-sm text-neutral-700 dark:text-neutral-300"
      >
        {message}
      </p>

      {comparison ? (
        <>
          <section aria-labelledby="comparison-heading" className="mb-8">
            <h2 id="comparison-heading" className="mb-3 text-xl font-semibold">
              Comparison result
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <SummaryCard label="Status">
                <span
                  className={`inline-flex rounded px-2 py-0.5 text-sm font-medium ${STATUS_STYLES[comparison.status]}`}
                >
                  {comparison.status === 'changed' ? 'Changed' : 'Unchanged'}
                </span>
              </SummaryCard>
              <SummaryCard label="Comparable">
                <span className="text-lg font-semibold">
                  {comparison.comparable ? 'Yes' : 'No'}
                </span>
              </SummaryCard>
              <SummaryCard label="Coverage">
                <p className="text-lg font-semibold">
                  {percent(comparison.coverage.baseline)} to {percent(comparison.coverage.current)}
                </p>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  {deltaLabel(comparison.coverage.delta)}
                </p>
              </SummaryCard>
              <SummaryCard label="Controls changed">
                <p className="text-2xl font-semibold">{comparison.summary.controlChanges}</p>
              </SummaryCard>
              <SummaryCard label="Evidence changes">
                <p className="text-sm">
                  Added {comparison.summary.addedEvidence}, modified{' '}
                  {comparison.summary.modifiedEvidence}, removed{' '}
                  {comparison.summary.removedEvidence}
                </p>
              </SummaryCard>
              <SummaryCard label="Exceptions">
                <p className="text-sm">
                  Added {comparison.summary.addedExceptions}, modified{' '}
                  {comparison.summary.modifiedExceptions}, removed{' '}
                  {comparison.summary.removedExceptions}
                </p>
              </SummaryCard>
            </div>
          </section>

          <section aria-labelledby="warnings-heading" className="mb-8">
            <h2 id="warnings-heading" className="mb-3 text-xl font-semibold">
              Compatibility warnings
            </h2>
            {comparison.warnings.length === 0 ? (
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                No compatibility warnings.
              </p>
            ) : (
              <ul className="space-y-2">
                {comparison.warnings.map((warning) => (
                  <li
                    key={warning.code}
                    className="rounded border border-amber-300 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/40"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="text-xs font-semibold">{warning.code}</code>
                      <span className="text-xs uppercase text-neutral-600 dark:text-neutral-400">
                        {warning.severity}
                      </span>
                    </div>
                    <p className="mt-1 text-sm">{warning.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="controls-changed-heading" className="mb-8">
            <h2 id="controls-changed-heading" className="mb-3 text-xl font-semibold">
              Control status changes
            </h2>
            {comparison.controlChanges.length === 0 ? (
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                No control status changes.
              </p>
            ) : (
              <ul className="space-y-2">
                {comparison.controlChanges.map((change) => (
                  <li
                    key={change.controlId}
                    className="rounded border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900"
                  >
                    <p className="font-medium">{change.title}</p>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400">
                      {change.baselineStatus ?? 'absent'} to {change.currentStatus ?? 'absent'}
                    </p>
                    <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
                      Evidence count {change.baselineEvidenceCount} to {change.currentEvidenceCount}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="evidence-changes-heading" className="mb-8">
            <h2 id="evidence-changes-heading" className="mb-3 text-xl font-semibold">
              Evidence changes
            </h2>
            {comparison.evidenceChanges.length === 0 ? (
              <p className="text-sm text-neutral-600 dark:text-neutral-400">No evidence changes.</p>
            ) : (
              <ul className="space-y-2">
                {comparison.evidenceChanges.map((change) => (
                  <li
                    key={change.recordId}
                    className="rounded border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${CHANGE_STYLES[change.kind]}`}
                      >
                        {change.kind}
                      </span>
                      <code className="text-xs">{change.recordId}</code>
                    </div>
                    <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                      Check {change.checkId}
                      {change.changedFields.length > 0
                        ? `: ${change.changedFields.join(', ')}`
                        : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="review-changes-heading" className="mb-8">
            <h2 id="review-changes-heading" className="mb-3 text-xl font-semibold">
              Review changes
            </h2>
            {comparison.reviewChanges.length === 0 ? (
              <p className="text-sm text-neutral-600 dark:text-neutral-400">No review changes.</p>
            ) : (
              <ul className="space-y-2">
                {comparison.reviewChanges.map((change) => (
                  <li
                    key={change.recordId}
                    className="rounded border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900"
                  >
                    <code className="text-xs">{change.recordId}</code>
                    <p className="mt-1 text-sm">
                      {change.baselineReviewState} to {change.currentReviewState} by{' '}
                      {change.currentReviewer ?? 'no reviewer'}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="exception-changes-heading" className="mb-8">
            <h2 id="exception-changes-heading" className="mb-3 text-xl font-semibold">
              Exception changes
            </h2>
            {comparison.exceptionChanges.length === 0 ? (
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                No exception changes.
              </p>
            ) : (
              <ul className="space-y-2">
                {comparison.exceptionChanges.map((change) => (
                  <li
                    key={change.exceptionId}
                    className="rounded border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${CHANGE_STYLES[change.kind]}`}
                      >
                        {change.kind}
                      </span>
                      <code className="text-xs">{change.exceptionId}</code>
                    </div>
                    <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                      {change.baselineStatus ?? 'absent'} to {change.currentStatus ?? 'absent'}.
                      Owner {change.owner}. Expires {change.expiresAt}.
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : (
        <section className="mb-8 rounded border border-red-300 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/40">
          <h2 className="text-lg font-semibold">Comparison unavailable</h2>
          <p className="mt-2 text-sm">Fix the bundle JSON and compare again.</p>
        </section>
      )}

      <section aria-labelledby="signature-heading" className="mb-8">
        <h2 id="signature-heading" className="mb-3 text-xl font-semibold">
          Signature metadata
        </h2>
        {comparison ? (
          <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm">
              {signatureLabel(comparison.signature.baseline)} to{' '}
              {signatureLabel(comparison.signature.current)}
            </p>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
              Key changed: {comparison.signature.keyChanged ? 'yes' : 'no'}. This is metadata only.
              Trust comes from the verifier trust store.
            </p>
          </div>
        ) : (
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Signature metadata is unavailable until both bundles pass integrity checks.
          </p>
        )}
      </section>

      <section aria-labelledby="inputs-heading" className="mb-8">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="inputs-heading" className="text-xl font-semibold">
            Bundle JSON
          </h2>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={handleShowUnchanged} className="bg-neutral-700">
              Show unchanged
            </Button>
            <Button type="button" onClick={handleDownload} className="bg-neutral-700">
              Download drift report
            </Button>
          </div>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-1">
            <Label htmlFor={baselineFieldId}>Baseline bundle JSON</Label>
            <Textarea
              id={baselineFieldId}
              value={baselineText}
              onChange={(event) => setBaselineText(event.target.value)}
              rows={12}
              spellCheck={false}
              className="w-full font-mono text-xs"
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor={currentFieldId}>Current bundle JSON</Label>
            <Textarea
              id={currentFieldId}
              value={currentText}
              onChange={(event) => setCurrentText(event.target.value)}
              rows={12}
              spellCheck={false}
              className="w-full font-mono text-xs"
            />
          </div>
        </div>
      </section>

      <section
        aria-labelledby="trust-heading"
        className="rounded border border-amber-300 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40"
      >
        <h2 id="trust-heading" className="text-lg font-semibold">
          Trust boundary
        </h2>
        <p className="mt-2 text-sm text-neutral-800 dark:text-neutral-200">
          This comparator verifies payload integrity before comparing. It does not decide whether a
          signature key is trusted. A key change is visible here, and the verifier checks the key
          against the trust store supplied by the reviewer.
        </p>
      </section>
    </main>
  );
}
