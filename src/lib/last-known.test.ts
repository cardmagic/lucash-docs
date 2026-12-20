import { describe, expect, it, vi } from "vitest";
import { lastKnown } from "./last-known";

function isNamed(value: unknown): value is { name: string } {
  return typeof value === "object" && value !== null && typeof (value as { name?: unknown }).name === "string";
}

describe("lastKnown", () => {
  it("reads the value that the live site published, with a warning in the build log", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ name: "v0.4.0" })));

    expect(await lastKnown("release.json", isNamed, fetcher)).toEqual({ name: "v0.4.0" });
    expect(fetcher).toHaveBeenCalledWith("https://lucash.org/release.json");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("last known"));
    warn.mockRestore();
  });

  it("returns nothing when the live site has no value", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    expect(await lastKnown("release.json", isNamed, vi.fn(async () => new Response("null")))).toBeUndefined();
    expect(await lastKnown("release.json", isNamed, vi.fn(async () => new Response("", { status: 404 })))).toBeUndefined();
    expect(await lastKnown("release.json", isNamed, vi.fn(async () => new Response("<html>")))).toBeUndefined();
    warn.mockRestore();
  });

  it("returns nothing when the request fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetcher = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });

    expect(await lastKnown("release.json", isNamed, fetcher)).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("fetch failed"));
    warn.mockRestore();
  });
});
