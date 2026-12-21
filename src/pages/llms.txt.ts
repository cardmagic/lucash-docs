import type { APIRoute } from "astro";
import { buildCompat } from "../lib/build-compat";
import { buildHomebrewVersion } from "../lib/build-homebrew";
import { buildRelease } from "../lib/build-release";
import { compatText } from "../lib/compat";
import { AGENT_PROMPT } from "../lib/agent-prompt";
import { nativeArchives, wasiArchive } from "../lib/release";
import { showsVersionNote } from "../lib/version";
import {
  HOMEBREW_COMMAND,
  HOMEBREW_HEAD_COMMAND,
  INSTALL_COMMAND,
  INSTALL_SCRIPT_COMMAND,
  PACKAGES_SINCE,
  PLAYGROUND_URL,
  REPOSITORY_URL,
  SITE_URL,
  SPEC_URL,
} from "../lib/site";

const DOCS = [
  ["agents", "Guardrails for agents", "what lucash catches in the bash that an agent writes, before the run, with proofs, and during the run; the safety layers behind provably safe; and what it does not catch."],
  ["getting-started", "Getting started", "install lucash, lsc, lv, and lvx with Homebrew, the install script, a release archive, or cargo; add types to a bash deploy script; check it with lsc; and the vim package."],
  ["typed-functions", "Typed functions", "typed signatures, optional parameters, functions without parameters, rest parameters, return values, and their checks."],
  ["typed-variables", "Typed variables", "types on local, declare, typeset, and readonly, and the check of each later assignment."],
  ["contracts", "Contracts", "requires and ensures clauses, result and status, how the runtime and lsc check them, and proofs with lsc --verify and Z3."],
  ["types", "Types", "type aliases, unions, object types, unknown, conversion of text, and narrowing in lsc."],
  ["data-and-blocks", "Data, loops, and blocks", "const, var, arrays, records, expressions, JSON and ${name@J}, methods, for … of, each blocks, and blocks on calls."],
  ["control-flow", "Control flow", "if and while with lucash expressions, one-line forms, and bash conditions."],
  ["modules", "Modules", "export, import, namespaces, imports for settings, imports in ~/.lucashrc, declaration files, and command declarations."],
  ["packages", "Packages", "gh: and git: imports, version ranges, needs, lucash.lock, lv and lvx, lv search, retract, lv lucash install, offline runs, the module proxy, and the checksum log."],
  ["levels", "Strict and strong files", "levels, the strict and strong rules, lucash.toml, flags, LUCASH_LEVEL, --posix-bash, and # lsc-expect-error."],
  ["lsc", "lsc, the type checker", "usage, help and version, exit status, lsc --verify, CI, narrowing, and what lsc checks."],
];

