import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AGENT_PROMPT } from "./agent-prompt";
import { HOMEBREW_COMMAND, INSTALL_SCRIPT_COMMAND, SITE_URL } from "./site";

const FLAGS: Record<string, string[]> = {
  lsc: ["--verify", "--level"],
  lucash: ["--version", "--strong"],
};

function commands(name: string): string[] {
  const prose = AGENT_PROMPT.replace(/```[\s\S]*?```/g, "");
  return [...prose.matchAll(/`([^`]+)`/g)].map((match) => match[1]).filter((code) => code.startsWith(`${name} `));
}

describe("the agent prompt", () => {
  it("installs lucash with the same commands as the install section", () => {
    expect(AGENT_PROMPT).toContain(HOMEBREW_COMMAND);
    expect(AGENT_PROMPT).toContain(INSTALL_SCRIPT_COMMAND);
  });

  it.each(Object.keys(FLAGS))("uses only the flags that %s has in the newest release", (name) => {
    expect(commands(name).length).toBeGreaterThan(0);
    for (const command of commands(name)) {
      const flags = command.split(" ").filter((word) => word.startsWith("--"));
      expect(flags.every((flag) => FLAGS[name].includes(flag))).toBe(true);
    }
  });

  it("asks where to put the rules, with the global file first and as the default", () => {
    const global = AGENT_PROMPT.indexOf("~/.claude/CLAUDE.md");
    const project = AGENT_PROMPT.indexOf("Only in this directory");
    expect(AGENT_PROMPT).toContain("multiple-choice question");
    expect(AGENT_PROMPT).toContain("~/.codex/AGENTS.md");
    expect(global).toBeGreaterThan(-1);
    expect(project).toBeGreaterThan(global);
    expect(AGENT_PROMPT).toMatch(/Globally[^\n]*\(the default\)/);
    expect(AGENT_PROMPT).toContain("If I do not choose, use a.");
  });

  it("does not assume that the rules go in the project", () => {
    expect(AGENT_PROMPT).not.toContain("Set up lucash in this project");
  });

  it("asks for strong files, contracts, and needs lines", () => {
    expect(AGENT_PROMPT).toContain("# typed: strong");
    expect(AGENT_PROMPT).toContain("requires ");
    expect(AGENT_PROMPT).toContain("needs ");
  });

  it("shows a path guard that also refuses .. in the path", () => {
    expect(AGENT_PROMPT).toContain('!dir.includes("..")');
  });

  it("gives a template script, the same one that the agents page checks with lsc", () => {
    const template = /```bash\n([\s\S]*?)```/.exec(AGENT_PROMPT)?.[1] ?? "";
    const page = readFileSync(new URL("../content/docs/agents.md", import.meta.url), "utf8");
    expect(template).toContain("# typed: strong");
    expect(template).toContain("requires ");
    expect(page).toContain(`\`\`\`bash\n${template}\`\`\``);
  });

  it("shows a whole-number check and an argument count check in the template", () => {
    expect(AGENT_PROMPT).toContain("days % 1 == 0");
    expect(AGENT_PROMPT).toContain("if (( $# != 2 )); then");
  });

  it("says what the return type boolean means", () => {
    expect(AGENT_PROMPT).toContain("`: boolean` is the exit status");
  });

  it("keeps the agent fast: no docs for a normal script, and no chase of proofs", () => {
    expect(AGENT_PROMPT).toContain("You do not need to read the lucash docs");
    expect(AGENT_PROMPT).toContain("A \"verification skipped\" note is fine");
  });

  it("tells the agent to write the script first, not a prototype of bash forms", () => {
    expect(AGENT_PROMPT).toContain("Write the whole script first. Do not test bash forms in a prototype.");
    expect(AGENT_PROMPT).toContain("If a bash form fails in lucash, change it to a simpler form.");
  });

  it("tests a script that deletes files only on fake files, in the folder that the user names or a new one", () => {
    expect(AGENT_PROMPT).toContain(
      "only on fake files: in the folder that the user names, or else in a new folder from `mktemp -d`.",
    );
  });

  it("finds old files by their exact age, not by whole days", () => {
    expect(AGENT_PROMPT).toContain('-mmin "+$((days * 1440))"');
    expect(AGENT_PROMPT).not.toContain("-mtime");
  });

  it("resolves a path with realpath, so that a symlink cannot get past the check", () => {
    expect(AGENT_PROMPT).toContain("Resolve a path with `realpath` before the call");
  });

  it("passes script arguments to a typed function, the form that lsc accepts", () => {
    expect(AGENT_PROMPT).toContain('"$1"');
  });

  it("tells the agent not to silence an error", () => {
    expect(AGENT_PROMPT).toContain("Never add `# lsc-expect-error`");
  });

  it("links only to pages of the site that exist", () => {
    const paths = [...AGENT_PROMPT.matchAll(new RegExp(`${SITE_URL}(/[^\\s)]*)`, "g"))].map((match) => match[1]);
    const sources: Record<string, string> = {
      "/llms.txt": "../pages/llms.txt.ts",
      "/docs/agents/": "../content/docs/agents.md",
      "/install.sh": "../../public/install.sh",
    };
    expect(paths.length).toBeGreaterThan(0);
    for (const path of paths) {
      expect(sources[path]).toBeDefined();
      expect(existsSync(new URL(sources[path], import.meta.url))).toBe(true);
    }
  });
});
