import Link from 'next/link';

/**
 * Portfolio landing page.
 *
 * @returns The homepage section
 */
export default function HomePage() {
  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center gap-8 px-6 py-16 scroll-mt-20"
    >
      <div>
        <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
          Security engineering portfolio
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">Cyber Portfolio</h1>
        <p className="mt-4 max-w-2xl text-lg text-neutral-700 dark:text-neutral-300">
          Working tools for security controls, evidence, human review, verifiable bundles, and
          audit-ready reporting. Each piece is small enough to inspect and reusable across security
          and compliance roles.
        </p>
        <div className="mt-6 flex flex-wrap gap-4">
          <Link
            className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-900"
            href="/workbench"
          >
            Open the workbench
          </Link>
          <Link
            className="rounded border border-neutral-300 px-4 py-2 text-sm font-medium dark:border-neutral-700"
            href="/verifier"
          >
            Verify a bundle
          </Link>
          <Link
            className="rounded border border-neutral-300 px-4 py-2 text-sm font-medium dark:border-neutral-700"
            href="/mappings"
          >
            Validate mappings
          </Link>
          <Link
            className="rounded border border-neutral-300 px-4 py-2 text-sm font-medium dark:border-neutral-700"
            href="/compare"
          >
            Compare bundles
          </Link>
          <Link
            className="rounded border border-neutral-300 px-4 py-2 text-sm font-medium dark:border-neutral-700"
            href="/threat-model"
          >
            Validate threat model
          </Link>
          <Link
            className="rounded border border-neutral-300 px-4 py-2 text-sm font-medium dark:border-neutral-700"
            href="/help"
          >
            Site help
          </Link>
        </div>
      </div>

      <section aria-labelledby="pieces-heading">
        <h2 id="pieces-heading" className="text-2xl font-semibold">
          Portfolio pieces
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <article className="rounded border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">01</p>
            <h3 className="mt-1 text-xl font-semibold">Control Evidence Workbench</h3>
            <p className="mt-2 text-neutral-700 dark:text-neutral-300">
              A TypeScript and Next.js app that turns security controls into checks, hashed
              evidence, human reviews, time-boxed exceptions, and a downloadable audit report. It
              runs against a bundled sample target, so the demo never touches a real system.
            </p>
            <Link
              className="mt-4 inline-block text-blue-700 underline dark:text-blue-400"
              href="/workbench"
            >
              Open Control Evidence Workbench
            </Link>
          </article>
          <article className="rounded border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">02</p>
            <h3 className="mt-1 text-xl font-semibold">Evidence Bundle Verifier</h3>
            <p className="mt-2 text-neutral-700 dark:text-neutral-300">
              Export the workbench state as a versioned bundle, then verify it locally. The tool
              recomputes evidence hashes, review digests, exception and report digests, and the
              derived audit report. Edits outside the app become visible issues with exact paths.
            </p>
            <Link
              className="mt-4 inline-block text-blue-700 underline dark:text-blue-400"
              href="/verifier"
            >
              Open Evidence Bundle Verifier
            </Link>
          </article>
          <article className="rounded border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">03</p>
            <h3 className="mt-1 text-xl font-semibold">Control Mapping Validator</h3>
            <p className="mt-2 text-neutral-700 dark:text-neutral-300">
              Check a crosswalk from the Essential Eight to ISO/IEC 27001:2022, NIST CSF 2.0, and
              SOC 2. Broken target ids, duplicate mappings, and missing coverage become explicit
              issues, while partial mappings stay visible as warnings.
            </p>
            <Link
              className="mt-4 inline-block text-blue-700 underline dark:text-blue-400"
              href="/mappings"
            >
              Open Control Mapping Validator
            </Link>
          </article>
          <article className="rounded border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">04</p>
            <h3 className="mt-1 text-xl font-semibold">Evidence Bundle Comparator</h3>
            <p className="mt-2 text-neutral-700 dark:text-neutral-300">
              Compare two verified bundles by stable identifiers. Coverage movement, control status
              changes, evidence and review drift, exception changes, and signing key changes appear
              in one drift report.
            </p>
            <Link
              className="mt-4 inline-block text-blue-700 underline dark:text-blue-400"
              href="/compare"
            >
              Open Evidence Bundle Comparator
            </Link>
          </article>
          <article className="rounded border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">05</p>
            <h3 className="mt-1 text-xl font-semibold">Threat Model Validator</h3>
            <p className="mt-2 text-neutral-700 dark:text-neutral-300">
              Model assets, trust boundaries, STRIDE threats, mitigations, verification evidence,
              residual risk, and time-boxed risk acceptance. Missing links and stale acceptance
              become explicit issues.
            </p>
            <Link
              className="mt-4 inline-block text-blue-700 underline dark:text-blue-400"
              href="/threat-model"
            >
              Open Threat Model Validator
            </Link>
          </article>
        </div>
      </section>

      <section aria-labelledby="why-heading">
        <h2 id="why-heading" className="text-2xl font-semibold">
          Why this exists
        </h2>
        <p className="mt-3 max-w-2xl text-neutral-700 dark:text-neutral-300">
          Compliance teams still collect too much evidence by hand. This portfolio shows how to turn
          manual checks into repeatable tests, keep a review trail, and make gaps visible instead of
          hiding them in a spreadsheet.
        </p>
      </section>
    </main>
  );
}
