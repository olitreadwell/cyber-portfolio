'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  validateControlMapping,
  type MappingIssueSeverity,
  type MappingPack,
} from '@/lib/workbench/control-mapping';
import type { ControlPack } from '@/lib/workbench/types';

const STATUS_STYLES = {
  valid: 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200',
  invalid: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
} as const;

const FRAMEWORK_STATUS_STYLES = {
  complete: 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200',
  partial: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  missing: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
} as const;

const FRAMEWORK_STATUS_LABELS = {
  complete: 'Complete',
  partial: 'Partial',
  missing: 'Missing',
} as const;

const SEVERITY_STYLES: Record<MappingIssueSeverity, string> = {
  high: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
  medium: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  low: 'bg-neutral-200 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200',
};

function breakDemoMapping(mappingPack: MappingPack): MappingPack {
  const broken = structuredClone(mappingPack);
  const row =
    broken.mappings.find((mapping) => mapping.id === 'map-e8-backups-iso-8-13') ??
    broken.mappings[0];
  if (row) {
    row.targetControlId = 'A.99.99';
  }
  return broken;
}

/**
 * Interactive validator for control crosswalks.
 *
 * @param props - Source control pack and demo mapping pack
 * @returns The mapping validator dashboard
 */
export function ControlMappingValidator({
  sourcePack,
  mappingPack,
}: {
  sourcePack: ControlPack;
  mappingPack: MappingPack;
}) {
  const [broken, setBroken] = useState(false);
  const activePack = useMemo(
    () => (broken ? breakDemoMapping(mappingPack) : mappingPack),
    [broken, mappingPack]
  );
  const result = useMemo(
    () => validateControlMapping({ sourcePack, mappingPack: activePack }),
    [activePack, sourcePack]
  );

  const message =
    result.status === 'invalid'
      ? `Validation found ${result.summary.highIssues} high issue${result.summary.highIssues === 1 ? '' : 's'} and ${result.summary.warnings} warning${result.summary.warnings === 1 ? '' : 's'}.`
      : result.summary.warnings > 0
        ? `Crosswalk is valid with ${result.summary.warnings} warning${result.summary.warnings === 1 ? '' : 's'} to review.`
        : 'Crosswalk is valid with no issues.';

  return (
    <main id="main-content" className="mx-auto max-w-5xl scroll-mt-20 px-6 py-10">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
            Portfolio piece 03
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Control Mapping Validator</h1>
          <p className="mt-2 max-w-2xl text-neutral-700 dark:text-neutral-300">
            Resolve every source control and target control in a crosswalk, derive coverage for each
            framework, and separate broken references from incomplete mappings.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => setBroken(true)} className="bg-amber-700">
            Simulate broken mapping
          </Button>
          <Button type="button" onClick={() => setBroken(false)} className="bg-neutral-700">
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

      <section aria-labelledby="mapping-result-heading" className="mb-8">
        <h2 id="mapping-result-heading" className="mb-3 text-xl font-semibold">
          Validation result
        </h2>
        <p className="mb-3 text-sm text-neutral-600 dark:text-neutral-400">
          Crosswalk <code className="text-xs">{result.mappingPackId}</code> from{' '}
          {result.sourcePackName}
        </p>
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
            <p className="text-sm text-neutral-600 dark:text-neutral-400">Valid mappings</p>
            <p className="mt-1 text-2xl font-semibold">{result.summary.validMappings}</p>
          </div>
          <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">Source controls</p>
            <p className="mt-1 text-2xl font-semibold">{result.summary.sourceControls}</p>
          </div>
          <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">Target frameworks</p>
            <p className="mt-1 text-2xl font-semibold">{result.summary.targetFrameworks}</p>
          </div>
          <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">High issues</p>
            <p className="mt-1 text-2xl font-semibold">{result.summary.highIssues}</p>
          </div>
          <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">Warnings</p>
            <p className="mt-1 text-2xl font-semibold">{result.summary.warnings}</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="coverage-heading" className="mb-8">
        <h2 id="coverage-heading" className="mb-3 text-xl font-semibold">
          Coverage by framework
        </h2>
        {result.frameworks.length === 0 ? (
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            No framework coverage available.
          </p>
        ) : (
          <ul className="space-y-2">
            {result.frameworks.map((framework) => (
              <li
                key={framework.framework}
                className="flex flex-col gap-2 rounded border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium">{framework.frameworkName}</p>
                  <p className="text-sm text-neutral-600 dark:text-neutral-400">
                    {framework.mappedSourceControls}/{framework.totalSourceControls} mapped,{' '}
                    {Math.round(framework.coverage * 100)}% coverage,{' '}
                    {framework.fullCoverageControls} full, {framework.partialCoverageControls}{' '}
                    partial
                  </p>
                </div>
                <span
                  className={`inline-flex w-fit rounded px-2 py-0.5 text-xs font-medium ${FRAMEWORK_STATUS_STYLES[framework.status]}`}
                >
                  {FRAMEWORK_STATUS_LABELS[framework.status]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="mapping-issues-heading" className="mb-8">
        <h2 id="mapping-issues-heading" className="mb-3 text-xl font-semibold">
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
                    className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${SEVERITY_STYLES[issue.severity]}`}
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

      <section aria-labelledby="mapping-table-heading" className="mb-8">
        <h2 id="mapping-table-heading" className="mb-3 text-xl font-semibold">
          Mapping rows
        </h2>
        <div className="space-y-6">
          {result.frameworks.map((framework) => {
            const rows = result.rows.filter(
              (row) => row.mapping.targetFramework === framework.framework
            );
            return (
              <section key={framework.framework} aria-labelledby={`mapping-${framework.framework}`}>
                <h3 id={`mapping-${framework.framework}`} className="mb-2 text-lg font-semibold">
                  {framework.frameworkName} mappings
                </h3>
                {rows.length === 0 ? (
                  <p className="text-sm text-neutral-600 dark:text-neutral-400">
                    No valid mappings.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-neutral-200 dark:border-neutral-800">
                          <th className="py-2 pr-4 font-medium">Source control</th>
                          <th className="py-2 pr-4 font-medium">Target control</th>
                          <th className="py-2 pr-4 font-medium">Coverage</th>
                          <th className="py-2 font-medium">Rationale</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row) => (
                          <tr
                            key={row.mapping.id}
                            className="border-b border-neutral-100 align-top dark:border-neutral-900"
                          >
                            <td className="py-2 pr-4">
                              <p className="font-medium">{row.sourceControl.title}</p>
                              <code className="text-xs text-neutral-600 dark:text-neutral-400">
                                {row.sourceControl.id}
                              </code>
                            </td>
                            <td className="py-2 pr-4">
                              <p className="font-medium">{row.targetControl.id}</p>
                              <span className="text-neutral-600 dark:text-neutral-400">
                                {row.targetControl.title}
                              </span>
                            </td>
                            <td className="py-2 pr-4">
                              <span
                                className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${row.mapping.coverage === 'full' ? STATUS_STYLES.valid : FRAMEWORK_STATUS_STYLES.partial}`}
                              >
                                {row.mapping.coverage === 'full' ? 'Full' : 'Partial coverage'}
                              </span>
                            </td>
                            <td className="py-2 text-neutral-700 dark:text-neutral-300">
                              {row.mapping.rationale}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </section>

      <section
        aria-labelledby="review-boundary-heading"
        className="rounded border border-amber-300 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40"
      >
        <h2 id="review-boundary-heading" className="text-lg font-semibold">
          Review boundary
        </h2>
        <p className="mt-2 text-sm text-neutral-800 dark:text-neutral-200">
          These mappings are illustrative. A control owner must check the source outcome, the
          published target control text, and the rationale before relying on a crosswalk for an
          audit. The demo makes no certification claim.
        </p>
      </section>
    </main>
  );
}
