import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { hashCanonicalJson } from '@/lib/workbench/canonical-hash';

describe('canonical JSON hashing', () => {
  it('ignores object key order', () => {
    expect(hashCanonicalJson({ b: 2, a: 1 })).toBe(hashCanonicalJson({ a: 1, b: 2 }));
  });

  it('matches a SHA-256 digest of canonical JSON', () => {
    const expected = createHash('sha256').update('{"a":1,"b":2}').digest('hex');
    expect(hashCanonicalJson({ b: 2, a: 1 })).toBe(expected);
  });

  it('keeps array order significant', () => {
    expect(hashCanonicalJson([1, 2])).not.toBe(hashCanonicalJson([2, 1]));
  });

  it('hashes nested values deterministically', () => {
    const left = { outer: { z: true, a: ['one', { y: 2, x: 1 }] } };
    const right = { outer: { a: ['one', { x: 1, y: 2 }], z: true } };
    expect(hashCanonicalJson(left)).toBe(hashCanonicalJson(right));
  });
});
