'use client';

import { useId, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { createDefaultAdapters } from '@/lib/workbench/adapters';
import { runSecurityChecks } from '@/lib/workbench/check-runner';
import {
  closeEvidenceException,
  createEvidenceException,
  getExceptionStatus,
} from '@/lib/workbench/exception-register';
import { recordEvidence, reviewEvidenceRecord } from '@/lib/workbench/evidence-ledger';
import { buildAuditReport, renderAuditReportMarkdown } from '@/lib/workbench/report-builder';
import type { SampleSession } from '@/lib/workbench/sample-session';
import type {
  ControlStatus,
  EvidenceException,
  EvidenceRecord,
  ReviewDecision,
} from '@/lib/workbench/types';

const DAY_MS = 24 * 60 * 60 * 1000;

const STATUS_STYLES: Record<ControlStatus, string> = {
  pass: 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200',
  manual: 'bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200',
  'needs-review': 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  fail: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
  error: 'bg-red-200 text-red-950 dark:bg-red-900 dark:text-red-100',
  exception: 'bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-200',
  'not-tested': 'bg-neutral-200 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200',
};

function StatusBadge({ status }: { status: ControlStatus }) {
  return (
    <span
      className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

function openExceptionCount(exceptions: EvidenceException[], now: string): number {
  return exceptions.filter((exception) => getExceptionStatus(exception, now) === 'open').length;
}

/**
 * Interactive dashboard for the Control Evidence Workbench demo.
 *
 * @param props - Initial sample session
 * @returns The workbench dashboard
 */
export function WorkbenchDashboard({ session }: { session: SampleSession }) {
  const [ledger, setLedger] = useState<EvidenceRecord[]>(session.ledger);
  const [exceptions, setExceptions] = useState<EvidenceException[]>(session.exceptions);
  const [batch, setBatch] = useState(2);
  const [reviewer, setReviewer] = useState('Demo reviewer');
  const [message, setMessage] = useState('');
  const [controlId, setControlId] = useState(session.pack.controls[0]?.id ?? '');
  const [reason, setReason] = useState('');
  const [owner, setOwner] = useState('Demo reviewer');
  const [expiresAt, setExpiresAt] = useState(() =>
    new Date(Date.parse(session.report.generatedAt) + 14 * DAY_MS).toISOString().slice(0, 10)
  );
  const now = session.report.generatedAt;
  const formId = useId();

  const report = useMemo(
    () =>
      buildAuditReport({
        pack: session.pack,
        targetName: session.target.name,
        targetId: session.target.id,
        ledger,
        exceptions,
        generatedAt: now,
      }),
    [exceptions, ledger, now, session.pack, session.target.id, session.target.name]
  );
  const markdown = useMemo(() => renderAuditReportMarkdown(report), [report]);
  const openCount = openExceptionCount(exceptions, now);
  const orderedEvidence = useMemo(
    () =>
      [...ledger].sort((left, right) => {
        if (left.reviewState === 'unreviewed' && right.reviewState !== 'unreviewed') return -1;
        if (left.reviewState !== 'unreviewed' && right.reviewState === 'unreviewed') return 1;
        return Date.parse(right.observedAt) - Date.parse(left.observedAt);
      }),
    [ledger]
  );

  function handleReview(record: EvidenceRecord, decision: ReviewDecision) {
    try {
      const reviewed = reviewEvidenceRecord({
        record,
        decision,
        reviewer,
        note: decision === 'accepted' ? 'Reviewed in the demo.' : 'Rejected in the demo.',
        reviewedAt: now,
      });
      setLedger((current) => current.map((item) => (item.id === reviewed.id ? reviewed : item)));
      setMessage(`Evidence ${decision} by ${reviewer || 'reviewer'}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not review evidence.');
    }
  }

  function handleRunChecks() {
    const nextBatch = batch + 1;
    const nextRuns = runSecurityChecks({
      checks: session.checks,
      target: session.target,
      adapters: createDefaultAdapters(),
      runId: `sample-session-${nextBatch}`,
      observedAt: now,
    });
    try {
      const nextRecords = recordEvidence({ runs: nextRuns, ledger, recordedAt: now });
      setLedger((current) => [...current, ...nextRecords]);
      setBatch(nextBatch);
      setMessage(`Recorded ${nextRecords.length} new evidence records.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not run checks.');
    }
  }

  function handleExceptionSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const exception = createEvidenceException({
        id: `exception-${exceptions.length + 1}`,
        controlId,
        reason,
        owner,
        createdAt: now,
        expiresAt: new Date(`${expiresAt}T23:59:59.000Z`).toISOString(),
      });
      setExceptions((current) => [...current, exception]);
      setReason('');
      setMessage('Exception recorded.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not record exception.');
    }
  }

  function handleCloseException(exceptionId: string) {
    const exception = exceptions.find((item) => item.id === exceptionId);
    if (!exception) return;
    try {
      const closed = closeEvidenceException(exception, now);
      setExceptions((current) => current.map((item) => (item.id === closed.id ? closed : item)));
      setMessage('Exception closed.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not close exception.');
    }
  }

  function handleDownloadReport() {
    if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      setMessage('Report preview is ready. Download is unavailable in this environment.');
      return;
    }
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'control-evidence-report.md';
    link.click();
    URL.revokeObjectURL(url);
    setMessage('Markdown report downloaded.');
  }

  return (
    <main id="main-content" className="mx-auto max-w-5xl scroll-mt-20 px-6 py-10">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
            Portfolio piece 01
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Control Evidence Workbench</h1>
          <p className="mt-2 max-w-2xl text-neutral-700 dark:text-neutral-300">
            Turn security controls into checks, hashed evidence, human reviews, exceptions, and an
            audit report. The demo uses a bundled sample target and does not test real systems.
          </p>
        </div>
        <div className="flex gap-2">
          <Button type="button" onClick={handleRunChecks}>
            Run sample checks
          </Button>
          <Button type="button" onClick={handleDownloadReport} className="bg-neutral-700">
            Download markdown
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

      <section aria-labelledby="summary-heading" className="mb-10">
        <h2 id="summary-heading" className="sr-only">
          Summary
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">Controls</p>
            <p className="mt-1 text-2xl font-semibold">{session.pack.controls.length}</p>
          </div>
          <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">Coverage</p>
            <p className="mt-1 text-2xl font-semibold">{Math.round(report.coverage * 100)}%</p>
          </div>
          <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">Needs review</p>
            <p className="mt-1 text-2xl font-semibold">{report.summary['needs-review']}</p>
          </div>
          <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">Failures</p>
            <p className="mt-1 text-2xl font-semibold">{report.summary.fail}</p>
          </div>
          <div className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">Open exceptions</p>
            <p className="mt-1 text-2xl font-semibold">{openCount}</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="controls-heading" className="mb-10">
        <h2 id="controls-heading" className="mb-3 text-xl font-semibold">
          Controls
        </h2>
        <div className="overflow-x-auto rounded border border-neutral-200 dark:border-neutral-800">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">Control status from the evidence ledger</caption>
            <thead className="bg-neutral-100 dark:bg-neutral-900">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">
                  Control
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Status
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Evidence
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Latest
                </th>
              </tr>
            </thead>
            <tbody>
              {report.controls.map((row) => (
                <tr
                  key={row.control.id}
                  className="border-t border-neutral-200 dark:border-neutral-800"
                >
                  <th scope="row" className="px-3 py-2 font-medium">
                    {row.control.title}
                  </th>
                  <td className="px-3 py-2">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="px-3 py-2">{row.evidenceCount}</td>
                  <td className="px-3 py-2">
                    {row.openException ? (
                      <span>
                        Exception: {row.openException.reason} Owner: {row.openException.owner}.
                      </span>
                    ) : row.latestEvidence ? (
                      <span>
                        {row.latestEvidence.summary}{' '}
                        <code className="text-xs">
                          {row.latestEvidence.contentHash.slice(0, 12)}
                        </code>
                      </span>
                    ) : (
                      <span>No evidence yet</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="evidence-heading" className="mb-10">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="evidence-heading" className="text-xl font-semibold">
            Evidence ledger
          </h2>
          <div className="flex items-center gap-2">
            <Label htmlFor={`${formId}-reviewer`}>Reviewer</Label>
            <Input
              id={`${formId}-reviewer`}
              value={reviewer}
              onChange={(event) => setReviewer(event.target.value)}
              className="w-40"
            />
          </div>
        </div>
        <ul className="space-y-3">
          {orderedEvidence.map((record) => (
            <li
              key={record.id}
              className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="font-medium">{record.summary}</p>
                  <p className="mt-1 text-sm text-neutral-700 dark:text-neutral-300">
                    {record.detail}
                  </p>
                  <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">
                    {record.source} · {record.observedAt} ·{' '}
                    <code>{record.contentHash.slice(0, 16)}</code>
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                  <span className="text-xs font-medium uppercase tracking-wide text-neutral-600 dark:text-neutral-400">
                    {record.reviewState}
                  </span>
                  {record.reviewState === 'unreviewed' ? (
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        onClick={() => handleReview(record, 'accepted')}
                        aria-label={`Accept evidence for ${record.summary}`}
                        className="px-3 py-1 text-xs"
                      >
                        Accept
                      </Button>
                      <Button
                        type="button"
                        onClick={() => handleReview(record, 'rejected')}
                        aria-label={`Reject evidence for ${record.summary}`}
                        className="bg-neutral-600 px-3 py-1 text-xs"
                      >
                        Reject
                      </Button>
                    </div>
                  ) : (
                    <p className="text-xs text-neutral-600 dark:text-neutral-400">
                      {record.reviewer}
                    </p>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="exceptions-heading" className="mb-10">
        <h2 id="exceptions-heading" className="mb-3 text-xl font-semibold">
          Exceptions
        </h2>
        <form
          onSubmit={handleExceptionSubmit}
          className="mb-4 grid gap-3 rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:grid-cols-2"
        >
          <div className="flex flex-col gap-1">
            <Label htmlFor={`${formId}-control`}>Control</Label>
            <select
              id={`${formId}-control`}
              value={controlId}
              onChange={(event) => setControlId(event.target.value)}
              className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            >
              {session.pack.controls.map((control) => (
                <option key={control.id} value={control.id}>
                  {control.title}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor={`${formId}-owner`}>Owner</Label>
            <Input
              id={`${formId}-owner`}
              value={owner}
              onChange={(event) => setOwner(event.target.value)}
              required
            />
          </div>
          <div className="flex flex-col gap-1 sm:col-span-2">
            <Label htmlFor={`${formId}-reason`}>Reason</Label>
            <Textarea
              id={`${formId}-reason`}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              required
              rows={2}
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor={`${formId}-expires`}>Expires</Label>
            <Input
              id={`${formId}-expires`}
              type="date"
              value={expiresAt}
              onChange={(event) => setExpiresAt(event.target.value)}
              required
            />
          </div>
          <div className="flex items-end">
            <Button type="submit">Record exception</Button>
          </div>
        </form>
        {exceptions.filter((exception) => getExceptionStatus(exception, now) === 'open').length ===
        0 ? (
          <p className="text-sm text-neutral-600 dark:text-neutral-400">No open exceptions.</p>
        ) : (
          <ul className="space-y-2">
            {exceptions
              .filter((exception) => getExceptionStatus(exception, now) === 'open')
              .map((exception) => {
                const control = session.pack.controls.find(
                  (item) => item.id === exception.controlId
                );
                return (
                  <li
                    key={exception.id}
                    className="flex flex-col gap-2 rounded border border-neutral-200 bg-white p-3 text-sm dark:border-neutral-800 dark:bg-neutral-900 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-medium">{control?.title ?? exception.controlId}</p>
                      <p>{exception.reason}</p>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400">
                        Owner: {exception.owner} · Expires: {exception.expiresAt}
                      </p>
                    </div>
                    <Button
                      type="button"
                      onClick={() => handleCloseException(exception.id)}
                      className="bg-neutral-700 px-3 py-1 text-xs"
                    >
                      Close exception
                    </Button>
                  </li>
                );
              })}
          </ul>
        )}
      </section>

      <section aria-labelledby="report-heading">
        <h2 id="report-heading" className="mb-3 text-xl font-semibold">
          Report preview
        </h2>
        <details className="rounded border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
          <summary className="cursor-pointer font-medium">Show markdown report</summary>
          <pre className="mt-3 overflow-x-auto text-xs">{markdown}</pre>
        </details>
      </section>
    </main>
  );
}
