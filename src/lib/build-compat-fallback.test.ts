import { expect, it, vi } from "vitest";
import { buildCompat } from "./build-compat";

const LAST_KNOWN = { ref: "v0.3.1", goal: 95, cases: 10, passing: 7, areas: [{ area: "nameref", cases: 10, passing: 7 }] };

it("uses the last known score of the live site when the checkout fails, and the main branch when no release is known", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const checkout = vi.fn(async () => {
    throw new Error("git clone failed");
  });
  const fetcher = vi.fn(async (url: string | URL | Request) => {
    if (String(url) === "https://lucash.org/compat.json") {
      return new Response(JSON.stringify(LAST_KNOWN));
    }
    return new Response("", { status: 503 });
  });

  expect(await buildCompat({ checkout, fetcher })).toEqual(LAST_KNOWN);
  expect(checkout).toHaveBeenCalledWith("main");
  warn.mockRestore();
});
