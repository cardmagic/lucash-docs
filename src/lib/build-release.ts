import { latestRelease, type Release } from "./release";

let pending: Promise<Release | undefined> | undefined;

export function buildRelease(fetcher: typeof fetch = fetch): Promise<Release | undefined> {
  pending ??= latestRelease(fetcher);
  return pending;
}
