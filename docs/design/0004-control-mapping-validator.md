# Design brief: Control Mapping Validator

- Status: accepted for fourth build
- Date: 2026-12-24
- Owner: Oli Treadwell

## Round 1: frame

### Problem

Security teams reuse one control set across several frameworks. A spreadsheet crosswalk
looks complete until someone follows a target control id that no longer exists, a
duplicate row hides a gap, or a partial mapping is counted as full coverage.

### User and moment

A security lead or GRC analyst receives a crosswalk from a supplier or builds one for an
audit. They need to know which source controls map to each target framework, which
references are broken, and which gaps are real before they rely on the crosswalk.

### Success

The demo Essential Eight crosswalk validates against ISO/IEC 27001:2022, NIST CSF 2.0,
and SOC 2. Every source control has a mapping to every target framework. A partial
mapping is visible as a warning. Replacing one target control id with an unknown value
produces an unknown-reference issue and a missing-coverage issue for that framework.

### Non-goals

- No certification claim and no legal advice.
- No automatic mapping generation without human review.
- No live import from framework publisher APIs.
- No claim that a mapping is the only correct interpretation.
- No editing workflow in the first slice. The demo validates a bundled crosswalk.

### Constraints

- Pure TypeScript domain logic beside a small interactive page.
- Demo mappings are illustrative and carry a review disclaimer.
- Broken references, duplicates, and missing coverage make the crosswalk invalid.
- Partial mappings are warnings, not broken references.
- The source controls come from the existing Essential Eight control pack.

## Round 2: sketch

### Modules

- **mapping-catalog**: versioned target frameworks and target controls.
- **mapping-pack**: one source framework, declared target frameworks, and mappings.
- **mapping-validator**: resolves source and target references, checks duplicates,
  computes per-framework coverage, and returns issues with JSON paths.
- **mapping-ui**: shows status, coverage by framework, issues, and the valid mapping
  rows grouped by target framework.

### Seams

- **Source pack**: the validator takes a control pack, so a new source framework does
  not require changing the validator.
- **Target catalog**: target controls resolve through an explicit catalog, so stale
  references fail instead of passing as free text.
- **Issue codes**: high issues affect status, while partial mappings remain warnings.

### State

The source pack and mapping pack are inputs. Coverage, rows, and issues are derived.
The page can swap between the clean demo crosswalk and one simulated broken mapping.

### Data shape

- `MappingFramework`: id, name, version, reference.
- `MappingControl`: id, framework, title, summary.
- `ControlMapping`: id, source control id, target framework, target control id,
  coverage (`full` or `partial`), rationale.
- `MappingPack`: id, name, version, source framework, target frameworks, mappings.
- `MappingValidationResult`: status, framework coverage rows, valid mapping rows,
  summary counts, and issues.

### Interfaces

- `validateControlMapping({ sourcePack, mappingPack }): MappingValidationResult`
- `DEMO_MAPPING_PACK`
- `/mappings` route

### First slice

Build a 24-row Essential Eight crosswalk covering eight source controls across three
target frameworks. Validate it against the catalog. Show coverage, one partial warning,
and a table grouped by target framework. Simulate a broken target id and show the
unknown-reference and missing-coverage issues.

## Round 3: stress

### Failure

An unknown source control, unknown target framework, undeclared target framework,
unknown target control, or duplicate mapping produces a high issue and makes the
result invalid. A framework with no mappings produces one framework-level gap instead
of one issue per source control.

### Volume

At 10x controls and frameworks, lookup stays linear in mappings and controls. At 100x,
the catalog needs an index by framework and the UI needs pagination or filtering.

### Reversibility

Target framework ids and control ids are versioned identifiers. Renaming a framework
id breaks old mapping packs, so a new version needs a new id or a migration.

### Trust

Mapping packs are input data. The validator never treats a mapping as true because it
exists. A human owner still reviews the rationale and confirms the target control
matches the source outcome.

### Cost

The recurring cost is reviewing mappings when a framework publishes a new version.
Validation runs locally with no network or provider cost.

## Build order

1. Add the design brief, ADR, glossary entries, and learning note. Check: links resolve.
2. Add the framework and control catalog with unit tests. Check: every demo target id resolves.
3. Add the validator and tests for unknown references, duplicates, missing coverage, and partial warnings. Check: clean demo is valid and broken demo is invalid.
4. Add the mapping page with coverage rows, issues, and grouped mapping tables. Check: component tests show clean and broken states.
5. Add navigation, sitemap, e2e, accessibility route, README, and walkthrough updates. Check: route is reachable and scans.
6. Run the full gate and capture a screenshot. Check: `pnpm run check` passes.
