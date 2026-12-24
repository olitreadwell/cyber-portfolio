#!/usr/bin/env node
import { compareBundleFiles } from '@/lib/workbench/bundle-compare-cli';

const args = process.argv.slice(2);
const json = args.includes('--json');
const markdown = args.includes('--markdown');
const filePaths = args.filter((arg) => !arg.startsWith('--'));
const baselinePath = filePaths[0];
const currentPath = filePaths[1];

if (!baselinePath || !currentPath) {
  console.error(
    'Usage: pnpm run compare:bundles <baseline.json> <current.json> [--json | --markdown]'
  );
  process.exitCode = 2;
} else {
  const outcome = await compareBundleFiles(baselinePath, currentPath, { json, markdown });
  if (outcome.exitCode === 0) {
    console.log(outcome.output);
  } else {
    console.error(outcome.output);
  }
  process.exitCode = outcome.exitCode;
}
