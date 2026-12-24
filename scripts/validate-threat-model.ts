#!/usr/bin/env node
import { validateThreatModelFile } from '@/lib/workbench/threat-model-cli';

const args = process.argv.slice(2);
const json = args.includes('--json');
const filePath = args.find((arg) => !arg.startsWith('--'));

if (!filePath) {
  console.error('Usage: pnpm run validate:threat-model <threat-model.json> [--json]');
  process.exitCode = 2;
} else {
  const outcome = await validateThreatModelFile(filePath, { json });
  if (outcome.exitCode === 0) {
    console.log(outcome.output);
  } else {
    console.error(outcome.output);
  }
  process.exitCode = outcome.exitCode;
}