export const GET: APIRoute = async () => {
  const release = await buildRelease();
  const homebrew = await buildHomebrewVersion();
  const compat = await buildCompat();
  const homebrewVersion = homebrew ? ` ${homebrew}` : "";
  const homebrewLine = `- Install with Homebrew on macOS and Linux: ${HOMEBREW_COMMAND}. Homebrew installs the release binaries of lucash${homebrewVersion}, with four commands: lucash, lsc, lv, and lvx. lv and lvx are other names of the lucash binary.`;
  const packagesLine = showsVersionNote(homebrew, PACKAGES_SINCE)
    ? `\n- Lucash ${PACKAGES_SINCE} added packages, typed variables, and return values. Until Homebrew installs that version, get them with ${HOMEBREW_HEAD_COMMAND} or with cargo.`
    : "";
  const scriptLine = `\n- Or run the install script on macOS and Linux: ${INSTALL_SCRIPT_COMMAND}. It installs the newest release in ~/.local/bin after it checks the SHA-256 hash of the archive, and the build attestation when gh is logged in. Pass options after sh -s --, such as --version VERSION, --dir FOLDER, or --require-attestation.`;
  const wasi = release ? wasiArchive(release.archives) : undefined;
  const wasiText = wasi ? ` The release also has ${wasi.name}, with lucash.wasm and lsc.wasm for a WASI runtime, such as wasmtime.` : "";
  const releaseLine =
    release && nativeArchives(release.archives).length > 0
      ? `\n- Or download the archive for your system from the newest release, ${release.tag}: ${release.url}. Each archive has lucash and lsc, and a .sha256 checksum file. Check the hash before you extract the archive. Make lv and lvx as symlinks to lucash.${wasiText}`
      : "";
  const cargoLine = `- Or build the newest commit on main with cargo: rustup update stable, then ${INSTALL_COMMAND}. Then make lv and lvx as symlinks to lucash.`;
  const install = `${homebrewLine}${packagesLine}${scriptLine}${releaseLine}\n${cargoLine}`;
  const compatLine = compat
    ? `- Bash compatibility is not complete yet. ${compatText(compat)} Each case runs a script in real bash and in lucash and compares the output, the error output, and the exit status. The score of each area is at ${SITE_URL}/#compatibility.`
    : `- Bash compatibility is not complete yet. Each case of the bash test suite runs a script in real bash and in lucash and compares the results.`;
  const docs = DOCS.map(([id, title, text]) => `- [${title}](${SITE_URL}/docs/${id}/): ${text}`).join("\n");
  const body = `# lucash

> Lucash: Provably Safe Bash for Agents. Lucash is a bash shell with types and contracts, and an automated guardrail against AI hallucinations in the shell. A user or an agent starts from a bash script and adds types one step at a time, the same way TypeScript adds types to JavaScript. lsc, the lucash type checker, finds type errors before a script runs, lsc --verify proves contracts with Z3, and the runtime checks a declared type where outside data comes in.

Facts:

- Lucash is a shell, not a compiler. It does not compile to bash.
- Guardrails against AI hallucinations: lsc reads a script before it runs, the same way tsc reads TypeScript. Before the first line, it catches a literal value of the wrong type for a typed parameter or variable, a call with literal arguments that breaks a contract, and in a strong file eval, source, a word that can split, and a command name from a variable. During the run, the runtime catches a method or an export that does not exist and a bad value from outside, at that line. Not caught yet: a misspelled variable name, an extra argument, and a flag that an external command does not have.
- For agents: in a strong file (# typed: strong), lucash runs the lsc checks first and runs no line until they pass. A # lsc-expect-error comment allows the errors on its next line, so look for it in agent code; the runtime still checks each contract. lsc refuses eval, source, an unquoted expansion that can split into words, a command name from an expansion, and a call with literal arguments that breaks a contract. The runtime checks each contract at each call, also with values from outside. lsc uses rules and Z3, not a language model, so no prompt can change its result.
- What "provably safe" means: a strong file needs types and refuses eval, source, namerefs, indirect names, and unquoted expansions that can split. lucash runs no line of a strict or strong file with a type error, unless a # lsc-expect-error comment lets the next line through. lsc --verify proves contracts in the part of lucash that Z3 models (booleans, numbers, some string methods, local values, if branches), with exact reals, and prints a counterexample when a clause can fail. The proof does not model rounding or overflow when the script runs. The runtime checks requires before a function body and ensures on return, and stops with status 2 if a value breaks a contract. lucash.lock pins each package by the sha256 hash of its regular files. By default, sum.lucash.org checks each public gh: package that enters the cache, unless LUCASH_SUMDB is off. proxy.lucash.org keeps each cached version. lsc --level can check an existing .sh file. It does not prove what a command does: rm -rf "$dir" is valid lucash. Run agents in a sandbox too, such as a container.
${compatLine}
- Plain bash is valid lucash syntax. New syntax starts only after a lucash keyword: var, const, type, a typed function, for (… of …), if (…), while (…), needs, import, or a name that var or const declared. lucash --posix-bash turns the keywords off.
- A typed function returns its standard output, the value that $(name args) gives. The return type boolean is the exit status.
- local, declare, typeset, and readonly can give a type to a bash variable, as in \`local count: number = 0\`. The runtime checks each later assignment, also from read, mapfile, and printf -v.
- A typed function can have a contract: requires and ensures clauses between its signature and the { of its body. The runtime checks each clause at each call, and a broken clause stops the script with status 2.
- lsc --verify FILE proves the contracts of a strong file with the Z3 solver (z3 on PATH) before the run. For each function, it assumes the requires clauses and looks for values that make an ensures clause false. At each call, it checks the requires clauses of the function, also through imports. A counterexample gives the values that break a clause, and lsc exits with status 1. A clause outside the proof model stays a runtime check.
- Packages are git repositories with version tags. An import names one with gh:OWNER/REPO@RANGE or git:HOST/PATH@RANGE. lv manages the packages of a project and writes lucash.lock. needs checks a command before the first line runs. lv search finds packages on the module proxy. A package can retract a version in lucash.toml. lv lucash install VERSION installs a release as lucash-VERSION. gh: packages come through the module proxy at proxy.lucash.org, and the checksum log at sum.lucash.org checks the hash of each version.
- lsc is the type checker. It prints errors as file:line:column: error: message, and exits with status 0 (no errors), 1 (errors), or 2 (a command line that is not valid).
- Levels: off, basic (the default), strict, and strong. A line \`# typed: strict\` or \`# typed: strong\` sets the level of a file. At strict and strong, lucash runs no line of a file with a type error and exits with status 2.
${install}
- Try lucash in a browser at ${PLAYGROUND_URL}. It runs lucash and lsc as WebAssembly, with a Shell tab and a Script tab that checks a script with lsc.
- The license is MIT. The source is at ${REPOSITORY_URL}.

## Set up an agent

A person can paste this prompt into a coding agent:

${AGENT_PROMPT}

## Docs

${docs}

## Source

- [Language spec (draft)](${SPEC_URL})
- [README](${REPOSITORY_URL}/blob/main/README.md)
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
