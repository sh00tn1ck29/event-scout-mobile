export interface FetchResult<T> {
  ok: boolean;
  data: T | null;
  error: string | null;
  status?: number;
}

/**
 * Wykonuje zapytanie HTTP z timeoutem i bezpiecznym parsowaniem JSON.
 * Nigdy nie rzuca nieobsłużonego wyjątku na zewnątrz.
 */
export async function safeFetchJson<T>(
  url: string,
  options?: RequestInit & { timeoutMs?: number },
): Promise<FetchResult<T>> {
  const timeoutMs = options?.timeoutMs ?? 8000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const { timeoutMs: _ignored, ...fetchOptions } = options ?? {};
    const response = await fetch(url, {
      ...fetchOptions,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(fetchOptions.headers ?? {}),
      },
    });

    if (!response.ok) {
      return {
        ok: false,
        data: null,
        error: `Błąd odpowiedzi serwera (HTTP ${response.status}).`,
        status: response.status,
      };
    }

    const rawText = await response.text();
    if (!rawText || rawText.trim().length === 0) {
      return {
        ok: false,
        data: null,
        error: "Serwer zwrócił pustą odpowiedź.",
        status: response.status,
      };
    }

    try {
      const parsed = JSON.parse(rawText) as T;
      return { ok: true, data: parsed, error: null, status: response.status };
    } catch {
      return {
        ok: false,
        data: null,
        error: "Nie udało się sparsować danych JSON z serwera.",
        status: response.status,
      };
    }
  } catch (err: any) {
    if (err?.name === "AbortError") {
      return {
        ok: false,
        data: null,
        error: "Przekroczono limit czasu połączenia z siecią.",
      };
    }
    return {
      ok: false,
      data: null,
      error: "Brak połączenia z internetem lub błąd sieci.",
    };
  } finally {
    clearTimeout(timer);
  }
}
