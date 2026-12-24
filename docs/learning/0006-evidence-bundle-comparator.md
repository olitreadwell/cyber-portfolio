# Learning note: evidence bundle comparator

- Concept: compare two verified snapshots by stable identifiers and report assurance drift.
- Why this choice: reviewers see lost evidence, reversed reviews, new exceptions, and coverage movement without reading a raw JSON diff.
- Alternative rejected: text diff, because timestamps and digests change on every export.
- What changes at 10x: group changes by control and paginate long change lists instead of rendering every row.
- Read next: drift detection in configuration management and audit sampling for evidence over time.
