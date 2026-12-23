import { describe, expect, it, vi } from 'vitest';
import { downloadTextFile } from '@/lib/download-file';

describe('downloadTextFile', () => {
  it('returns false when the environment cannot create object URLs', () => {
    const originalCreate = URL.createObjectURL;
    Object.defineProperty(URL, 'createObjectURL', { value: undefined, configurable: true });
    try {
      expect(
        downloadTextFile({
          content: 'hello',
          filename: 'hello.txt',
          mimeType: 'text/plain',
        })
      ).toBe(false);
    } finally {
      Object.defineProperty(URL, 'createObjectURL', {
        value: originalCreate,
        configurable: true,
      });
    }
  });

  it('creates, clicks, and revokes a download link', () => {
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    const createObjectURL = vi.fn(() => 'blob:hello');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    try {
      expect(
        downloadTextFile({
          content: 'hello',
          filename: 'hello.txt',
          mimeType: 'text/plain',
        })
      ).toBe(true);
      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:hello');
      expect(click).toHaveBeenCalledTimes(1);
    } finally {
      click.mockRestore();
      Object.defineProperty(URL, 'createObjectURL', {
        value: originalCreate,
        configurable: true,
      });
      Object.defineProperty(URL, 'revokeObjectURL', {
        value: originalRevoke,
        configurable: true,
      });
    }
  });
});
