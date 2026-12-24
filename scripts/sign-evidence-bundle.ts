#!/usr/bin/env node
import { signBundleFile } from '@/lib/workbench/bundle-signing-cli';

const args = process.argv.slice(2);
let bundlePath: string | undefined;
let keyPath: string | undefined;
let keyId: string | undefined;
let outPath: string | undefined;
let signedAt: string | undefined;

for (let index = 0; index < args.length; index += 1) {
  const arg = args[index] ?? '';
  if (arg === '--key-file') {
    keyPath = args[index + 1];
    index += 1;
    continue;
  }
  if (arg === '--key-id') {
    keyId = args[index + 1];
    index += 1;
    continue;
  }
  if (arg === '--out') {
    outPath = args[index + 1];
    index += 1;
    continue;
  }
  if (arg === '--signed-at') {
    signedAt = args[index + 1];
    index += 1;
    continue;
  }
  if (arg.startsWith('--key-file=')) {
    keyPath = arg.slice('--key-file='.length);
    continue;
  }
  if (arg.startsWith('--key-id=')) {
    keyId = arg.slice('--key-id='.length);
    continue;
  }
  if (arg.startsWith('--out=')) {
    outPath = arg.slice('--out='.length);
    continue;
  }
  if (arg.startsWith('--signed-at=')) {
    signedAt = arg.slice('--signed-at='.length);
    continue;
  }
  if (arg.startsWith('--')) continue;
  if (!bundlePath) bundlePath = arg;
}

if (!bundlePath || !keyPath || !keyId) {
  console.error(
    'Usage: pnpm run sign:bundle <bundle.json> --key-file <key.hex> --key-id <id> [--out <signed.json>] [--signed-at <iso>]'
  );
  process.exitCode = 2;
} else {
  const outcome = await signBundleFile(bundlePath, { keyPath, keyId, outPath, signedAt });
  if (outcome.exitCode === 0) {
    console.log(outcome.output);
  } else {
    console.error(outcome.output);
  }
  process.exitCode = outcome.exitCode;
}
