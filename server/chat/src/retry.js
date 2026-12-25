// Retry with a cap and exponential backoff, for rate limits, server errors and overload.
// The SDK's own retries are turned off (maxRetries: 0), so this cap is the only one.
import Anthropic from '@anthropic-ai/sdk';

export const MAX_RETRIES = 2;

export function isRetryable(error) {
  if (error instanceof Anthropic.APIConnectionError) return true;
  const status = error?.status;
  if (status === 429 || status === 529 || (typeof status === 'number' && status >= 500)) return true;
  const type = error?.error?.error?.type ?? error?.error?.type;
  return type === 'overloaded_error' || type === 'rate_limit_error' || type === 'api_error';
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Runs `fn`, retrying up to MAX_RETRIES times when the error is retryable and `canRetry()` still holds
 * (a round that already streamed text to the user is not repeated, so nothing is shown twice).
 * @template T
 * @param {() => Promise<T>} fn
 * @param {{canRetry?: () => boolean, baseMs?: number}} [opts]
 */
export async function withRetry(fn, { canRetry = () => true, baseMs = 600 } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= MAX_RETRIES || !isRetryable(error) || !canRetry()) throw error;
      const delay = baseMs * 2 ** attempt + Math.floor(Math.random() * baseMs);
      console.warn(`Anthropic call failed (${error?.status ?? 'network'}), retry ${attempt + 1} in ${delay} ms`);
      await sleep(delay);
    }
  }
}
