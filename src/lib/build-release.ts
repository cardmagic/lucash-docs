import { lastKnown } from "./last-known";
import { isRelease, latestRelease, type Release } from "./release";

let pending: Promise<Release | undefined> | undefined;

async function release(fetcher: typeof fetch): Promise<Release | undefined> {
  return (await latestRelease(fetcher)) ?? lastKnown("release.json", isRelease, fetcher);
}

export function buildRelease(fetcher: typeof fetch = fetch): Promise<Release | undefined> {
  pending ??= release(fetcher);
  return pending;
}
