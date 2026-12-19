import { latestCommit, type Commit } from "./commit";

let pending: Promise<Commit | undefined> | undefined;

export function buildCommit(fetcher: typeof fetch = fetch): Promise<Commit | undefined> {
  pending ??= latestCommit(fetcher);
  return pending;
}
