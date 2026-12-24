'use client';

import { useId, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { downloadTextFile } from '@/lib/download-file';
import {
  verifyEvidenceBundle,
  verifyEvidenceBundleJson,
} from '@/lib/workbench/evidence-bundle-verifier';
import type {
  EvidenceBundle,
  SignatureAuthenticity,
  TrustedSigningKey,
  VerificationIssue,
  VerificationResult,
} from '@/lib/workbench/types';

const STATUS_STYLES = {
  valid: 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200',
  invalid: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
} as const;

const ISSUE_STYLES: Record<VerificationIssue['severity'], string> = {
  critical: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
  high: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  medium: 'bg-neutral-200 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200',
};

const AUTHENTICITY_STYLES: Record<SignatureAuthenticity, string> = {
  signed: 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200',
  unsigned: 'bg-neutral-200 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200',
  untrusted: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  invalid: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
};

const AUTHENTICITY_LABELS: Record<SignatureAuthenticity, string> = {
  signed: 'Signed',
  unsigned: 'Unsigned',
  untrusted: 'Untrusted key',
  invalid: 'Invalid signature',
};

function tamperLatestEvidence(bundle: EvidenceBundle): EvidenceBundle {
  const latestId = bundle.report.controls.find((row) => row.latestEvidence)?.latestEvidence?.id;
  const record = bundle.ledger.find((item) => item.id === latestId) ?? bundle.ledger[0];
  if (record) {
    record.summary = `${record.summary} (edited outside the app)`;
  }
  return bundle;
}

/**
 * Interactive verifier for exported evidence bundles.
 *
 * @param props - Clean sample bundle and trust store
 * @returns The verifier dashboard
 */
export function EvidenceVerifier({
  sampleBundle,
  trustStore,
}: {
  sampleBundle: EvidenceBundle;
  trustStore: TrustedSigningKey[];
}) {
  const sampleJson = useMemo(() => JSON.stringify(sampleBundle, null, 2), [sampleBundle]);
  const [text, setText] = useState(sampleJson);
  const [result, setResult] = useState<VerificationResult>(() =>
    verifyEvidenceBundle(sampleBundle, { trustStore })
  );
  const [message, setMessage] = useState('Clean sample bundle loaded and verified.');
  const formId = useId();

  function verifyText(nextText: string) {
    setText(nextText);
    const nextResult = verifyEvidenceBundleJson(nextText, { trustStore });
    setResult(nextResult);
    setMessage(
      nextResult.status === 'valid'
        ? nextResult.authenticity === 'signed'
          ? 'Bundle passed every integrity check and is signed by a trusted key.'
          : 'Bundle passed every integrity check. No signature supplied.'
        : `Verification found ${nextResult.summary.issues} issue${nextResult.summary.issues === 1 ? '' : 's'}.`
    );
  }

  function handleVerify() {
    verifyText(text);
  }

  function handleLoadSample() {
    verifyText(sampleJson);
    setMessage('Clean sample bundle loaded and verified.');
  }

  function handleSimulateTamper() {
    try {
      const parsed = JSON.parse(text) as EvidenceBundle;
      const tampered = tamperLatestEvidence(parsed);
      verifyText(JSON.stringify(tampered, null, 2));
      setMessage('Edited one evidence summary outside the app and re-verified.');
    } catch {
      setMessage('Could not simulate tamper because the textarea is not valid JSON.');
    }
  }

  function handleDownloadBundle() {
    const downloaded = downloadTextFile({
      content: text,
      filename: 'evidence-bundle.json',
      mimeType: 'application/json',
    });
    if (!downloaded) {
      setMessage('Bundle download is unavailable in this environment.');
      return;
    }
    setMessage('Evidence bundle downloaded.');
  }

  return (
    <main id="main-content" className="mx-auto max-w-5xl scroll-mt-20 px-6 py-10">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
            Portfolio piece 02
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Evidence Bundle Verifier</h1>
          <p className="mt-2 max-w-2xl text-neutral-700 dark:text-neutral-300">
            Recompute every evidence hash, full-record digest, exception digest, report digest, and
            derived report from an exported bundle. Runs locally on untrusted JSON.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={handleVerify}>
            Verify bundle
          </Button>
          <Button type="button" onClick={handleLoadSample} className="bg-neutral-700">
            Load clean sample
          </Button>
        </div>
      </div>

      <p
        role="status"
        aria-live="polite"
        className="mb-4 min-h-6 text-sm text-neutral-700 dark:text-neutral-300"
      >
        {message}
      </p>

      <section aria-labelledby="result-heading" className="mb-8">
        <h2 id="result-heading" className="mb-3 text-xl font-semibold">
          Verification result
        </h2>
        {result.bundleId ? (
          <p className="mb-3 text-sm text-neutral-600 dark:text-neutral-400">
            Bundle <code className="text-xs">{result.bundleId}</code>
          </p>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">Status</p>
            <p className="mt-1">
              <span
                className={`inline-flex rounded px-2 py-0.5 text-sm font-medium ${STATUS_STYLES[result.status]}`}
              >
                {result.status === 'valid' ? 'Valid' : 'Invalid'}
              </span>
            </p>
          </div>
          <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">Authenticity</p>
            <p className="mt-1">
              <span
                className={`inline-flex rounded px-2 py-0.5 text-sm font-medium ${AUTHENTICITY_STYLES[result.authenticity]}`}
              >
                {AUTHENTICITY_LABELS[result.authenticity]}
              </span>
            </p>
          </div>
          <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">Checks passed</p>
            <p className="mt-1 text-2xl font-semibold">
              {result.checks.filter((check) => check.passed).length}/{result.checks.length}
            </p>
          </div>
          <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">Evidence records</p>
            <p className="mt-1 text-2xl font-semibold">{result.summary.evidenceRecords}</p>
          </div>
          <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">Exceptions</p>
            <p className="mt-1 text-2xl font-semibold">{result.summary.exceptions}</p>
          </div>
          <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">Issues</p>
            <p className="mt-1 text-2xl font-semibold">{result.summary.issues}</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="checks-heading" className="mb-8">
        <h2 id="checks-heading" className="mb-3 text-xl font-semibold">
          Checks
        </h2>
        <ul className="space-y-2">
          {result.checks.map((check) => (
            <li
              key={check.id}
              className="flex flex-col gap-1 rounded border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-medium">{check.label}</p>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">{check.detail}</p>
              </div>
              <span
                className={`inline-flex w-fit rounded px-2 py-0.5 text-xs font-medium ${check.passed ? STATUS_STYLES.valid : STATUS_STYLES.invalid}`}
              >
                {check.passed ? 'Passed' : 'Failed'}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="issues-heading" className="mb-8">
        <h2 id="issues-heading" className="mb-3 text-xl font-semibold">
          Issues
        </h2>
        {result.issues.length === 0 ? (
          <p className="text-sm text-neutral-600 dark:text-neutral-400">No issues found.</p>
        ) : (
          <ul className="space-y-2">
            {result.issues.map((issue, index) => (
              <li
                key={`${issue.code}-${issue.path}-${index}`}
                className="rounded border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${ISSUE_STYLES[issue.severity]}`}
                  >
                    {issue.severity}
                  </span>
                  <code className="text-xs font-semibold">{issue.code}</code>
                  <code className="text-xs text-neutral-600 dark:text-neutral-400">
                    {issue.path}
                  </code>
                </div>
                <p className="mt-1 text-sm">{issue.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="bundle-heading" className="mb-8">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="bundle-heading" className="text-xl font-semibold">
            Bundle JSON
          </h2>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={handleSimulateTamper} className="bg-amber-700">
              Simulate tamper
            </Button>
            <Button type="button" onClick={handleDownloadBundle} className="bg-neutral-700">
              Download bundle
            </Button>
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor={`${formId}-bundle`}>Paste or edit bundle JSON</Label>
          <Textarea
            id={`${formId}-bundle`}
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={12}
            spellCheck={false}
            className="w-full font-mono text-xs"
          />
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
          This verifier detects edits and drift. Integrity is separate from authenticity. A valid
          signature only proves that a key in the supplied trust store signed this bundle. An
          unsigned bundle stays tamper-evident, and someone who rewrites it can recompute the
          manifest. The demo trust store contains a demo key whose private key was discarded and is
          not in this repository.
        </p>
      </section>
    </main>
  );
}
