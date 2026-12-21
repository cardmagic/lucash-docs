const PACKAGE = "lucash-org/lanoda";
const SPECIFIER = `gh:${PACKAGE}@^0`;
const PROXY_LIST_URL = `https://proxy.lucash.org/gh/${PACKAGE}/@v/list`;
const TAGS_URL = `https://api.github.com/repos/${PACKAGE}/tags?per_page=100`;
const FIXTURE = "fixtures/audit-quotientSound.ndjson";
const VERSION_TAG = /^v?(\d+)\.(\d+)\.(\d+)$/;

type Parts = [number, number, number];

function versionParts(tag: string): Parts | undefined {
  const match = VERSION_TAG.exec(tag.trim());
  if (!match) return undefined;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function isHigher(left: Parts, right: Parts): boolean {
  const index = left.findIndex((part, position) => part !== right[position]);
  return index !== -1 && left[index] > right[index];
}

/** The highest version of one major version in a list of tags, such as v0.1.0 or 0.1.0. */
export function highestVersion(tags: string[], range: { major: number }): string | undefined {
  let highest: Parts | undefined;
  for (const tag of tags) {
    const parts = versionParts(tag);
    if (!parts || parts[0] !== range.major) continue;
    if (!highest || isHigher(parts, highest)) highest = parts;
  }
  return highest?.join(".");
}

async function get(url: string, fetcher: typeof fetch, init?: RequestInit): Promise<Response | undefined> {
  let response: Response;
  try {
    response = init === undefined ? await fetcher(url) : await fetcher(url, init);
  } catch (error) {
    console.warn(`lanoda version: the request failed: ${String(error)}`);
    return undefined;
  }
  if (response.ok) return response;
  const reason =
    response.headers.get("x-ratelimit-remaining") === "0"
      ? "the GitHub rate limit stopped the request"
      : `${url} answered HTTP ${response.status}`;
  console.warn(`lanoda version: ${reason}`);
  return undefined;
}

/** The version of lanoda that `lv add` takes, from the module proxy. The proxy sends no CORS headers. */
export async function proxyVersion(fetcher: typeof fetch = fetch): Promise<string | undefined> {
  const response = await get(PROXY_LIST_URL, fetcher);
  if (!response) return undefined;
  return highestVersion((await response.text()).split("\n"), { major: 0 });
}

/** The same version from the tags on GitHub, for the browser. */
export async function tagVersion(fetcher: typeof fetch = fetch): Promise<string | undefined> {
  const response = await get(TAGS_URL, fetcher, { headers: { Accept: "application/vnd.github+json" } });
  if (!response) return undefined;
  const tags = (await response.json()) as { name: string }[];
  return highestVersion(
    tags.map((tag) => tag.name),
    { major: 0 },
  );
}

export async function buildPackageVersion(fetcher: typeof fetch = fetch): Promise<string | undefined> {
  return (await proxyVersion(fetcher)) ?? (await tagVersion(fetcher));
}

export const packageScript = `#!/usr/bin/env lucash
# check-quot.lsh
import { lanoda } from "${SPECIFIER}"

# quotientSound.ndjson is the Lean 4 export of this proof:
#   theorem quotientSound.{u} {α : Sort u} {r : α → α → Prop}
#       {a b : α} (h : r a b) : Quot.mk r a = Quot.mk r b :=
#     Quot.sound h
lanoda quotientSound.ndjson`;

function addedLine(version: string): string {
  return `added lanoda = "${SPECIFIER}" (${version})`;
}

function ref(version: string | undefined): string {
  return version === undefined ? "main" : `v${version}`;
}

function rawFixtureUrl(version: string | undefined): string {
  return `https://raw.githubusercontent.com/${PACKAGE}/${ref(version)}/${FIXTURE}`;
}

export function packageCommands(version: string | undefined): string {
  return [
    `$ curl -fsSL -o quotientSound.ndjson ${rawFixtureUrl(version)}`,
    `$ lv add ${SPECIFIER}`,
    ...(version === undefined ? [] : [addedLine(version)]),
    "$ lv sync",
    "synced 2 packages",
    "$ lucash --offline check-quot.lsh",
    "Assumption: Quot.sound (type 101)",
    "Checked 1 theorem(s), 1 axiom assumption(s)",
    `$ lvx ${SPECIFIER} --verbose quotientSound.ndjson`,
    "Assumption: Quot.sound (type 101)",
    "Checked axiom Quot.sound",
    "Checked thm quotientSound",
    "Checked 1 theorem(s), 1 axiom assumption(s)",
  ].join("\n");
}

/** The Lean 4 export that the example checks, at the tag that `lv add` takes. */
export function fixtureUrl(version: string | undefined): string {
  return `https://github.com/${PACKAGE}/blob/${ref(version)}/${FIXTURE}`;
}

export function refreshVersion(text: string, old: string, version: string): string {
  return text.replaceAll(`(${old})`, `(${version})`).replaceAll(`/v${old}/`, `/v${version}/`);
}
