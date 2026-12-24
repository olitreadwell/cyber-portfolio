import type { Metadata } from 'next';
import { ThreatModelValidator } from '@/components/threat-model/threat-model-validator';
import { buildBrokenThreatModel, buildDemoThreatModel } from '@/lib/workbench/demo-threat-model';

export const metadata: Metadata = {
  title: 'Threat Model Validator',
  description:
    'Validate portfolio assets, trust boundaries, STRIDE threats, mitigations, verification evidence, and time-boxed risk acceptance.',
};

/**
 * Public demo route for the Threat Model Validator.
 *
 * @returns The threat model validator page
 */
export default function ThreatModelPage() {
  return (
    <ThreatModelValidator
      initialModel={buildDemoThreatModel()}
      brokenModel={buildBrokenThreatModel()}
    />
  );
}
