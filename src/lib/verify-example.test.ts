import { describe, expect, it } from "vitest";
import { verifyClause, verifyFailure, verifyProof, verifyScript } from "./verify-example";

const lines = verifyScript.split("\n");

function location(output: string): { line: number; column: number } {
  const match = /^scale\.lsh:(\d+):(\d+): /m.exec(output);
  expect(match).not.toBeNull();
  return { line: Number(match?.[1]), column: Number(match?.[2]) };
}

describe("the lsc --verify example", () => {
  it("is a strong file, because lsc --verify proves only strong files", () => {
    expect(lines[0]).toBe("# typed: strong");
    expect(lines[1]).toBe("# scale.lsh");
  });

  it("points the counterexample at the call of scale in scale_up", () => {
    const at = location(verifyFailure);
    expect(lines[at.line - 1].slice(at.column - 1)).toBe('scale "$next"');
    expect(verifyFailure).toMatch(/^\$ lsc --verify scale\.lsh\n/);
    expect(verifyFailure).toContain("counterexample: current=20, next=21");
  });

  it("gives the line of the requires clause that the call breaks", () => {
    const clause = /cannot prove `([^`]+)` at call of `scale` \(line (\d+)\)/.exec(verifyFailure);
    expect(lines[Number(clause?.[2]) - 1].trim()).toBe(clause?.[1]);
  });

  it("changes one requires clause of scale_up, so the line numbers stay the same", () => {
    const fixed = verifyScript.replace("  requires current >= 1\n", `  ${verifyClause}\n`).split("\n");
    const changed = fixed.filter((line, index) => line !== lines[index]);
    expect(fixed).toHaveLength(lines.length);
    expect(changed).toEqual([`  ${verifyClause}`]);
  });

  it("proves the same call after the change", () => {
    expect(location(verifyProof)).toEqual(location(verifyFailure));
    expect(verifyProof).toMatch(/^\$ lsc --verify scale\.lsh\n/);
    expect(verifyProof).toContain("note: proven `requires replicas >= 1 && replicas <= 20` at call of `scale`");
  });

  it("keeps each script line short enough for a half-width panel", () => {
    expect(Math.max(...lines.map((line) => line.length))).toBeLessThanOrEqual(60);
  });
});
