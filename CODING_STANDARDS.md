# Coding standards

Project rules for this repo.

The global baseline is `~/.agents/standards/CODING_STANDARDS.md` and applies unless this file adds a stricter rule. `CONSTRAINTS.md` holds the enforced numbers. `AGENTS.md` holds layout and scope.

## Stack

- Next.js 16, React 19, TypeScript, Tailwind CSS 4
- pnpm, Node from `.nvmrc`
- Vitest and Testing Library, Playwright, axe

## Commands

- Full gate: `pnpm run check`
- Tests: `pnpm run test`
- Coverage: `pnpm run test:coverage`
- Lint: `pnpm run lint`
- Typecheck: `pnpm run typecheck`
- Build: `pnpm run build`
- Evals: `pnpm run evals` after a prompt change

`pnpm run check` is the gate before a task ends. `package.json` lists its
steps. The automated checks run the same gates in `.github/workflows/ci.yml`.

## Test-first in this repo

- Start with a failing test beside the module it covers. Name the seam in one
  line before writing it.
- Watch it fail for the right reason, then write the least code that passes.
- Bug fixes start with a test that reproduces the bug.
- Every changed behaviour ships with a test. Docs, config, dependency bumps,
  and one-off data fixes can say `no test: <reason>`.
- Never skip, delete, or weaken a test, assertion, type check, or lint rule to
  reach green. Fix the change or open an exception in `CONSTRAINTS.md` with an
  owner and a date.

## Conventions

- Exports use 2 to 3 domain words (`getUserProfileById`, not `get`).
- One spelling per concept across the repo.
- No `any`. Fix types at the boundary instead of casting.
- `src/lib` holds pure domain logic, `src/server` holds contracts, `src/app`
  holds routes only.
- Workbench domain modules live in `src/lib/workbench/` and ship with a test
  beside the source file.
- Test files sit next to their source and are named after it.
- Comments explain why, directly above the code they explain.
- Every exported symbol has a JSDoc comment good enough for editor hover.
- Internal markdown links must resolve. `pnpm run check:links` enforces it.

## Pull request browser evidence

Trigger: a pull request diff changes anything a user clicks, types into, or waits for.

- Drive the changed flow in a real browser with Playwright, on the final code.
- Record one continuous run of the full flow, start to finish.
- Convert it to a GIF under 10 megabytes so GitHub renders it inline.
- Add it to an `## Evidence` section in the pull request description.
- If a step cannot be verified, write `Unverified: <reason>` there.
- No interactive surface means no recording. Write
  `no browser evidence: <reason>` in the Evidence section.

## Branch names

`<type>/<domain>/<kebab-description>/<issue-id>`.

Omit the trailing id when no issue exists. Feature branches merge into `development`. `development` merges into `main` as one integration pull request.

## Done when

`pnpm run check` passes and every changed behaviour has a test, or a one-line
reason it has none.
