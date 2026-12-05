import {SlopError} from './contracts.js';

function isRetryable(error) {
  if (!error) return false;
  if (error.code === 'service_unavailable') return true;
  const code = String(error.code || '');
  if (code.startsWith('5') || code === '57014') return true;
  if (error.name === 'TypeError' || /network|failed to fetch|load failed|timed out/i.test(String(error.message || ''))) return true;
  return false;
}

async function runOnce(query, timeoutMs) {
  const controller = new AbortController();
  let timer;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new SlopError('service_unavailable', 'The game server is taking a moment. Please try again.'));
    }, timeoutMs);
  });
  try {
    const {data, error} = await Promise.race([query.abortSignal(controller.signal), deadline]);
    if (error) throw new SlopError(error.code, error.message);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

// Bound both the network request and any SDK session wait before it starts.
// This is for repeatable public reads only; owner writes keep their own receipts.
// Passing a query factory enables safe single-retry recovery on transient timeouts/network errors.
export async function publicRead(queryOrFactory, {timeoutMs = 10000, retries = 0} = {}) {
  const isFactory = typeof queryOrFactory === 'function';
  const maxAttempts = isFactory ? Math.max(1, retries + 1) : 1;
  let lastError;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const query = isFactory ? queryOrFactory() : queryOrFactory;
      return await runOnce(query, timeoutMs);
    } catch (error) {
      lastError = error;
      if (attempt + 1 >= maxAttempts || !isRetryable(error)) throw error;
      await new Promise(resolve => setTimeout(resolve, 250 * (attempt + 1)));
    }
  }
  throw lastError;
}
