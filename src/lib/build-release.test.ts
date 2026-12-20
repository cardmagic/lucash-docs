import { expect, it, vi } from "vitest";
import { buildRelease } from "./build-release";

const LAST_KNOWN = {
  tag: "v0.4.0",
  url: "https://github.com/lucash-org/lucash/releases/tag/v0.4.0",
  date: "2026-12-20",
  archives: [{
    name: "lucash-aarch64-apple-darwin.tar.gz",
    url: "https://github.com/lucash-org/lucash/releases/download/v0.4.0/lucash-aarch64-apple-darwin.tar.gz",
    checksumUrl: "https://github.com/lucash-org/lucash/releases/download/v0.4.0/lucash-aarch64-apple-darwin.sha256",
  }],
};

it("asks GitHub one time for each build, and uses the last known release when GitHub fails", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const fetcher = vi.fn(async (url: string | URL | Request) => {
    if (String(url).startsWith("https://lucash.org/")) {
      return new Response(JSON.stringify(LAST_KNOWN).replaceAll("lucash-org/lucash", "cardmagic/lucash"));
    }
    return new Response(JSON.stringify({ message: "API rate limit exceeded" }), {
      status: 403,
      headers: { "x-ratelimit-remaining": "0" },
    });
  });

  const first = await buildRelease(fetcher);
  const second = await buildRelease(fetcher);

  expect(fetcher.mock.calls.filter(([url]) => String(url).startsWith("https://api.github.com/"))).toHaveLength(1);
  expect(fetcher).toHaveBeenCalledWith("https://lucash.org/release.json");
  expect(first).toEqual(LAST_KNOWN);
  expect(second).toEqual(LAST_KNOWN);
  warn.mockRestore();
});
