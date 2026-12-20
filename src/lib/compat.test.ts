import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { compatPercent, compatScore, compatText, gitCheckout, isCompatScore, openAreas, type CompatScore } from "./compat";

const SCRIPT = `#!/usr/bin/env bash
set -euo pipefail

readonly cases_dir=brush-shell/tests/cases/compat
readonly goal_percent=95
readonly known_failure_pattern=' *known_failure: *true| *known_failure_platforms:'
`;

const NAMEREF = `name: "Namerefs"
cases:
  - name: "Basic nameref"
    known_failure: true
    stdin: |
      declare -n ref=value
  - name: "Nameref to array"
    known_failure: true
    stdin: |
      echo "  - name: not a case"
  - name: "Unset nameref"
    stdin: |
      unset -n ref
`;

const DECLARE = `name: "Builtins: declare"
cases:
  - name: "declare -p"
    stdin: |
      declare -p
  - name: "declare -i"
    skip: true
    stdin: |
      declare -i x=1
  - name: "declare on macOS"
    known_failure_platforms:
      - macos
    stdin: |
      declare -x
  - name: "declare -a"
    stdin: |
      declare -a x
`;

const ECHO = `name: "Builtins: echo"
cases:
  - name: "echo"
    stdin: |
      echo hi
`;

const SOURCE = {
  script: SCRIPT,
  files: [
    { area: "nameref", text: NAMEREF },
    { area: "builtins/declare", text: DECLARE },
    { area: "builtins/echo", text: ECHO },
  ],
};

const SCORE: CompatScore = {
  ref: "v0.4.0",
  goal: 95,
  cases: 3671,
  passing: 2766,
  areas: [
    { area: "nameref", cases: 230, passing: 23 },
    { area: "builtins/declare", cases: 163, passing: 77 },
    { area: "builtins/echo", cases: 20, passing: 20 },
    { area: "signals", cases: 58, passing: 7 },
  ],
};

describe("compatScore", () => {
  it("counts the cases of each area with the patterns of compat.sh, and reads the goal", async () => {
    const checkout = vi.fn(async () => SOURCE);

    const score = await compatScore("v0.4.0", checkout);

    expect(checkout).toHaveBeenCalledWith("v0.4.0");
    expect(score).toEqual({
      ref: "v0.4.0",
      goal: 95,
      cases: 8,
      passing: 4,
      areas: [
        { area: "nameref", cases: 3, passing: 1 },
        { area: "builtins/declare", cases: 4, passing: 2 },
        { area: "builtins/echo", cases: 1, passing: 1 },
      ],
    });
  });

  it("returns no score with a warning when the checkout fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const checkout = vi.fn(async () => {
      throw new Error("git clone failed");
    });

    expect(await compatScore("v0.4.0", checkout)).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("git clone failed"));
    warn.mockRestore();
  });

  it("returns no score with a warning when compat.sh has no goal", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const checkout = vi.fn(async () => ({ ...SOURCE, script: "#!/usr/bin/env bash\n" }));

    expect(await compatScore("v0.4.0", checkout)).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("goal"));
    warn.mockRestore();
  });

  it("returns no score with a warning when the ref has no cases", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const checkout = vi.fn(async () => ({ ...SOURCE, files: [] }));

    expect(await compatScore("v0.4.0", checkout)).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("no cases"));
    warn.mockRestore();
  });
});

describe("compatPercent", () => {
  it("rounds to one decimal, the same as compat.sh", () => {
    expect(compatPercent(SCORE)).toBe("75.3");
  });
});

describe("compatText", () => {
  it("states the score of a release and the goal", () => {
    expect(compatText(SCORE)).toBe(
      "Lucash v0.4.0 passes 75.3% of the bash test cases (2,766 of 3,671). The goal is 95%.",
    );
  });

  it("names the main branch when the score is not from a release", () => {
    expect(compatText({ ...SCORE, ref: "main" })).toBe(
      "The main branch of lucash passes 75.3% of the bash test cases (2,766 of 3,671). The goal is 95%.",
    );
  });
});

describe("openAreas", () => {
  it("lists the areas with the most cases that do not pass, and leaves out the areas that pass", () => {
    expect(openAreas(SCORE, 2)).toEqual([
      { area: "nameref", cases: 230, passing: 23 },
      { area: "builtins/declare", cases: 163, passing: 77 },
    ]);
    expect(openAreas(SCORE, 10).map((area) => area.area)).toEqual(["nameref", "builtins/declare", "signals"]);
  });
});

describe("isCompatScore", () => {
  it("accepts a score and refuses other values", () => {
    expect(isCompatScore(JSON.parse(JSON.stringify(SCORE)))).toBe(true);
    expect(isCompatScore(null)).toBe(false);
    expect(isCompatScore({ ...SCORE, cases: "3671" })).toBe(false);
    expect(isCompatScore({ ...SCORE, areas: [{ area: "nameref" }] })).toBe(false);
  });
});

describe("gitCheckout", () => {
  const folders: string[] = [];

  afterEach(() => {
    for (const folder of folders.splice(0)) {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  function git(folder: string, ...args: string[]) {
    execFileSync("git", ["-C", folder, ...args], { stdio: "ignore" });
  }

  function repository(): string {
    const folder = mkdtempSync(join(tmpdir(), "lucash-compat-test-"));
    folders.push(folder);
    const cases = join(folder, "brush-shell/tests/cases/compat");
    mkdirSync(join(cases, "builtins"), { recursive: true });
    mkdirSync(join(folder, "scripts/lucash"), { recursive: true });
    writeFileSync(join(folder, "scripts/lucash/compat.sh"), SCRIPT);
    writeFileSync(join(cases, "nameref.yaml"), NAMEREF);
    writeFileSync(join(cases, "builtins/declare.yaml"), DECLARE);
    writeFileSync(join(cases, "notes.md"), "not a case file\n");
    writeFileSync(join(folder, "README.md"), "outside the sparse checkout\n");
    git(folder, "init", "-q", "-b", "main");
    git(folder, "add", "-A");
    git(folder, "-c", "user.name=test", "-c", "user.email=test@example.invalid", "-c", "commit.gpgsign=false", "commit", "-qm", "cases");
    git(folder, "-c", "tag.gpgsign=false", "tag", "v1.0.0");
    return folder;
  }

  it("reads compat.sh and each case file of the ref, and removes its clone", async () => {
    const source = await gitCheckout("v1.0.0", `file://${repository()}`);

    expect(source.script).toBe(SCRIPT);
    expect(source.files.sort((left, right) => left.area.localeCompare(right.area))).toEqual([
      { area: "builtins/declare", text: DECLARE },
      { area: "nameref", text: NAMEREF },
    ]);
  });

  it("fails when the ref does not exist", async () => {
    await expect(gitCheckout("v9.9.9", `file://${repository()}`)).rejects.toThrow();
  });
});
