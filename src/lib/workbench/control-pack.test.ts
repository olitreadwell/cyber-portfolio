import { describe, expect, it } from 'vitest';
import { loadControlPack, validateControlPack } from '@/lib/workbench/control-pack';

describe('control pack', () => {
  it('loads the Essential Eight sample pack with unique control ids', () => {
    const pack = loadControlPack('essential-eight-demo');
    const ids = pack.controls.map((control) => control.id);

    expect(pack.name).toBe('Essential Eight demo pack');
    expect(pack.controls).toHaveLength(8);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('rejects a pack with duplicate control ids', () => {
    const pack = loadControlPack('essential-eight-demo');
    const duplicated = {
      ...pack,
      controls: [...pack.controls, pack.controls[0]!],
    };

    expect(() => validateControlPack(duplicated)).toThrow('duplicate control id');
  });
});
