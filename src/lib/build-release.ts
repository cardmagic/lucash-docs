import { lastKnown } from "./last-known";
import { canonicalRelease, isRelease, latestRelease, type Release } from "./release";

let pending: Promise<Release | undefined> | undefined;

async function release(fetcher: typeof fetch): Promise<Release | undefined> {
  const latest = await latestRelease(fetcher);
  if (latest) return latest;
  const cached = await lastKnown("release.json", isRelease, fetcher);
  return cached && canonicalRelease(cached);
}

export function buildRelease(fetcher: typeof fetch = fetch): Promise<Release | undefined> {
  pending ??= release(fetcher);
  return pending;
}
