// Shared global circuit breaker + wall-clock race timeout across Next.js server & client bundles.
// Prevents dead/NXDOMAIN Supabase hosts from adding 7s+ latency per API call or SSR render.
declare global {
  // eslint-disable-next-line no-var
  var __violaSupabaseOfflineUntil: number | undefined;
}

const OFFLINE_COOLDOWN_MS = 15_000;

export function isSupabaseCircuitOpen(): boolean {
  return Date.now() < (globalThis.__violaSupabaseOfflineUntil || 0);
}

export function markSupabaseOffline(): void {
  globalThis.__violaSupabaseOfflineUntil = Date.now() + OFFLINE_COOLDOWN_MS;
}

export function withTimeout<T>(promise: Promise<T>, ms = 3500, label = "Operation timeout"): Promise<T> {
  if (isSupabaseCircuitOpen()) {
    return Promise.reject(new TypeError(`fetch failed (${label} circuit open)`));
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      markSupabaseOffline();
      const err = new Error(label);
      err.name = "AbortError";
      reject(err);
    }, ms);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

export function createFastSupabaseFetch(timeoutMs = 3500): typeof fetch {
  return async (input, init) => {
    if (isSupabaseCircuitOpen()) {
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
        markSupabaseOffline();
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
      markSupabaseOffline();
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
      if (init?.signal) {
        init.signal.removeEventListener("abort", onExternalAbort);
      }
    }
  };
}
