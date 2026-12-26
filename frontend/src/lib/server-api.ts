const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
).replace(/\/$/, "");

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

/** Fetch public API data from Server Components without caching stale marketplace data. */
export async function fetchPublicApi<T>(
  endpoint: string,
  fallback: T,
): Promise<T> {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!response.ok) {
      console.error(`Public API request failed (${response.status}): ${endpoint}`);
      return fallback;
    }

    const payload = (await response.json()) as ApiEnvelope<T>;
    if (!payload || payload.success !== true || payload.data === undefined) {
      console.error(`Unexpected public API response: ${endpoint}`);
      return fallback;
    }

    return payload.data;
  } catch (error) {
    console.error(`Could not reach public API: ${endpoint}`, error);
    return fallback;
  }
}
