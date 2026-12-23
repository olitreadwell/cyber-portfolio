# Design brief: Control Evidence Workbench

- Status: accepted for first build
- Date: 2026-12-23
- Owner: Oli Treadwell

## Round 1: frame

### Problem

Small security and compliance teams collect control evidence by hand. Evidence
sits in spreadsheets, screenshots, and chat threads. It goes stale, exceptions
are informal, and auditors have to ask for the same proof again.

### User and moment

A security lead or product developer runs a quarterly control review before a
customer audit or certification assessment. They need to know which controls
have fresh evidence, which checks failed, which exceptions are still active,
and what a human reviewer still has to accept.

### Success

A reviewer can load a control pack, run checks against a sample target, inspect
hashed evidence, accept or reject evidence, record a time-boxed exception, and
export an audit report. Tests prove the report reflects the ledger and that a
failed check cannot appear as a pass.

### Non-goals

- No penetration testing or testing of systems without written permission.
- No live customer systems in the demo.
- No certification claim for a real organisation.
- No autonomous remediation.
- No AI decision without a human review step.
- No multi-tenant production login in the first slice.

### Constraints

- TypeScript, Next.js, and a local-first data store.
- Safe by default: bundled sample target, no outbound network calls in tests.
- Public portfolio repo with no secrets or employer-specific data.
- Reusable for other security and compliance roles.
- About 10 days of available build time before 4 January 2027.

## Round 2: sketch

### Modules

- **control-pack**: loads control definitions and framework references.
- **check-runner**: runs check adapters and returns observations.
- **evidence-ledger**: stores immutable evidence records with hashes.
- **exception-register**: stores time-boxed exceptions with owner and expiry.
- **report-builder**: turns the ledger and exceptions into JSON and Markdown.
- **workbench-ui**: shows coverage, controls, evidence, reviews, and reports.

### Seams

- **Check adapter**: receives a target snapshot and returns an observation. A
  new adapter can be added without editing the runner or report.
- **Evidence store**: an in-memory store for tests and a local JSON or SQLite
  store for the app. Report logic depends on the store interface.
- **AI assist**: optional interface that drafts a plain-English summary. It
  cannot change evidence status or approve an exception.

### State

The control pack and target snapshot are inputs. Check runs, evidence records,
reviews, and exceptions are stored. Coverage and control status are derived.
Evidence records are append-only. An exception can be open, expired, or closed.

### Data shape

- `Control`: id, framework, title, outcome, evidence expectation.
- `Check`: id, control ids, title, mode (`automated` or `manual`), adapter id.
- `CheckRun`: id, check id, target id, status, summary, observed at.
- `EvidenceRecord`: id, check run id, control ids, status, summary, detail,
  source, content hash, review state, reviewer, reviewed at.
- `Exception`: id, control id, reason, owner, expires at, status, approval.
- `AuditReport`: generated at, control rows, coverage, open exceptions.

### Interfaces

- `loadControlPack(packId): ControlPack`
- `runChecks(pack, target, adapters): CheckRun[]`
- `recordEvidence(runs, ledger): EvidenceRecord[]`
- `reviewEvidence(evidenceId, decision, reviewer): EvidenceRecord`
- `createException(input): Exception`
- `buildAuditReport(pack, ledger, exceptions): AuditReport`

### First slice

Load a sample Essential Eight control pack. Run three automated checks and two
manual checks against a bundled sample target. Show the dashboard. Accept one
evidence record, reject one, add one exception, and export a Markdown report.

## Round 3: stress

### Failure

If an adapter throws, the runner records an error observation. The control
stays unproven. It cannot become a pass.

### Volume

At 10x controls and targets, runs need batching and stable ids. At 100x, the
ledger needs a database and pagination. The first slice uses one control pack
and one target so the report stays simple.

### Reversibility

The evidence record shape and hash rule are expensive to change once reports
reference them. Treat them as versioned. The UI and storage adapter can change
without rewriting the ledger.

### Trust

Target snapshots and file contents are untrusted input. Escape them in the UI.
Keep secrets out of evidence detail. Hash the evidence payload so a reviewer can
detect edits.

### Cost

The main recurring cost is check execution against external APIs. The first
slice uses local fixtures and avoids provider calls. Future adapters need rate
limits, retries, and clear permission scopes.

## Build order

1. Add the glossary and design brief. Check: files exist and internal links resolve.
2. Add the control pack and types. Check: tests reject duplicate control ids.
3. Add the check runner and adapters. Check: a thrown adapter becomes an error, not a pass.
4. Add the evidence ledger and hashing. Check: editing evidence changes its hash.
5. Add reviews and exceptions. Check: an expired exception does not count as accepted.
6. Add the report builder. Check: a failed check appears as a gap in the report.
7. Add the workbench UI. Check: Playwright runs the first slice and axe finds no critical issues.
8. Add README, screenshots, and demo evidence. Check: a new reader can run the app in five minutes.
