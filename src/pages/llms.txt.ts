import type { APIRoute } from "astro";
import { buildHomebrewVersion } from "../lib/build-homebrew";
import { buildRelease } from "../lib/build-release";
import { isOlder } from "../lib/version";
import { HOMEBREW_COMMAND, PACKAGES_SINCE, INSTALL_COMMAND, REPOSITORY_URL, SITE_URL, SPEC_URL } from "../lib/site";

const DOCS = [
  ["getting-started", "Getting started", "install lucash, lsc, lv, and lvx with Homebrew, a release archive, or cargo; run a script; and the vim package."],
  ["typed-functions", "Typed functions", "typed signatures, optional parameters, functions without parameters, rest parameters, return values, and their checks."],
  ["typed-variables", "Typed variables", "types on local, declare, typeset, and readonly, and the check of each later assignment."],
  ["contracts", "Contracts", "requires and ensures clauses, result and status, and how the runtime and lsc check them."],
  ["types", "Types", "type aliases, unions, object types, unknown, conversion of text, and narrowing in lsc."],
  ["data-and-blocks", "Data, loops, and blocks", "const, var, arrays, records, expressions, JSON and ${name@J}, methods, for … of, each blocks, and blocks on calls."],
  ["control-flow", "Control flow", "if and while with lucash expressions, one-line forms, and bash conditions."],
  ["modules", "Modules", "export, import, namespaces, imports for settings, imports in ~/.lucashrc, declaration files, and command declarations."],
  ["packages", "Packages", "gh: and git: imports, version ranges, needs, lucash.lock, lv and lvx, lv search, retract, lv lucash install, offline runs, the module proxy, and the checksum log."],
  ["levels", "Strict and strong files", "levels, the strict and strong rules, lucash.toml, flags, LUCASH_LEVEL, --posix-bash, and # lsc-expect-error."],
  ["lsc", "lsc, the type checker", "usage, help and version, exit status, CI, narrowing, and what lsc checks."],
];

export const GET: APIRoute = async () => {
  const release = await buildRelease();
  const homebrew = await buildHomebrewVersion();
  const homebrewVersion = homebrew ? ` ${homebrew}` : "";
  const homebrewLine = `- Install with Homebrew on macOS and Linux: ${HOMEBREW_COMMAND}. Homebrew installs the release binaries of lucash${homebrewVersion}, with four commands: lucash, lsc, lv, and lvx. lv and lvx are other names of the lucash binary.`;
  const packagesLine =
    homebrew === undefined || isOlder(homebrew, PACKAGES_SINCE)
      ? `\n- Lucash ${PACKAGES_SINCE} added packages, typed variables, and return values. Until Homebrew installs that version, get them with brew install --HEAD cardmagic/tap/lucash or with cargo.`
      : "";
  const releaseLine =
    release && release.archives.length > 0
      ? `\n- Or download the archive for your system from the newest release, ${release.tag}: ${release.url}. Each archive has lucash and lsc, and a .sha256 checksum file. Make lv and lvx as symlinks to lucash.`
      : "";
  const cargoLine = `- Or build the newest commit on main with cargo: rustup update stable, then ${INSTALL_COMMAND}. Then make lv and lvx as symlinks to lucash.`;
  const install = `${homebrewLine}${packagesLine}${releaseLine}\n${cargoLine}`;
  const docs = DOCS.map(([id, title, text]) => `- [${title}](${SITE_URL}/docs/${id}/): ${text}`).join("\n");
  const body = `# lucash

> Lucash is a regular old bash shell with modern gradual typing. Each bash script is a lucash script. A user adds types one step at a time, the same way TypeScript adds types to JavaScript. lsc, the lucash type checker, finds type errors before a script runs, and the runtime checks a declared type where outside data comes in.

Facts:

- Lucash is a shell, not a compiler. It does not compile to bash.
- Plain bash is valid lucash. New syntax starts only after a lucash keyword: var, const, type, a typed function, for (… of …), if (…), while (…), needs, import, or a name that var or const declared. lucash --posix-bash turns the keywords off.
- A typed function returns its standard output, the value that $(name args) gives. The return type boolean is the exit status.
- local, declare, typeset, and readonly can give a type to a bash variable, as in \`local count: number = 0\`. The runtime checks each later assignment, also from read, mapfile, and printf -v.
- A typed function can have a contract: requires and ensures clauses between its signature and the { of its body. The runtime checks each clause at each call, and a broken clause stops the script with status 2.
- Packages are git repositories with version tags. An import names one with gh:OWNER/REPO@RANGE or git:HOST/PATH@RANGE. lv manages the packages of a project and writes lucash.lock. needs checks a command before the first line runs. lv search finds packages on the module proxy. A package can retract a version in lucash.toml. lv lucash install VERSION installs a release as lucash-VERSION. gh: packages come through the module proxy at proxy.lucash.org, and the checksum log at sum.lucash.org checks the hash of each version.
- lsc is the type checker. It prints errors as file:line:column: error: message, and exits with status 0 (no errors), 1 (errors), or 2 (a command line that is not valid).
- Levels: off, basic (the default), strict, and strong. A line \`# typed: strict\` or \`# typed: strong\` sets the level of a file. At strict and strong, lucash runs no line of a file with a type error and exits with status 2.
${install}
- The license is MIT. The source is at ${REPOSITORY_URL}.

## Docs

${docs}

## Source

- [Language spec (draft)](${SPEC_URL})
- [README](${REPOSITORY_URL}/blob/main/README.md)
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
