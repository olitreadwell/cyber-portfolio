import type {
  CheckAdapter,
  CheckDefinition,
  CheckRun,
  TargetSnapshot,
} from '@/lib/workbench/types';

/** Input for one batch of security checks. */
export interface RunSecurityChecksInput {
  /** Checks to execute. */
  checks: CheckDefinition[];
  /** Target snapshot being assessed. */
  target: TargetSnapshot;
  /** Adapters available to the runner. */
  adapters: CheckAdapter[];
  /** Stable batch identifier. */
  runId: string;
  /** ISO timestamp for every run in the batch. */
  observedAt: string;
}

/**
 * Run every check against a target and turn adapter failures into error
 * observations. A failed adapter cannot become a pass.
 *
 * @param input - Checks, target, adapters, and run metadata
 * @returns Check runs in the same order as the input checks
 */
export function runSecurityChecks(input: RunSecurityChecksInput): CheckRun[] {
  const adapters = new Map(input.adapters.map((adapter) => [adapter.adapterId, adapter]));

  return input.checks.map((check) => {
    const base = {
      id: `${input.runId}:${check.id}`,
      checkId: check.id,
      controlIds: [...check.controlIds],
      targetId: input.target.id,
      observedAt: input.observedAt,
    };
    const adapter = adapters.get(check.adapterId);

    if (!adapter) {
      return {
        ...base,
        status: 'error',
        summary: 'Check adapter is missing',
        detail: `No adapter registered for ${check.adapterId}.`,
        source: 'check-runner',
        durationMs: 0,
      };
    }

    const startedAt = globalThis.performance?.now() ?? Date.now();
    try {
      const observation = adapter.run({ check, target: input.target });
      const endedAt = globalThis.performance?.now() ?? Date.now();
      return {
        ...base,
        ...observation,
        durationMs: Math.max(0, Math.round(endedAt - startedAt)),
      };
    } catch (error) {
      const endedAt = globalThis.performance?.now() ?? Date.now();
      const message = error instanceof Error ? error.message : String(error);
      return {
        ...base,
        status: 'error',
        summary: 'Check could not run',
        detail: `Adapter ${adapter.adapterId} failed: ${message}`,
        source: `adapter:${adapter.adapterId}`,
        durationMs: Math.max(0, Math.round(endedAt - startedAt)),
      };
    }
  });
}
