export interface Commit {
  shortHash: string;
  date: string;
  url: string;
}

const LATEST_COMMIT_URL = "https://api.github.com/repos/lucash-org/lucash/commits/main";

interface CommitResponse {
  sha: string;
  html_url: string;
  commit: { committer: { date: string } };
}

export async function latestCommit(fetcher: typeof fetch = fetch): Promise<Commit | undefined> {
  let response: Response;
  try {
    response = await fetcher(LATEST_COMMIT_URL, {
      headers: { Accept: "application/vnd.github+json" },
    });
  } catch (error) {
    console.warn(`lucash commit stamp: the request failed: ${String(error)}`);
    return undefined;
  }
  if (!response.ok) {
    const reason =
      response.headers.get("x-ratelimit-remaining") === "0"
        ? "the GitHub rate limit stopped the request"
        : `GitHub answered HTTP ${response.status}`;
    console.warn(`lucash commit stamp: ${reason}`);
    return undefined;
  }
  const body = (await response.json()) as CommitResponse;
  return {
    shortHash: body.sha.slice(0, 7),
    date: body.commit.committer.date.slice(0, 10),
    url: body.html_url,
  };
}

export function stampText(commit: Commit | undefined): string {
  if (!commit) {
    return "main";
  }
  return `main @ ${commit.shortHash}, ${commit.date}`;
}
