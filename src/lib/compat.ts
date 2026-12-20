import { execFile } from "node:child_process";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { REPOSITORY_URL } from "./site";

export interface CompatArea {
  area: string;
  cases: number;
  passing: number;
}

export interface CompatScore {
  ref: string;
  goal: number;
  cases: number;
  passing: number;
  areas: CompatArea[];
}

export interface CompatSource {
  script: string;
  files: { area: string; text: string }[];
}

export type Checkout = (ref: string) => Promise<CompatSource>;

export const SCRIPT_PATH = "scripts/lucash/compat.sh";
export const CASES_PATH = "brush-shell/tests/cases/compat";

const CASE = /^ {2}- name:/gm;
const KNOWN_FAILURE = /^(?: *known_failure: *true| *known_failure_platforms:)/gm;
const SKIP = /^ *skip: *true/gm;
const GOAL = /^readonly goal_percent=(\d+)$/m;

const run = promisify(execFile);

function count(text: string, pattern: RegExp): number {
  return text.match(pattern)?.length ?? 0;
}

function scoreArea(area: string, text: string): CompatArea {
  const cases = count(text, CASE);
  return { area, cases, passing: cases - count(text, KNOWN_FAILURE) - count(text, SKIP) };
}

function total(areas: CompatArea[], key: "cases" | "passing"): number {
  return areas.reduce((sum, area) => sum + area[key], 0);
}

export async function compatScore(ref: string, checkout: Checkout): Promise<CompatScore | undefined> {
  let source: CompatSource;
  try {
    source = await checkout(ref);
  } catch (error) {
    console.warn(`lucash compat score: the checkout of ${ref} failed: ${String(error)}`);
    return undefined;
  }
  const goal = GOAL.exec(source.script)?.[1];
  if (!goal) {
    console.warn(`lucash compat score: ${SCRIPT_PATH} of ${ref} has no goal_percent`);
    return undefined;
  }
  const areas = source.files.map((file) => scoreArea(file.area, file.text));
  const cases = total(areas, "cases");
  if (cases === 0) {
    console.warn(`lucash compat score: ${ref} has no cases in ${CASES_PATH}`);
    return undefined;
  }
  return { ref, goal: Number(goal), cases, passing: total(areas, "passing"), areas };
}

export function compatPercent(score: CompatScore): string {
  return ((100 * score.passing) / score.cases).toFixed(1);
}

function subject(ref: string): string {
  return /^v\d/.test(ref) ? `Lucash ${ref}` : `The ${ref} branch of lucash`;
}

function number(value: number): string {
  return value.toLocaleString("en-US");
}

export function compatText(score: CompatScore): string {
  return `${subject(score.ref)} passes ${compatPercent(score)}% of the bash test cases (${number(score.passing)} of ${number(score.cases)}). The goal is ${score.goal}%.`;
}

export function openAreas(score: CompatScore, limit: number): CompatArea[] {
  return score.areas
    .filter((area) => area.passing < area.cases)
    .sort((left, right) => right.cases - right.passing - (left.cases - left.passing) || left.area.localeCompare(right.area))
    .slice(0, limit);
}

function isArea(value: unknown): value is CompatArea {
  const area = value as Partial<CompatArea> | null;
  return typeof area?.area === "string" && typeof area.cases === "number" && typeof area.passing === "number";
}

export function isCompatScore(value: unknown): value is CompatScore {
  const score = value as Partial<CompatScore> | null;
  return (
    typeof score?.ref === "string" &&
    typeof score.goal === "number" &&
    typeof score.cases === "number" &&
    typeof score.passing === "number" &&
    Array.isArray(score.areas) &&
    score.areas.every(isArea)
  );
}

async function git(...args: string[]): Promise<void> {
  await run("git", args);
}

async function readCases(folder: string): Promise<CompatSource["files"]> {
  const names = await readdir(folder, { recursive: true });
  const paths = names.filter((name) => name.endsWith(".yaml"));
  return Promise.all(
    paths.map(async (path) => ({
      area: path.replace(/\.yaml$/, ""),
      text: await readFile(join(folder, path), "utf8"),
    })),
  );
}

export async function gitCheckout(ref: string, repository = `${REPOSITORY_URL}.git`): Promise<CompatSource> {
  const folder = await mkdtemp(join(tmpdir(), "lucash-compat-"));
  try {
    await git("clone", "-q", "--depth", "1", "--branch", ref, "--filter=blob:none", "--no-checkout", repository, folder);
    await git("-C", folder, "sparse-checkout", "set", "--no-cone", `/${SCRIPT_PATH}`, `/${CASES_PATH}/`);
    await git("-C", folder, "checkout", "-q");
    return {
      script: await readFile(join(folder, SCRIPT_PATH), "utf8"),
      files: await readCases(join(folder, CASES_PATH)),
    };
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
