# Security

## Reporting

Do not open a public issue for a suspected vulnerability. Email the maintainers with details. Use the address in `CODE_OF_CONDUCT.md` or the git author.

Include affected versions and a minimal reproduction. Do not include live secrets.

## Baseline (enforced by automated checks)

- **Dependency audit**. `pnpm audit --audit-level=high` blocks automated checks
  (`.github/workflows/security.yml`). The advisory-only pass in `ci.yml`
  reports. The security workflow blocks.
- **Secrets scan**. `scripts/security-checks.sh` fails automated checks when any `.env`
  file (other than `.env.example`) is committed, or when tracked files match
  secret patterns (GitHub tokens, Amazon Web Services keys, Stripe live keys, private keys).
- **Boundary validation**. Every public route parses input with zod
  (`src/server/`). Bad input answers 400 before it reaches business logic.
- **Pinned dependencies**. Exact versions, no floating ranges. Dependabot
  proposes upgrades and limits open pull requests to 5.
- **Centralized errors**. `src/lib/errors.ts` maps failures to JSON
  responses. Nothing crashes on bad input.

## Fail-open principle

Automation never approves, merges, or closes on its own. Anything that
interprets a pull request or an issue is advisory and requires explicit human
opt-in. Borrowed from the pr-vetting action.

## Local checks

```bash
pnpm run audit
bash scripts/security-checks.sh
```

Run both before pushing anything that touches credentials or automated checks.
