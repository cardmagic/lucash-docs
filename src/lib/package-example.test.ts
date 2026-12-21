import { describe, expect, it, vi } from "vitest";
import {
  fixtureUrl,
  highestVersion,
  packageCommands,
  packageScript,
  proxyVersion,
  refreshVersion,
  tagVersion,
} from "./package-example";

function respond(status: number, body: string, headers: Record<string, string> = {}) {
  return vi.fn(async () => new Response(body, { status, headers }));
}

describe("highestVersion", () => {
  it("returns the highest version of the major version that the range ^0 matches", () => {
    expect(highestVersion(["v0.1.0", "v0.10.2", "0.9.0", "v1.0.0"], { major: 0 })).toBe("0.10.2");
  });

  it("ignores the tags that give no version, as lv does", () => {
    expect(highestVersion(["v0.2.0-rc.1", "latest", "v0.1.0"], { major: 0 })).toBe("0.1.0");
  });

  it("returns undefined when no tag matches", () => {
    expect(highestVersion([], { major: 0 })).toBeUndefined();
    expect(highestVersion(["v1.0.0"], { major: 0 })).toBeUndefined();
  });
});

describe("proxyVersion", () => {
  it("reads the version list of the module proxy, the source that lv uses", async () => {
    const fetcher = respond(200, "v0.1.0\nv0.2.0\n");

    expect(await proxyVersion(fetcher)).toBe("0.2.0");
    expect(fetcher).toHaveBeenCalledWith("https://proxy.lucash.org/gh/lucash-org/lanoda/@v/list");
  });

  it("returns undefined for a package with no version", async () => {
    expect(await proxyVersion(respond(200, ""))).toBeUndefined();
  });

  it("returns undefined and warns when the proxy fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    expect(await proxyVersion(respond(502, "bad gateway"))).toBeUndefined();
    expect(await proxyVersion(vi.fn(async () => Promise.reject(new Error("offline"))))).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });
});

describe("tagVersion", () => {
  it("reads the tags on GitHub, which a browser can read with CORS", async () => {
    const fetcher = respond(200, JSON.stringify([{ name: "v0.3.0" }, { name: "v0.2.1" }]));

    expect(await tagVersion(fetcher)).toBe("0.3.0");
    expect(fetcher).toHaveBeenCalledWith("https://api.github.com/repos/lucash-org/lanoda/tags?per_page=100", {
      headers: { Accept: "application/vnd.github+json" },
    });
  });

  it("returns undefined and warns when GitHub refuses", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    expect(await tagVersion(respond(403, "{}", { "x-ratelimit-remaining": "0" }))).toBeUndefined();
    expect(warn).toHaveBeenCalledWith("lanoda version: the GitHub rate limit stopped the request");
    warn.mockRestore();
  });
});

describe("the package example", () => {
  it("imports lanoda and checks the Lean 4 export of a proof with Quot.sound", () => {
    expect(packageScript).toContain('import { lanoda } from "gh:lucash-org/lanoda@^0"');
    expect(packageScript).toContain("Quot.sound h");
    expect(packageScript.trimEnd().split("\n").at(-1)).toBe("lanoda quotientSound.ndjson");
  });

  it("shows the version that lv adds", () => {
    expect(packageCommands("0.1.0")).toBe(`$ curl -fsSL -o quotientSound.ndjson https://raw.githubusercontent.com/lucash-org/lanoda/v0.1.0/fixtures/audit-quotientSound.ndjson
$ lv add gh:lucash-org/lanoda@^0
added lanoda = "gh:lucash-org/lanoda@^0" (0.1.0)
$ lv sync
synced 2 packages
$ lucash --offline check-quot.lsh
Assumption: Quot.sound (type 101)
Checked 1 theorem(s), 1 axiom assumption(s)
$ lvx gh:lucash-org/lanoda@^0 --verbose quotientSound.ndjson
Assumption: Quot.sound (type 101)
Checked axiom Quot.sound
Checked thm quotientSound
Checked 1 theorem(s), 1 axiom assumption(s)`);
  });

  it("leaves out the output of lv add when the version is not known, and gets the export from main", () => {
    expect(packageCommands(undefined)).not.toContain("added lanoda");
    expect(packageCommands(undefined)).toContain("\n$ lv add gh:lucash-org/lanoda@^0\n$ lv sync\n");
    expect(packageCommands(undefined).split("\n")[0]).toBe(
      "$ curl -fsSL -o quotientSound.ndjson https://raw.githubusercontent.com/lucash-org/lanoda/main/fixtures/audit-quotientSound.ndjson",
    );
  });

  it("links the export at the tag of the version, or at main", () => {
    expect(fixtureUrl("0.1.0")).toBe(
      "https://github.com/lucash-org/lanoda/blob/v0.1.0/fixtures/audit-quotientSound.ndjson",
    );
    expect(fixtureUrl(undefined)).toBe(
      "https://github.com/lucash-org/lanoda/blob/main/fixtures/audit-quotientSound.ndjson",
    );
  });

  it("changes the version in the output of lv add and in the URL of the export", () => {
    expect(refreshVersion(packageCommands("0.1.0"), "0.1.0", "0.2.0")).toBe(packageCommands("0.2.0"));
  });
});
