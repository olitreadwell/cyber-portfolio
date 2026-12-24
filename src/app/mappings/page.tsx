import type { Metadata } from 'next';
import { ControlMappingValidator } from '@/components/mappings/control-mapping-validator';
import { loadControlPack } from '@/lib/workbench/control-pack';
import { DEMO_MAPPING_PACK } from '@/lib/workbench/mapping-catalog';

export const metadata: Metadata = {
  title: 'Control Mapping Validator',
  description:
    'Validate cross-framework control mappings, resolve target references, and show coverage gaps before an audit.',
};

/**
 * Public demo route for the Control Mapping Validator.
 *
 * @returns The mapping validator page
 */
export default function MappingsPage() {
  const sourcePack = loadControlPack('essential-eight-demo');
  return <ControlMappingValidator sourcePack={sourcePack} mappingPack={DEMO_MAPPING_PACK} />;
}
