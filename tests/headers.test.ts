import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function headerRules(): Map<string, string[]> {
  const text = readFileSync(new URL("../public/_headers", import.meta.url), "utf8");
  const rules = new Map<string, string[]>();
  let lines: string[] = [];
  for (const line of text.split("\n")) {
    if (line.trim() === "" || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      lines = [];
      rules.set(line.trim(), lines);
      continue;
    }
    lines.push(line.trim());
  }
  return rules;
}

describe("the headers of the site", () => {
  const rules = headerRules();

  it("makes the home page cross-origin isolated, so the embedded shell can run", () => {
    expect(rules.get("/")).toEqual(
      expect.arrayContaining(["Cross-Origin-Opener-Policy: same-origin", "Cross-Origin-Embedder-Policy: require-corp"]),
    );
  });

  it("isolates only the home page", () => {
    const isolated = [...rules].filter(([, lines]) => lines.some((line) => line.startsWith("Cross-Origin-")));
    expect(isolated.map(([path]) => path)).toEqual(["/"]);
  });

  it("serves the install script as text", () => {
    expect(rules.get("/install.sh")).toEqual(["Content-Type: text/plain; charset=utf-8"]);
  });
});
