import { SITE_URL } from "./site";

export async function lastKnown<T>(
  name: string,
  guard: (value: unknown) => value is T,
  fetcher: typeof fetch = fetch,
): Promise<T | undefined> {
  const url = `${SITE_URL}/${name}`;
  let value: unknown;
  try {
    const response = await fetcher(url);
    value = response.ok ? await response.json() : undefined;
  } catch (error) {
    console.warn(`lucash last known value: ${url} failed: ${String(error)}`);
    return undefined;
  }
  if (!guard(value)) {
    return undefined;
  }
  console.warn(`lucash last known value: using the last known value from ${url}`);
  return value;
}
