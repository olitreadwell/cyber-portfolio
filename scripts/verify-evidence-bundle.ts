#!/usr/bin/env node
import { verifyBundleFile } from '@/lib/workbench/bundle-cli';

const args = process.argv.slice(2);
const json = args.includes('--json');
const filePath = args.find((arg) => !arg.startsWith('--'));

if (!filePath) {
  console.error('Usage: pnpm run verify:bundle <bundle.json> [--json]');
  process.exitCode = 2;
} else {
  const outcome = await verifyBundleFile(filePath, { json });
  if (outcome.exitCode === 2) {
    console.error(outcome.output);
  } else {
    console.log(outcome.output);
  }
  process.exitCode = outcome.exitCode;
}
