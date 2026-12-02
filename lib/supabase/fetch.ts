// Fast-failing Supabase fetch wrapper with strict wall-clock race timeout
// and 60s circuit breaker so unreachable Supabase never causes 7s+ streams or 504s.
let offlineUntil = 0;

export function createFastSupabaseFetch(timeoutMs = 900): typeof fetch {
  return async (input, init) => {
    if (Date.now() < offlineUntil) {
      throw new TypeError("fetch failed (supabase circuit open)");
    }

    const controller = new AbortController();
    const onExternalAbort = () => controller.abort();
    if (init?.signal) {
      if (init.signal.aborted) {
        controller.abort();
      } else {
        init.signal.addEventListener("abort", onExternalAbort, { once: true });
      }
    }

    let timer: ReturnType<typeof setTimeout> | undefined;

    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        offlineUntil = Date.now() + 60_000;
        const timeoutErr = new Error("Supabase fetch timeout");
        timeoutErr.name = "AbortError";
        reject(timeoutErr);
      }, timeoutMs);
    });

    try {
      const response = await Promise.race([
        fetch(input, {
          ...init,
          signal: controller.signal,
        }),
        timeoutPromise,
      ]);
      return response;
    } catch (err) {
      offlineUntil = Date.now() + 60_000;
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
      if (init?.signal) {
        init.signal.removeEventListener("abort", onExternalAbort);
      }
    }
  };
}
