# ADR 0006: Sign bundles from an owner-only local key file

- Status: accepted
- Date: 2026-12-24

## Context

A local signing tool needs a secret input without leaking it through shell history, process arguments, logs, or repository files. It also must not sign a bundle that already fails integrity checks.

## Decision

Add `pnpm run sign:bundle`. It reads one 32-byte Ed25519 private key as lowercase hex from a file. Before reading the key, it checks that the file has no group or world permission bits. It reads the bundle, removes any existing signature, verifies bundle integrity, signs the canonical payload, self-checks the signature against the derived public key, and writes signed JSON to a file or stdout.

Errors never include key bytes. The signing tool never writes a trust store. The reviewer still supplies trusted public keys separately.

## Consequences

- A user can sign a workbench export with their own key without changing code.
- Unsafe key file permissions fail before key content is read.
- Tampered bundles cannot be signed.
- Re-signing replaces the old signature after the integrity check.
- Key generation and storage remain outside the repo.

## Alternatives rejected

- Pass the key as a CLI argument: it lands in shell history and process lists.
- Read the key from an environment variable: it can leak through diagnostics and child processes.
- Generate keys in the signing command: convenient, but encourages weak storage habits.
- Write the public key into the bundle or trust store automatically: trust must come from the reviewer, not the signer.
