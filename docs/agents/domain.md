# Domain docs

How engineering skills should read this repo's domain docs.

## Layout

This is a single-context repo.
One `CONTEXT.md` at the root and one `docs/adr/` folder, if they exist.

```
/
├── CONTEXT.md        # glossary and the concepts this repo owns
├── docs/adr/         # decisions, numbered and dated
└── src/
```

## Before exploring, read these

- `CONTEXT.md` at the repo root.
- `docs/adr/` entries that touch the area being changed.
- For artificial intelligence work, `docs/ai.md` is the contract for the seam, and
  `src/lib/ai/` is where its vocabulary is defined.

If these files do not exist, proceed silently.
Do not flag their absence.
Do not propose creating them up front.
Write them when a term or a decision is settled.

## Use the glossary's vocabulary

When output names a domain concept, use the term as `CONTEXT.md` defines it.
The artificial intelligence seam has its own terms.
They are not interchangeable.

A *prompt* is a versioned definition.
A *completion* is the result of one call.
An *eval* is a case that grades a completion.
A *judge* is a model that grades one.

## Flag ADR conflicts

If a change contradicts an existing architecture decision record, say so.
Do not override it quietly.
Write: "Contradicts architecture decision record-0004 (no vendor software development kit), but worth reopening because".
