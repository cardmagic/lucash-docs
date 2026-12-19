import { expect, it, vi } from "vitest";
import { buildRelease } from "./build-release";

it("asks GitHub one time for each build, also when many pages show the release", async () => {
  const fetcher = vi.fn(async () => new Response(JSON.stringify({ message: "Not Found" }), { status: 404 }));

  const first = await buildRelease(fetcher);
  const second = await buildRelease(fetcher);

  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(first).toBeUndefined();
  expect(second).toBeUndefined();
});
