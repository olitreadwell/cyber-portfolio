/** Input for a browser text-file download. */
export interface DownloadTextFileInput {
  /** File contents. */
  content: string;
  /** Suggested filename. */
  filename: string;
  /** MIME type for the blob. */
  mimeType: string;
}

/**
 * Trigger a browser download for a text file.
 *
 * @param input - File contents, filename, and MIME type
 * @returns True when the download started, false when the environment cannot download
 */
export function downloadTextFile(input: DownloadTextFileInput): boolean {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return false;
  }
  const blob = new Blob([input.content], { type: input.mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = input.filename;
  link.click();
  URL.revokeObjectURL(url);
  return true;
}
