# AGENTS.md

<!-- coding-standards:begin -->
Project coding rules: `CODING_STANDARDS.md`. Global baseline:
`~/.agents/standards/CODING_STANDARDS.md`. Read both before changing
behaviour.
<!-- coding-standards:end -->


Instructions for artificial intelligence coding agents working in this repo. Read this before
editing anything.

## Where the rules live

- `docs/contributing/` is the shared contributing standard for every change:
  principles, workflow, quality, testing, git, security, documentation,
  verification. Read `docs/contributing/00-index.md` first.
- This file and `CLAUDE.md` hold stack-specific rules. Where they conflict
  with the generic guide, the stack-specific rules win.
- `docs/style-guide.md` and `docs/llm-agent-optimization.md` are the writing
  rules that make this repo navigable by humans and agents alike.
- `CONSTRAINTS.md` is the quality bar: the floor, the numbers, and the one
  rule that matters most, which is that it is not weakened to make a change
  pass. Read it before writing code.
- `CODING_STANDARDS.md` holds the repo commands and the test-first floor. The
  global baseline is `~/.agents/standards/CODING_STANDARDS.md`. Run
  `coding-standards` after a stack change so the commands stay true.
- `docs/agents/` holds the tracker, label, and domain-doc conventions the
  engineering skills read.
- `map/AGENTS.md` maps the repo's objects, processes and change impacts.

## What this is

A reusable cyber security portfolio. The workbench in `src/lib/workbench/` and
`src/components/workbench/` turns controls into checks, hashed evidence, human
reviews, exceptions, and audit reports. The verifier checks exported bundles
and optional Ed25519 signatures against an explicit trust store. The mapping
validator checks cross-framework crosswalks against a versioned catalog. The
bundle comparator compares two verified bundles and reports assurance drift.
The threat model validator checks assets, trust boundaries, STRIDE threats,
mitigations, verification paths, and time-boxed risk acceptance. The demos use
bundled sample data and never test real systems.

## Rules

Read `CODING_STANDARDS.md` for test-first and code conventions,
`CONSTRAINTS.md` for the quality floor and exceptions, and
`docs/style-guide.md` for interface and writing rules.

Run `pnpm run check` before and after a change. Its steps live in
`package.json`. `.github/workflows/ci.yml` defines what the automated checks run.

Workbench rules:

- Keep domain logic in `src/lib/workbench/` and UI in `src/components/workbench/`.
- A failed adapter becomes `error`, never `pass`.
- Evidence records are append-only. Corrections create a new record.
- Exceptions need an owner and an expiry. Expired exceptions do not count.
- Coverage comes from accepted evidence, not from open exceptions.

## Artificial intelligence features

- Read `docs/ai.md` before adding one. The seam lives in `src/lib/ai/` and is
  off unless `AI_API_KEY` is set, so no check needs a provider key.
- Prompts are versioned definitions in `src/server/`. Bump the version when
  the system text changes, and log the prompt hash with the completion.
- Third-party text reaches a model only through `fenceUntrustedContent()`,
  and obvious personal data goes through `redactPersonalData()` first.
- A prompt change ships with an eval. `pnpm run evals` grades the cases in
  `evals/cases/` and writes `evals/report.json`.
- Never put a provider key in the repo, a log line, or a response body.

## Contact, feedback, and help

When a change touches `/help`, `/contact`, `/feedback`, `/docs`, or any
`/api/contact`, `/api/feedback`, or `/.well-known/feedback.json` path, read
`docs/contact.md`. The route contract is in `docs/api.md`.

## Naming and discoverability

Follow the naming and test-file rules in `CODING_STANDARDS.md`.

## Interface conventions (Radix-first)

- Prefer Radix primitives (`@radix-ui/react-*`, wrapped in
  `src/components/ui/`) over hand-rolled equivalents for label, select,
  dialog, accordion, and tooltip. They ship keyboard navigation, focus
  management, and accessibility attributes for free.
- Only hand-roll a component when Radix has no primitive for it (native
  inputs/textarea). Keep those in `src/components/ui` so every form shares
  one style.
- Radix Select is not a native form control: keep a hidden
  `<input type="hidden" name=... value=...>` in the form so values submit.
- Add new interface wrappers to `src/components/ui/` with a doc comment on each
  export. Never fork a page-local copy of a shared style.

## Links

- Every external link (`https://`, `//`) gets `target="_blank"` and
  `rel="noopener noreferrer"`. Enforced by `check:external-links` in the
  `check` chain. Internal navigation stays same-tab.

## Workflow

1. Read `docs/contributing/00-index.md`, then this file, `CLAUDE.md`,
   `docs/engineering.md`, `docs/style-guide.md`.
2. Make the smallest change that does the job.
3. Update docs in the same change as the behavior they describe.
4. Commit with conventional messages (`feat:`, `fix:`, `docs:`, `ci:`, ...).
5. Run `pnpm run check`. Fix failures. Repeat until green.

## Branch policy

- Feature work happens on short-lived branches. Pull requests merge into `development`.
- `development` -> `main` is the single integration pull request, kept up to date.
- After merge, feature branches are deleted.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
