# ADR 0005: Validate crosswalks against a versioned catalog

- Status: accepted
- Date: 2026-12-24

## Context

A control crosswalk is only useful when every reference resolves and every gap is
visible. Free-text mapping rows hide typos, stale target control ids, duplicates, and
partial coverage that looks complete in a spreadsheet.

## Decision

Store target frameworks and target controls in a versioned catalog. A mapping pack
declares its source framework, target frameworks, and mapping rows. The validator
resolves every source control and target control through the catalog, rejects
duplicates, computes coverage for each declared target framework, and reports issues
with JSON paths.

High issues make the result invalid. These are unknown references, undeclared target
frameworks, duplicate mappings, missing framework coverage, and missing control
coverage. A partial-only mapping is a warning, because the link is real but incomplete.

## Consequences

- Broken or stale target ids fail before anyone relies on the crosswalk.
- Coverage is derived from valid mappings, not from row counts.
- A reviewer can separate broken references from incomplete mappings.
- Adding a framework version requires catalog entries and mapping review.

## Alternatives rejected

- Store mappings as free text: typos and stale ids pass without warning.
- Count mapping rows only: duplicates inflate coverage and gaps hide.
- Treat partial mappings as full: overstates assurance.
- Generate mappings with an AI model and trust the output: useful as a draft, unsafe
  without control-owner review.
