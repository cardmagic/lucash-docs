import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GET } from "../pages/agent-rules.md.ts";
import { AGENT_PROMPT, AGENT_RULES, AGENT_RULES_URL } from "./agent-prompt";
import { HOMEBREW_COMMAND, INSTALL_SCRIPT_COMMAND, SITE_URL } from "./site";

const FLAGS: Record<string, string[]> = {
  lsc: ["--verify", "--level"],
  lucash: ["--version", "--strong"],
};

function commands(name: string): string[] {
  const prose = `${AGENT_PROMPT}\n${AGENT_RULES}`.replace(/```[\s\S]*?```/g, "");
  return [...prose.matchAll(/`([^`]+)`/g)].map((match) => match[1]).filter((code) => code.startsWith(`${name} `));
}

describe("the agent prompt", () => {
  it("is short: a few lines that a person can read before they paste it", () => {
    expect(AGENT_PROMPT.split("\n").length).toBeLessThanOrEqual(7);
    expect(AGENT_PROMPT.length).toBeLessThan(800);
  });

  it("installs lucash with the same commands as the install section", () => {
    expect(AGENT_PROMPT).toContain(HOMEBREW_COMMAND);
    expect(AGENT_PROMPT).toContain(INSTALL_SCRIPT_COMMAND);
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

  it("claims checks only for the scripts that the agent saves", () => {
    expect(AGENT_PROMPT.split("\n")[0]).toBe("Set up lucash, so that each shell script that you save is checked before it runs.");
  });

  it("replaces an old copy of the rules, so that a second run does not add a second copy", () => {
    expect(AGENT_PROMPT).toContain("in place of an old `## Shell scripts (lucash)` section if the file has one");
  });

  it("gets the rules word for word with curl, not with a fetch tool that can summarize them", () => {
    expect(AGENT_RULES_URL).toBe(`${SITE_URL}/agent-rules.md`);
    expect(AGENT_PROMPT).toContain(`\`curl -fsSL ${AGENT_RULES_URL}\``);
    expect(AGENT_PROMPT).toContain("with no change");
  });
});

describe("the agent rules", () => {
  it("are served at /agent-rules.md as Markdown", async () => {
    const response = await GET({} as never);
    expect(response.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
    expect(await response.text()).toBe(`${AGENT_RULES}\n`);
  });

  it("start with a heading, so that they are one section of an instructions file", () => {
    expect(AGENT_RULES.startsWith("## Shell scripts (lucash)\n")).toBe(true);
  });

  it.each(Object.keys(FLAGS))("use only the flags that %s has in the newest release", (name) => {
    expect(commands(name).length).toBeGreaterThan(0);
    for (const command of commands(name)) {
      const flags = command.split(" ").filter((word) => word.startsWith("--"));
      expect(flags.every((flag) => FLAGS[name].includes(flag))).toBe(true);
    }
  });

  it("ask for strong files, contracts, and needs lines", () => {
    expect(AGENT_RULES).toContain("# typed: strong");
    expect(AGENT_RULES).toContain("requires ");
    expect(AGENT_RULES).toContain("needs ");
  });

  it("show a path guard that also refuses .. in the path", () => {
    expect(AGENT_RULES).toContain('!dir.includes("..")');
  });

  it("give a template script, the same one that the agents page checks with lsc", () => {
    const template = /```bash\n([\s\S]*?)```/.exec(AGENT_RULES)?.[1] ?? "";
    const page = readFileSync(new URL("../content/docs/agents.md", import.meta.url), "utf8");
    expect(template).toContain("# typed: strong");
    expect(template).toContain("requires ");
    expect(page).toContain(`\`\`\`bash\n${template}\`\`\``);
  });

  it("show a whole-number check and an argument count check in the template", () => {
    expect(AGENT_RULES).toContain("days % 1 == 0");
    expect(AGENT_RULES).toContain("if (( $# != 2 )); then");
  });

  it("say what the return type boolean means", () => {
    expect(AGENT_RULES).toContain("`: boolean` is the exit status");
  });

  it("keep the agent fast: no docs for a normal script, and no chase of proofs", () => {
    expect(AGENT_RULES).toContain("You do not need to read the lucash docs");
    expect(AGENT_RULES).toContain('A "verification skipped" note is fine');
  });

  it("tell the agent to write the script first, not a prototype of bash forms", () => {
    expect(AGENT_RULES).toContain("Write the whole script first. Do not test bash forms in a prototype.");
    expect(AGENT_RULES).toContain("If a bash form fails in lucash, change it to a simpler form.");
  });

  it("test a script that deletes files only on fake files, in the folder that the user names or a new one", () => {
    expect(AGENT_RULES).toContain(
      "only on fake files: in the folder that the user names, or else in a new folder from `mktemp -d`.",
    );
  });

  it("find old files by their exact age, not by whole days", () => {
    expect(AGENT_RULES).toContain('-mmin "+$((days * 1440))"');
    expect(AGENT_RULES).not.toContain("-mtime");
  });

  it("resolve a path with realpath, so that a symlink cannot get past the check", () => {
    expect(AGENT_RULES).toContain("Resolve a path with `realpath` before the call");
  });

  it("pass script arguments to a typed function, the form that lsc accepts", () => {
    expect(AGENT_RULES).toContain('"$1"');
  });

  it("check a long one-off command too, at the strong level", () => {
    expect(AGENT_RULES).toContain("To check a long one-off command, save it in a file and run `lsc --level strong FILE`.");
  });

  it("tell the agent not to silence an error", () => {
    expect(AGENT_RULES).toContain("Never add `# lsc-expect-error`");
  });
});

describe("the links of the prompt and the rules", () => {
  it("go only to pages of the site that exist", () => {
    const text = `${AGENT_PROMPT}\n${AGENT_RULES}`;
    const paths = [...text.matchAll(new RegExp(`${SITE_URL}(/[^\\s)\`]*)`, "g"))].map((match) => match[1]);
    const sources: Record<string, string> = {
      "/llms.txt": "../pages/llms.txt.ts",
      "/docs/agents/": "../content/docs/agents.md",
      "/install.sh": "../../public/install.sh",
      "/agent-rules.md": "../pages/agent-rules.md.ts",
    };
    expect(paths.length).toBeGreaterThan(0);
    for (const path of paths) {
      expect(sources[path]).toBeDefined();
      expect(existsSync(new URL(sources[path], import.meta.url))).toBe(true);
    }
  });
});
