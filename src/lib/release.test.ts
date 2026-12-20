import { describe, expect, it, vi } from "vitest";
import { canonicalRelease, isRelease, latestRelease, nativeArchives, platformName, releaseText, wasiArchive } from "./release";

const RELEASE_JSON = {
  tag_name: "v0.2.0",
  html_url: "https://github.com/lucash-org/lucash/releases/tag/v0.2.0",
  published_at: "2026-12-20T10:00:00Z",
  assets: [
    {
      name: "lucash-aarch64-apple-darwin.tar.gz",
      browser_download_url: "https://github.com/lucash-org/lucash/releases/download/v0.2.0/lucash-aarch64-apple-darwin.tar.gz",
    },
    {
      name: "lucash-aarch64-apple-darwin.sha256",
      browser_download_url: "https://github.com/lucash-org/lucash/releases/download/v0.2.0/lucash-aarch64-apple-darwin.sha256",
    },
    {
      name: "lucash-x86_64-unknown-linux-gnu.tar.gz",
      browser_download_url: "https://github.com/lucash-org/lucash/releases/download/v0.2.0/lucash-x86_64-unknown-linux-gnu.tar.gz",
    },
  ],
};

function respond(status: number, body: unknown, headers: Record<string, string> = {}) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status, headers }));
}

describe("latestRelease", () => {
  it("returns the tag, the date, and each archive with its checksum file", async () => {
    const fetcher = respond(200, RELEASE_JSON);

    const release = await latestRelease(fetcher);

    expect(fetcher).toHaveBeenCalledWith(
      "https://api.github.com/repos/lucash-org/lucash/releases/latest",
      expect.objectContaining({ headers: expect.objectContaining({ Accept: "application/vnd.github+json" }) }),
    );
    expect(release).toEqual({
      tag: "v0.2.0",
      url: RELEASE_JSON.html_url,
      date: "2026-12-20",
      archives: [
        {
          name: "lucash-aarch64-apple-darwin.tar.gz",
          url: RELEASE_JSON.assets[0].browser_download_url,
          checksumUrl: RELEASE_JSON.assets[1].browser_download_url,
        },
        {
          name: "lucash-x86_64-unknown-linux-gnu.tar.gz",
          url: RELEASE_JSON.assets[2].browser_download_url,
          checksumUrl: undefined,
        },
      ],
    });
  });

  it("canonicalizes release metadata from the previous GitHub owner", async () => {
    const legacy = JSON.parse(JSON.stringify(RELEASE_JSON).replaceAll("lucash-org/lucash", "cardmagic/lucash"));
    expect(await latestRelease(respond(200, legacy))).toEqual(await latestRelease(respond(200, RELEASE_JSON)));
  });

  it("does not rewrite other URLs or similarly named repositories", () => {
    const release = {
      tag: "v0.5.0", date: "2026-12-20",
      url: "https://github.com/cardmagic/lucash-other/releases/tag/v0.5.0",
      archives: [{
        name: "archive.tar.gz",
        url: "https://example.org/cardmagic/lucash/releases/download/v0.5.0/archive.tar.gz",
        checksumUrl: "https://github.com/cardmagic/lucash-other/releases/download/v0.5.0/archive.sha256",
      }],
    };
    expect(canonicalRelease(release)).toEqual(release);
  });

  it("returns no release without a warning when lucash has no release", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    expect(await latestRelease(respond(404, { message: "Not Found" }))).toBeUndefined();
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("returns no release with a warning when GitHub answers with another error", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetcher = respond(403, { message: "API rate limit exceeded" }, { "x-ratelimit-remaining": "0" });

    expect(await latestRelease(fetcher)).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("rate limit"));
    warn.mockRestore();
  });

  it("returns no release with a warning when the request fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetcher = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });

    expect(await latestRelease(fetcher)).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("fetch failed"));
    warn.mockRestore();
  });
});

describe("releaseText", () => {
  it("names the tag of a release", () => {
    expect(releaseText({ tag: "v0.2.0", url: "", date: "2026-12-20", archives: [] })).toBe(
      "Latest release: v0.2.0, 2026-12-20",
    );
  });

  it("points to the releases without a claim when no release is known", () => {
    expect(releaseText(undefined)).toBe("Releases on GitHub");
  });
});

describe("isRelease", () => {
  it("accepts a release that went through JSON, and refuses other values", () => {
    const release = {
      tag: "v0.2.0",
      url: RELEASE_JSON.html_url,
      date: "2026-12-20",
      archives: [{ name: "lucash-aarch64-apple-darwin.tar.gz", url: "https://example.invalid/a", checksumUrl: undefined }],
    };

    expect(isRelease(JSON.parse(JSON.stringify(release)))).toBe(true);
    expect(isRelease(null)).toBe(false);
    expect(isRelease({ ...release, tag: 2 })).toBe(false);
    expect(isRelease({ ...release, archives: [{ name: "lucash.tar.gz" }] })).toBe(false);
  });
});

describe("platformName", () => {
  it("names the system of each archive that the release workflow builds", () => {
    expect(
      [
        "lucash-aarch64-apple-darwin.tar.gz",
        "lucash-x86_64-apple-darwin.tar.gz",
        "lucash-x86_64-unknown-linux-gnu.tar.gz",
        "lucash-aarch64-unknown-linux-gnu.tar.gz",
        "lucash-riscv64gc-unknown-linux-gnu.tar.gz",
      ].map(platformName),
    ).toEqual([
      "macOS, Apple silicon",
      "macOS, Intel",
      "Linux, x86-64",
      "Linux, ARM64",
      "riscv64gc-unknown-linux-gnu",
    ]);
  });
});

describe("nativeArchives and wasiArchive", () => {
  const archive = (target: string) => ({
    name: `lucash-${target}.tar.gz`,
    url: `https://example.invalid/lucash-${target}.tar.gz`,
    checksumUrl: `https://example.invalid/lucash-${target}.sha256`,
  });
  const archives = [
    archive("aarch64-apple-darwin"),
    archive("wasm32-wasip2"),
    archive("x86_64-unknown-linux-gnu"),
  ];

  it("keeps the archives that install on a system, in the order of the release", () => {
    expect(nativeArchives(archives).map((entry) => entry.name)).toEqual([
      "lucash-aarch64-apple-darwin.tar.gz",
      "lucash-x86_64-unknown-linux-gnu.tar.gz",
    ]);
  });

  it("finds the WebAssembly archive for WASI", () => {
    expect(wasiArchive(archives)?.name).toBe("lucash-wasm32-wasip2.tar.gz");
  });

  it("gives no WebAssembly archive when the release has none", () => {
    expect(wasiArchive([archive("aarch64-apple-darwin")])).toBeUndefined();
  });
});
