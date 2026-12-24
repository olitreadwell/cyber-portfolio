# Design brief: Local Bundle Signing CLI

- Status: accepted for fifth build
- Date: 2026-12-24
- Owner: Oli Treadwell

## Round 1: frame

### Problem

The verifier can check a signed bundle, but a developer who exports an unsigned bundle has no local way to sign it with their own Ed25519 key. The signed path stops at the demo fixture.

### User and moment

A developer or security lead exports a bundle, keeps an Ed25519 private key in an owner-only local file, signs the bundle from the terminal, and sends the signed bundle to a reviewer with the matching public key in a trust store.

### Success

`pnpm run sign:bundle` signs a clean bundle, writes signed JSON, and the verifier reports `Valid` and `Signed` when given the matching public key. A tampered bundle is refused before signing. A key file readable by group or others is refused before its contents are used.

### Non-goals

- No key generation, key storage, or hardware security module support.
- No trust store editing. Trust distribution stays separate from signing.
- No certificate authority or transparency log.
- No signing of invalid bundles.
- No private key material in output, logs, or errors.

### Constraints

- Private key file contains one 32-byte Ed25519 key as lowercase hex.
- Key file permissions must be owner-only (`0600` or `0400`).
- Verify bundle integrity before signing. Strip any old signature first so a re-sign is deliberate.
- Self-check the new signature before writing output.
- Exit `0` on success, `1` when signing is refused, `2` when a required file cannot be read or arguments are missing.

## Round 2: sketch

### Modules

- **bundle-signing-cli**: loads the bundle and key, checks permissions, verifies integrity, signs, self-checks, and writes output.
- **bundle-signature**: existing canonical payload, Ed25519 signing, and signature verification.
- **sign-evidence-bundle script**: parses terminal arguments and sets exit codes.

### Seams

- **Bundle source**: file path input keeps the CLI separate from the workbench UI.
- **Key source**: key file loader checks permissions and format before the signer runs.
- **Output**: write to a file or stdout, so callers can pipe or keep artifacts.

### State

The bundle and private key are inputs. The signed bundle is the only output. No key material is stored or derived into output.

### Data shape

- `SignBundleFileOptions`: key file path, key id, optional output path, optional signing time.
- `SignBundleFileOutcome`: exit code, output text, optional signed bundle.

### Interfaces

- `signBundleFile(bundlePath, options): SignBundleFileOutcome`
- `pnpm run sign:bundle <bundle.json> --key-file <key.hex> --key-id <id> [--out <signed.json>] [--signed-at <iso>]`

### First slice

Sign an unsigned workbench export with a test key stored in a `0600` temp file. Verify the output with the derived public key. Refuse a tampered bundle and a `0644` key file.

## Round 3: stress

### Failure

Missing files return exit `2`. Malformed JSON, invalid bundle integrity, bad key format, unsafe permissions, and invalid signing timestamps return exit `1` with a short message. No output file is written on refusal.

### Volume

Signing is one linear integrity check plus one Ed25519 operation. At 100x records, the existing streaming and hashing limits apply before signing.

### Reversibility

Signing replaces any existing signature. The signed payload format is versioned by the bundle schema and signature algorithm, so changing it needs a new format version.

### Trust

The key file is secret input. Permission checks run before reading content, and error messages never echo key bytes. A signature proves possession of the key, not that the key owner is trusted. Trust comes from the reviewer's trust store.

### Cost

Signing is local and has no provider cost. The recurring cost is key custody and rotation.

## Build order

1. Add the design brief, ADR, glossary entry, and learning note. Check: links resolve.
2. Add the signing CLI module with tests for clean signing, tamper refusal, key permissions, and bad key format. Check: each case returns the expected exit code and message.
3. Add the script wrapper and `sign:bundle` package command. Check: a real temp bundle signs and verifies.
4. Update README, verifier flow, and interview walkthrough. Check: commands in docs run.
5. Run the full gate. Check: `pnpm run check` passes.
