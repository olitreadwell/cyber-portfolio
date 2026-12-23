# 00: Index and how to use this guide

This folder holds the contribution rules for this repo.
Every person, human or agent, follows it.
It is generic on purpose.
It names no language, framework, or artificial intelligence tool.

## Reading order

For a first change, read all of these before writing code:

- `01-principles.md`: the non-negotiable rules (start here)
- `02-workflow.md`: how a contribution should flow
- `03-code-quality.md`: what the code must look like
- `04-testing.md`: how changes get tested
- `05-git-workflow.md`: branches, commits, pull requests
- `06-security.md`: what must never be shipped
- `07-documentation.md`: when docs change
- `08-verification.md`: how to prove the change works
- `09-tooling.md`: environment, dependencies, continuous integration

For an urgent fix or a one-line change, `01-principles.md` plus the needed section is enough.
Read the index first so nothing is a surprise.

## Who reads this

- **Humans** enter through `CONTRIBUTING.md` at the repository root.
- **Artificial intelligence coding agents** enter through `AGENTS.md` at the repository root.

Both files point here.
`docs/contributing/` is the single source of truth. Tool-specific files only point at it.

## How each agent discovers the guide

Each coding agent reads a different file.
Wire them so they all land in `docs/contributing/00-index.md`:

| Tool | File(s) agents read | Suggested content |
| --- | --- | --- |
| Claude Code | `CLAUDE.md` at root | One line pointing at `AGENTS.md` |
| Codex / OpenAI agents | `AGENTS.md` at root | The included `AGENTS.md` |
| Cursor | `.cursor/rules/*.mdc` or `AGENTS.md` | A rule pointing at `AGENTS.md` |
| Gemini CLI | `GEMINI.md` at root | One line pointing at `AGENTS.md` |
| Windsurf | `.windsurf/rules/*.md` or `AGENTS.md` | A rule pointing at `AGENTS.md` |
| Any generic agent | `AGENTS.md` at root | The included `AGENTS.md` |

If a repo already has one of these files, add the pointer.
Do not overwrite project content.

## What this guide never does

- Never names a language, framework, or tool as required.
- Never assumes a package manager, continuous integration provider, or hosting platform.
- Never contradicts a repository's own `AGENTS.md`/`CLAUDE.md`. Those win.

## Language notes

Language pages live in `languages/`.
Copy a page only when it matches this repo's stack.
See the list below for what applies here.

<!-- LANGUAGE-NOTES-START -->
- typescript: `languages/typescript.md`
- docker: `languages/docker.md`
<!-- LANGUAGE-NOTES-END -->

To rebuild this section, run `scripts/copy.sh --detect` from the template.
