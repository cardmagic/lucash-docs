import { expect, it, vi } from "vitest";
import { buildHomebrewVersion } from "./build-homebrew";

it("reads the formula one time for each build, also when many pages show the version", async () => {
  const fetcher = vi.fn(async () => new Response('  url "https://github.com/lucash-org/lucash/archive/refs/tags/v0.1.0.tar.gz"\n'));

  const first = await buildHomebrewVersion(fetcher);
  const second = await buildHomebrewVersion(fetcher);

  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(first).toBe("0.1.0");
  expect(second).toBe("0.1.0");
});
