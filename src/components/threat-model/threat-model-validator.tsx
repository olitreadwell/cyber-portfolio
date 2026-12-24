'use client';

import { useId, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  STRIDE_CATEGORIES,
  type ThreatCategory,
  type ThreatEntry,
  type ThreatModel,
  type ThreatModelValidationResult,
} from '@/lib/workbench/threat-model-types';
import { validateThreatModel, validateThreatModelJson } from '@/lib/workbench/threat-model';

const STATUS_STYLES = {
  valid: 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200',
  invalid: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
} as const;

const THREAT_STATUS_STYLES = {
  mitigated: 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200',
  accepted: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  open: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
} as const;

const CATEGORY_LABELS: Record<ThreatCategory, string> = {
  spoofing: 'Spoofing',
  tampering: 'Tampering',
  repudiation: 'Repudiation',
  'information-disclosure': 'Information disclosure',
  'denial-of-service': 'Denial of service',
  'elevation-of-privilege': 'Elevation of privilege',
};

function assetName(model: ThreatModel, assetId: string): string {
  return model.assets.find((asset) => asset.id === assetId)?.name ?? `Unknown asset (${assetId})`;
}

function boundaryName(model: ThreatModel, boundaryId: string): string {
  return (
    model.boundaries.find((boundary) => boundary.id === boundaryId)?.name ??
    `Unknown boundary (${boundaryId})`
  );
}

function SummaryCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <p className="text-sm text-neutral-600 dark:text-neutral-400">{label}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function ThreatCard({ model, threat }: { model: ThreatModel; threat: ThreatEntry }) {
  return (
    <li className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-semibold">{threat.title}</h4>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            Owner {threat.owner || 'missing'}. Likelihood {threat.likelihood}. Residual risk{' '}
            {threat.residualRisk}.
          </p>
        </div>
        <span
          className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${THREAT_STATUS_STYLES[threat.status]}`}
        >
          {threat.status}
        </span>
      </div>
      <p className="mt-2 text-sm">{threat.scenario}</p>
      <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">Impact: {threat.impact}</p>
      <p className="mt-2 text-sm">
        Asset: <span>{assetName(model, threat.assetId)}</span>
      </p>
      <p className="text-sm">
        Boundary: <span>{boundaryName(model, threat.boundaryId)}</span>
      </p>
      {threat.mitigations.length > 0 ? (
        <ul className="mt-2 space-y-1">
          {threat.mitigations.map((mitigation) => (
            <li key={mitigation.id} className="text-sm">
              {mitigation.description || 'Missing mitigation description'}. Verification:{' '}
              <code className="text-xs">{mitigation.verification || 'Missing verification'}</code>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-red-800 dark:text-red-300">No mitigations recorded.</p>
      )}
      {threat.riskAcceptance ? (
        <p className="mt-2 text-sm text-amber-800 dark:text-amber-300">
          Risk acceptance: {threat.riskAcceptance.reason} Owner: {threat.riskAcceptance.owner}.
          Expires: {threat.riskAcceptance.expiresAt}.
        </p>
      ) : null}
    </li>
  );
}

/**
 * Interactive validator for the portfolio threat model.
 *
 * @param props - Clean model and broken simulation model
 * @returns The threat model validator dashboard
 */
export function ThreatModelValidator({
  initialModel,
  brokenModel,
}: {
  initialModel: ThreatModel;
  brokenModel: ThreatModel;
}) {
  const initialJson = useMemo(() => JSON.stringify(initialModel, null, 2), [initialModel]);
  const initialResult = useMemo(() => validateThreatModel(initialModel), [initialModel]);
  const [modelText, setModelText] = useState(initialJson);
  const [model, setModel] = useState<ThreatModel | null>(initialModel);
  const [result, setResult] = useState<ThreatModelValidationResult>(initialResult);
  const [message, setMessage] = useState('Clean sample model loaded and validated.');
  const modelFieldId = useId();

  function handleValidate() {
    const nextResult = validateThreatModelJson(modelText);
    setResult(nextResult);
    if (nextResult.modelId) {
      try {
        setModel(JSON.parse(modelText) as ThreatModel);
      } catch {
        setModel(null);
      }
    } else {
      setModel(null);
    }
    setMessage(
      nextResult.status === 'valid'
        ? 'Model passed every validation check.'
        : `Validation found ${nextResult.summary.issues} issue${nextResult.summary.issues === 1 ? '' : 's'}.`
    );
  }

  function handleSimulateBroken() {
    setModelText(JSON.stringify(brokenModel, null, 2));
    setModel(brokenModel);
    setResult(validateThreatModel(brokenModel));
    setMessage('Broken model loaded to show validation issues.');
  }

  function handleLoadClean() {
    setModelText(initialJson);
    setModel(initialModel);
    setResult(initialResult);
    setMessage('Clean sample model loaded and validated.');
  }

  return (
    <main id="main-content" className="mx-auto max-w-5xl scroll-mt-20 px-6 py-10">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
            Portfolio piece 05
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Threat Model Validator</h1>
          <p className="mt-2 max-w-2xl text-neutral-700 dark:text-neutral-300">
            Model the portfolio trust boundaries, STRIDE threats, mitigations, verification
            evidence, residual risk, and time-boxed risk acceptance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={handleValidate}>
            Validate model
          </Button>
          <Button type="button" onClick={handleLoadClean} className="bg-neutral-700">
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
          Validation result
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <SummaryCard label="Status">
            <span
              className={`inline-flex rounded px-2 py-0.5 text-sm font-medium ${STATUS_STYLES[result.status]}`}
            >
              {result.status === 'valid' ? 'Valid' : 'Invalid'}
            </span>
          </SummaryCard>
          <SummaryCard label="Assets">
            <p className="text-2xl font-semibold">{result.summary.assets}</p>
          </SummaryCard>
          <SummaryCard label="Trust boundaries">
            <p className="text-2xl font-semibold">{result.summary.boundaries}</p>
          </SummaryCard>
          <SummaryCard label="Threats">
            <p className="text-2xl font-semibold">{result.summary.threats}</p>
          </SummaryCard>
          <SummaryCard label="Threat status">
            <p className="text-sm">
              {result.summary.mitigated} mitigated, {result.summary.accepted} accepted,{' '}
              {result.summary.open} open
            </p>
          </SummaryCard>
          <SummaryCard label="Issues">
            <p className="text-2xl font-semibold">{result.summary.issues}</p>
          </SummaryCard>
        </div>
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
                  <span className="inline-flex rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-900 dark:bg-red-950 dark:text-red-200">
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

      <section aria-labelledby="stride-heading" className="mb-8">
        <h2 id="stride-heading" className="mb-3 text-xl font-semibold">
          STRIDE coverage
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {STRIDE_CATEGORIES.map((category) => (
            <div
              key={category}
              className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                {CATEGORY_LABELS[category]}
              </p>
              <p className="mt-1 text-2xl font-semibold">{result.byCategory[category]}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="boundaries-heading" className="mb-8">
        <h2 id="boundaries-heading" className="mb-3 text-xl font-semibold">
          Trust boundaries
        </h2>
        {model ? (
          <ul className="space-y-2">
            {model.boundaries.map((boundary) => (
              <li
                key={boundary.id}
                className="rounded border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <p className="font-medium">{boundary.name}</p>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  {boundary.from} to {boundary.to}
                </p>
                <p className="mt-1 text-sm">{boundary.description}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Trust boundaries are unavailable until the model shape is valid.
          </p>
        )}
      </section>

      <section aria-labelledby="threats-heading" className="mb-8">
        <h2 id="threats-heading" className="mb-3 text-xl font-semibold">
          Threat register
        </h2>
        {model ? (
          <div className="space-y-6">
            {STRIDE_CATEGORIES.map((category) => {
              const threats = model.threats.filter((threat) => threat.category === category);
              if (threats.length === 0) return null;
              return (
                <section key={category}>
                  <h3 className="mb-2 text-lg font-semibold">{CATEGORY_LABELS[category]}</h3>
                  <ul className="space-y-2">
                    {threats.map((threat, index) => (
                      <ThreatCard key={`${threat.id}-${index}`} model={model} threat={threat} />
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            The threat register is unavailable until the model shape is valid.
          </p>
        )}
      </section>

      <section aria-labelledby="model-heading" className="mb-8">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="model-heading" className="text-xl font-semibold">
            Model JSON
          </h2>
          <Button type="button" onClick={handleSimulateBroken} className="bg-amber-700">
            Simulate broken model
          </Button>
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor={modelFieldId}>Threat model JSON</Label>
          <Textarea
            id={modelFieldId}
            value={modelText}
            onChange={(event) => setModelText(event.target.value)}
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
          Model boundary
        </h2>
        <p className="mt-2 text-sm text-neutral-800 dark:text-neutral-200">
          This model is documentation, not proof. A verification path shows where evidence should
          exist. A reviewer still checks that the test or control covers the threat.
        </p>
      </section>
    </main>
  );
}
