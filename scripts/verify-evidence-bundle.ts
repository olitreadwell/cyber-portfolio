#!/usr/bin/env node
import { loadTrustStoreFile, verifyBundleFile } from '@/lib/workbench/bundle-cli';
import { DEMO_TRUST_STORE } from '@/lib/workbench/demo-signed-bundle';
import type { TrustedSigningKey } from '@/lib/workbench/types';

const args = process.argv.slice(2);
const json = args.includes('--json');
const requireSignature = args.includes('--require-signature');
const useDemoTrust = args.includes('--demo-trust');
let trustStorePath: string | undefined;
let filePath: string | undefined;

for (let index = 0; index < args.length; index += 1) {
  const arg = args[index] ?? '';
  if (arg === '--trust-store') {
    trustStorePath = args[index + 1];
    index += 1;
    continue;
  }
  if (arg.startsWith('--trust-store=')) {
    trustStorePath = arg.slice('--trust-store='.length);
    continue;
  }
  if (arg.startsWith('--')) continue;
  if (!filePath) filePath = arg;
}

if (!filePath) {
  console.error(
    'Usage: pnpm run verify:bundle <bundle.json> [--trust-store <trust.json> | --demo-trust] [--require-signature] [--json]'
  );
  process.exitCode = 2;
} else {
  try {
    let trustStore: TrustedSigningKey[] | undefined;
    if (trustStorePath) {
      trustStore = await loadTrustStoreFile(trustStorePath);
    } else if (useDemoTrust) {
      trustStore = DEMO_TRUST_STORE;
    }
    const outcome = await verifyBundleFile(filePath, {
      json,
      trustStore,
      requireSignature,
    });
    if (outcome.exitCode === 2) {
      console.error(outcome.output);
    } else {
      console.log(outcome.output);
    }
    process.exitCode = outcome.exitCode;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 2;
  }
}
