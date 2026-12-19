import { homebrewVersion } from "./homebrew";

let pending: Promise<string | undefined> | undefined;

export function buildHomebrewVersion(fetcher: typeof fetch = fetch): Promise<string | undefined> {
  pending ??= homebrewVersion(fetcher);
  return pending;
}
