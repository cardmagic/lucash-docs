import { describe, expect, it, vi } from "vitest";
import { latestCommit, stampText } from "./commit";

const COMMIT_JSON = {
  sha: "4f73c7f2a9b8c7d6e5f4a3b2c1d0e9f8a7b6c5d4",
  html_url: "https://github.com/lucash-org/lucash/commit/4f73c7f2a9b8c7d6e5f4a3b2c1d0e9f8a7b6c5d4",
  commit: { committer: { date: "2026-12-19T15:42:00Z" } },
};

function respond(status: number, body: unknown, headers: Record<string, string> = {}) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status, headers }));
}

describe("latestCommit", () => {
  it("returns the short hash, the date, and the link of the newest commit on main", async () => {
    const fetcher = respond(200, COMMIT_JSON);

    const commit = await latestCommit(fetcher);

    expect(fetcher).toHaveBeenCalledWith(
      "https://api.github.com/repos/lucash-org/lucash/commits/main",
      expect.objectContaining({ headers: expect.objectContaining({ Accept: "application/vnd.github+json" }) }),
    );
    expect(commit).toEqual({
      shortHash: "4f73c7f",
      date: "2026-12-19",
      url: COMMIT_JSON.html_url,
    });
  });

  it("returns no commit when GitHub answers with an error", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    expect(await latestCommit(respond(500, { message: "Server Error" }))).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("HTTP 500"));
    warn.mockRestore();
  });

  it("returns no commit when GitHub stops requests for the rate limit", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetcher = respond(403, { message: "API rate limit exceeded" }, { "x-ratelimit-remaining": "0" });

    expect(await latestCommit(fetcher)).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("rate limit"));
    warn.mockRestore();
  });

  it("returns no commit when the request fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetcher = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });

    expect(await latestCommit(fetcher)).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("fetch failed"));
    warn.mockRestore();
  });
});

describe("stampText", () => {
  it("names the branch, the short hash, and the date of a commit", () => {
    expect(stampText({ shortHash: "4f73c7f", date: "2026-12-19", url: "" })).toBe(
      "main @ 4f73c7f, 2026-12-19",
    );
  });

  it("names only the branch without a commit", () => {
    expect(stampText(undefined)).toBe("main");
  });
});
