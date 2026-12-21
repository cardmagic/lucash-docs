import { describe, expect, it } from "vitest";
import {
  gateOutput,
  gateScript,
  hallucinationOutput,
  hallucinationScript,
  injectOutput,
  injectScript,
} from "./agent-example";

const examples = [
  { name: "rollout.lsh", script: hallucinationScript, output: hallucinationOutput },
  { name: "cleanup.lsh", script: gateScript, output: gateOutput },
  { name: "push.lsh", script: injectScript, output: injectOutput },
];

function errors(output: string): { line: number; column: number; message: string }[] {
  return [...output.matchAll(/^[\w.-]+\.lsh:(\d+):(\d+): error: (.*)$/gm)].map((match) => ({
    line: Number(match[1]),
    column: Number(match[2]),
    message: match[3],
  }));
}

describe.each(examples)("the agent example $name", ({ name, script, output }) => {
  const lines = script.split("\n");

  it("is a strong file, so lucash checks it before the first line runs", () => {
    expect(lines.slice(0, 3)).toEqual(["#!/usr/bin/env lucash", "# typed: strong", `# ${name}`]);
    expect(output.split("\n")[0]).toBe(`$ lucash ${name}`);
  });

  it("points each error at the text that the error names", () => {
    for (const error of errors(output)) {
      const line = lines[error.line - 1];
      const named = /`([^`]+)`/.exec(error.message)?.[1] ?? "";
      const argument = /but "([^"]*)" is not/.exec(error.message)?.[1];
      expect(line).toContain(named);
      expect(error.column === 1 || line.slice(error.column - 1).startsWith(argument ?? named)).toBe(true);
    }
  });

  it("gives the line of each clause that a call breaks", () => {
    for (const error of errors(output)) {
      const clause = /breaks `([^`]+)` \(line (\d+)\)/.exec(error.message);
      if (!clause) continue;
      expect(lines[Number(clause[2]) - 1].trim()).toBe(clause[1]);
    }
  });

  it("counts the errors and runs no line", () => {
    const count = errors(output).length;
    expect(count).toBeGreaterThan(1);
    expect(output.split("\n").at(-1)).toBe(`lucash: ${name} is strong and has ${count} type errors. No line ran.`);
  });

  it("keeps each script line short enough for a half-width panel", () => {
    expect(Math.max(...lines.map((line) => line.length))).toBeLessThanOrEqual(60);
  });
});
