import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync("src/pages/index.astro", "utf8");
const start = source.indexOf('question: "Is lucash powerful enough for large programs?"');
const entry = start < 0 ? "" : source.slice(start, source.indexOf("question:", start + 10));

describe("the home page question about large programs", () => {
  it("names the proof that Lanoda accepted", () => {
    expect(entry).toContain("a complete proof of the Riemann Hypothesis");
    expect(entry).toContain("204,583 declarations");
  });

  it("says what the contracts prove and what they do not prove", () => {
    expect(entry).toContain("lsc --verify proves 22 conditions for all values");
    expect(entry).toContain("These proofs cover small rules, not the full kernel.");
    expect(entry).not.toMatch(/provably correct/i);
  });

  it("says who wrote the proof and that no expert reviewed the kernel", () => {
    expect(entry).toContain("The authors of grh-lean wrote the proof, and Lanoda only checked it.");
    expect(entry).toContain("no human expert has reviewed the kernel yet");
  });

  it("links to the lanoda page", () => {
    expect(entry).toContain('href: "/lanoda/"');
    expect(source).toContain("href={faq.link.href}");
  });
});
