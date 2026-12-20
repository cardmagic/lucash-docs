import { expect, it, vi } from "vitest";
import { buildCompat } from "./build-compat";

const SCRIPT = "readonly goal_percent=95\n";
const CASES = "cases:\n  - name: \"one\"\n  - name: \"two\"\n    known_failure: true\n";

const RELEASE_JSON = {
  tag_name: "v0.4.0",
  html_url: "https://github.com/lucash-org/lucash/releases/tag/v0.4.0",
  published_at: "2026-12-20T10:00:00Z",
  assets: [],
};

const LAST_KNOWN = { ref: "v0.3.1", goal: 95, cases: 10, passing: 7, areas: [{ area: "nameref", cases: 10, passing: 7 }] };

function fetcher() {
  return vi.fn(async (url: string | URL | Request) => {
    if (String(url) === "https://lucash.org/compat.json") {
      return new Response(JSON.stringify(LAST_KNOWN));
    }
    return new Response(JSON.stringify(RELEASE_JSON));
  });
}

it("scores the tag of the newest release one time for each build", async () => {
  const checkout = vi.fn(async () => ({ script: SCRIPT, files: [{ area: "nameref", text: CASES }] }));

  const first = await buildCompat({ checkout, fetcher: fetcher() });
  const second = await buildCompat({ checkout, fetcher: fetcher() });

  expect(checkout).toHaveBeenCalledTimes(1);
  expect(checkout).toHaveBeenCalledWith("v0.4.0");
  expect(first).toEqual({ ref: "v0.4.0", goal: 95, cases: 2, passing: 1, areas: [{ area: "nameref", cases: 2, passing: 1 }] });
  expect(second).toBe(first);
});
