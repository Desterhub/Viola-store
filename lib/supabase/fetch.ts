// Fast-failing Supabase fetch wrapper to prevent Edge/Serverless 504 timeouts
// when a configured Supabase host is unreachable or timing out.
let offlineUntil = 0;

export function createFastSupabaseFetch(timeoutMs = 1500): typeof fetch {
  return async (input, init) => {
    if (Date.now() < offlineUntil) {
      throw new TypeError("fetch failed (supabase circuit open)");
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const onExternalAbort = () => controller.abort();
    if (init?.signal) {
      if (init.signal.aborted) {
        clearTimeout(timer);
        controller.abort();
      } else {
        init.signal.addEventListener("abort", onExternalAbort, { once: true });
      }
    }

    try {
      const response = await fetch(input, {
        ...init,
        signal: controller.signal,
      });
      return response;
    } catch (err) {
      offlineUntil = Date.now() + 30_000;
      throw err;
    } finally {
      clearTimeout(timer);
      if (init?.signal) {
        init.signal.removeEventListener("abort", onExternalAbort);
      }
    }
  };
}
