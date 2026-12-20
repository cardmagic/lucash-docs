import { expect, it, vi } from "vitest";
import { buildCommit } from "./build-commit";

it("asks GitHub one time for each build, also when many pages show the stamp", async () => {
  const fetcher = vi.fn(
    async () =>
      new Response(
        JSON.stringify({
          sha: "4f73c7f2a9b8c7d6e5f4a3b2c1d0e9f8a7b6c5d4",
          html_url: "https://github.com/lucash-org/lucash/commit/4f73c7f",
          commit: { committer: { date: "2026-12-19T15:42:00Z" } },
        }),
      ),
  );

  const first = await buildCommit(fetcher);
  const second = await buildCommit(fetcher);

  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(second).toEqual(first);
});
