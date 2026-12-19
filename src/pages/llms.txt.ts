import type { APIRoute } from "astro";
import { buildHomebrewVersion } from "../lib/build-homebrew";
import { buildRelease } from "../lib/build-release";
import { isOlder } from "../lib/version";
import { CONTRACTS_SINCE, HOMEBREW_COMMAND, INSTALL_COMMAND, REPOSITORY_URL, SITE_URL, SPEC_URL } from "../lib/site";

const DOCS = [
  ["getting-started", "Getting started", "install lucash and lsc, run a script, and the vim package."],
  ["typed-functions", "Typed functions", "typed signatures, functions without parameters, rest parameters, and their checks."],
  ["contracts", "Contracts", "requires and ensures clauses, and how the runtime and lsc check them."],
  ["data-and-blocks", "Data, loops, and blocks", "const, var, arrays, records, expressions and operators, for … of, each blocks, and do blocks."],
  ["modules", "Modules", "export, import, namespaces, imports for settings, imports in ~/.lucashrc, and declaration files."],
  ["levels", "Strict and strong files", "levels, lucash.toml, flags, LUCASH_LEVEL, and # lsc-expect-error."],
  ["lsc", "lsc, the type checker", "usage, exit status, and CI."],
];

export const GET: APIRoute = async () => {
  const release = await buildRelease();
  const homebrew = await buildHomebrewVersion();
  const homebrewLine = homebrew
    ? `- Install with Homebrew on macOS and Linux: ${HOMEBREW_COMMAND}. Homebrew builds lucash ${homebrew} and lsc from source.`
    : `- Install with Homebrew on macOS and Linux: ${HOMEBREW_COMMAND}. Homebrew builds lucash and lsc from source.`;
  const contractsLine =
    homebrew === undefined || isOlder(homebrew, CONTRACTS_SINCE)
      ? `\n- Lucash ${CONTRACTS_SINCE} added contracts and the comparison operators. Until Homebrew installs that version, get them with brew install --HEAD cardmagic/tap/lucash or with cargo.`
      : "";
  const cargoLine = `- Or build the newest commit on main with cargo: rustup update stable, then ${INSTALL_COMMAND}`;
  const releaseLine =
    release && release.archives.length > 0
      ? `\n- Or download an archive of lucash and lsc from the newest release, ${release.tag}: ${release.url}`
      : "";
  const install = `${homebrewLine}${contractsLine}\n${cargoLine}${releaseLine}`;
  const docs = DOCS.map(([id, title, text]) => `- [${title}](${SITE_URL}/docs/${id}/): ${text}`).join("\n");
  const body = `# lucash

> Lucash is a regular old bash shell with modern progressive typing. Each bash script is a lucash script. A user adds types one step at a time, the same way TypeScript adds types to JavaScript. lsc, the lucash type checker, finds type errors before a script runs, and the runtime checks a declared type where outside data comes in.

Facts:

- Lucash is a shell, not a compiler. It does not compile to bash.
- Plain bash is valid lucash. New syntax starts only after a lucash keyword: var, const, type, a typed function, for (… of …), or a name that var or const declared.
- A typed function can have a contract: requires and ensures clauses between its signature and the { of its body. The runtime checks each clause at each call, and a broken clause stops the script with status 2.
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
