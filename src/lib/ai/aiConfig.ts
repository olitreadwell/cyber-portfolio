/**
 * Model settings read from the environment.
 *
 * The seam is off by default.
 * With no `AI_API_KEY` set, `isAiConfigured()` returns false.
 * Every model call then exits early.
 * That keeps `pnpm run check` green when no provider key exists.
 */

/** Anything that speaks the OpenAI chat format. */
export interface AiConfig {
  /** Base URL of the compatible model service, without a trailing slash. */
  baseUrl: string;
  /** Secret used as a bearer token. Never logged, never returned to a client. */
  apiKey: string;
  /** Model name passed straight through to the provider. */
  model: string;
  /** Time limit for one request, in milliseconds. */
  timeoutMs: number;
  /** Hard ceiling on generated tokens for one call. */
  maxOutputTokens: number;
  /** Refuse a call whose guessed cost is more than this many US dollars. */
  maxCostUsdPerRequest: number;
  /** Sampling temperature for generation. */
  temperature: number;
}

/** Raised when model settings are missing or broken. */
export class AiConfigError extends Error {
  /**
   * @param message - What is wrong with the settings
   */
  constructor(message: string) {
    super(message);
    this.name = 'AiConfigError';
  }
}

const DEFAULT_BASE_URL = 'https://ollama.com/v1';
const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_MAX_OUTPUT_TOKENS = 1_024;
const DEFAULT_MAX_COST_USD_PER_REQUEST = 0.25;
const DEFAULT_TEMPERATURE = 0.2;

/**
 * Read a number from the environment and use a default when it is unset or bad.
 *
 * @param raw - Raw environment value, possibly undefined
 * @param fallback - Value to use when `raw` is unset or not a usable number
 * @param minimum - Smallest value accepted, defaults to a value above zero
 * @returns The number read, or the default
 */
function readEnvironmentNumber(
  raw: string | undefined,
  fallback: number,
  minimum = Number.MIN_VALUE
): number {
  if (raw === undefined || raw.trim() === '') return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < minimum) return fallback;
  return parsed;
}

/**
 * Whether a model provider is configured for this process.
 *
 * @param env - Environment to read, defaults to `process.env`
 * @returns True when a provider key is present
 */
export function isAiConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.AI_API_KEY?.trim());
}

/**
 * Build the model settings from the environment.
 *
 * @param env - Environment to read, defaults to `process.env`
 * @returns A locked settings object
 * @throws AiConfigError when `AI_API_KEY` is missing
 */
export function readAiConfig(env: NodeJS.ProcessEnv = process.env): AiConfig {
  const apiKey = env.AI_API_KEY?.trim();
  if (!apiKey) {
    throw new AiConfigError('AI_API_KEY is not set. Model features stay disabled.');
  }

  return Object.freeze({
    baseUrl: (env.AI_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, ''),
    apiKey,
    model: env.AI_MODEL?.trim() || 'gpt-oss:120b',
    timeoutMs: readEnvironmentNumber(env.AI_TIMEOUT_MS, DEFAULT_TIMEOUT_MS),
    maxOutputTokens: readEnvironmentNumber(env.AI_MAX_OUTPUT_TOKENS, DEFAULT_MAX_OUTPUT_TOKENS),
    maxCostUsdPerRequest: readEnvironmentNumber(
      env.AI_MAX_COST_USD_PER_REQUEST,
      DEFAULT_MAX_COST_USD_PER_REQUEST
    ),
    temperature: readEnvironmentNumber(env.AI_TEMPERATURE, DEFAULT_TEMPERATURE, 0),
  });
}
