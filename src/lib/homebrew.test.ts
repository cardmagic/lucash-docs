import { describe, expect, it, vi } from "vitest";
import { homebrewText, homebrewVersion } from "./homebrew";

const FORMULA = `class Lucash < Formula
  desc "Regular old bash shell with modern gradual typing"
  homepage "https://github.com/lucash-org/lucash"
  url "https://github.com/lucash-org/lucash/archive/refs/tags/v0.1.0.tar.gz"
  sha256 "51945d2d4cb517d02ea67e4e36e335f18608d9aebfae1bc6ea1e6b041f752963"
  head "https://github.com/lucash-org/lucash.git", branch: "main"
end
`;

function respond(status: number, body: string) {
  return vi.fn(async () => new Response(body, { status }));
}

describe("homebrewVersion", () => {
  it("returns the version of the tag that the formula builds", async () => {
    const fetcher = respond(200, FORMULA);

    expect(await homebrewVersion(fetcher)).toBe("0.1.0");
    expect(fetcher).toHaveBeenCalledWith(
      "https://raw.githubusercontent.com/cardmagic/homebrew-tap/main/Formula/lucash.rb",
    );
  });

  it("returns the version of the release archives that the formula installs", async () => {
    const formula = `class Lucash < Formula
  head do
    url "https://github.com/lucash-org/lucash.git", branch: "main"
  end

  on_macos do
    on_arm do
      url "https://github.com/lucash-org/lucash/releases/download/v0.3.0/lucash-aarch64-apple-darwin.tar.gz"
    end
  end
end
`;

    expect(await homebrewVersion(respond(200, formula))).toBe("0.3.0");
  });

  it("returns no version with a warning when the formula has no tag URL", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    expect(await homebrewVersion(respond(200, 'class Lucash < Formula\n  head "https://github.com/lucash-org/lucash.git"\nend\n'))).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("no tagged version"));
    warn.mockRestore();
  });

  it("returns no version with a warning when GitHub answers with an error", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    expect(await homebrewVersion(respond(404, "404: Not Found"))).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("HTTP 404"));
    warn.mockRestore();
  });

  it("returns no version with a warning when the request fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetcher = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });

    expect(await homebrewVersion(fetcher)).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("fetch failed"));
    warn.mockRestore();
  });
});

describe("homebrewText", () => {
  it("names the version that Homebrew installs", () => {
    expect(homebrewText("0.1.0")).toBe("Homebrew installs lucash 0.1.0");
  });

  it("names no version when the formula gave none", () => {
    expect(homebrewText(undefined)).toBe("Homebrew installs lucash");
  });
});
