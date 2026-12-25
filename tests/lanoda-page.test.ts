import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const PAGE = "src/pages/lanoda.astro";
const source = existsSync(PAGE) ? readFileSync(PAGE, "utf8") : "";

describe("the lanoda page", () => {
  it("names its canonical URL", () => {
    expect(source).toContain('new URL("/lanoda/", SITE_URL)');
    expect(source).toContain('<link rel="canonical" href={canonical} />');
  });

  it("sends page views to the lucash.org stream", () => {
    expect(source).toContain("src={gtagScriptUrl()}");
    expect(source).toContain("set:html={gtagConfigScript()}");
  });

  it("says who wrote the proof and what the check does not cover", () => {
    expect(source).toContain("The authors of grh-lean wrote the proof. Lanoda only checked it.");
    expect(source).toContain("No human expert has reviewed the compiled kernel yet.");
  });

  it("is in the sitemap", () => {
    expect(readFileSync("src/pages/sitemap.xml.ts", "utf8")).toContain('"/lanoda/"');
  });
});
