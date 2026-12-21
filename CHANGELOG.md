# Changelog

## Unreleased

<<<<<<< HEAD
- The agent prompt now asks where to put the lucash rules, as a multiple-choice question: in the global instructions file of the agent (the default), or only in the current directory. Before, it always wrote to the instructions file of the project.
=======
- Expand the FAQ "Is lucash safe to give to an agent?" with the safety layers behind "Provably Safe": the strong gate of `lsc`, `lsc --verify` with Z3, runtime contracts, package hashes, and `lsc --level` on an existing `.sh` file. The Guardrails for agents page lists each layer. The home page, that page, and llms.txt say that lucash checks the script, not what each command does, so run agents in a sandbox too.
>>>>>>> 803c172 (feat: expand the agent-safety FAQ with the Provably Safe layers)
- Move the lanoda package example from the home page to the top of the Packages docs page, as "Try a real package". The two panels stack there, because the docs column is narrower.
- Replace "Add types one step at a time" on the home page with "Set up your agent in one prompt": a prompt with a Copy button that a person pastes into any coding agent. The agent installs lucash and adds rules for strong `.lsh` scripts, contracts, `needs`, `lsc`, and `lsc --verify` to the project. The hero button "Set up your agent" goes there. Getting started and the contracts page already have the typing steps. llms.txt includes the prompt.
- Leave the note about `--HEAD` out of the HTML when Homebrew already installs the version that added the feature. The note still shows while Homebrew installs an older version.
- Frame the Script view of the playground in the hero, in place of the shell. It opens with the agent example and its four problems, and Run runs it. The static copy of the same example lower on the page goes away. The fallback of the frame is that example as static code.
- Cut the home page from about 3,200 words of text to about 650. It keeps the hero, one example of agent mistakes that lucash catches, four typing steps, packages, install, the compatibility score, and four questions. The guardrail table and the security examples move to a new docs page, Guardrails for agents. The feature cards and the comparison table go away.
- Rebrand the site as "Lucash: Provably Safe Bash for Agents". The case for lucash is automated guardrails against AI hallucinations in the bash that agents run, the same role that tsc has for TypeScript. A new example shows four agent mistakes that stop a file before its first line, and a table lists what the guardrails catch today and what they do not catch yet. The hero, the page title, the description, and llms.txt use the new brand. A new section, "Why lucash", explains the security case for agents with two examples from lucash 0.6.0: a strong file with a destructive call, and a file with an injected value. In each, no line runs. The section also says what "provably safe" means, and what lucash does not prove. A new FAQ entry answers "Is lucash safe to give to an agent?".
- Show `lsc --verify` from lucash 0.6.0 as a key feature. A link at the top of the hero goes to a new section, "Prove contracts before the run". That section shows a counterexample at a call, the fix, and the proof. It also compares the checks of lsc, lsc --verify, and the runtime. The feature cards, the FAQ, and llms.txt name it too. The contracts page explains the proofs and their limits, and the lsc page has the new usage line and exit status.
- Follow lucash 0.6.0 in the docs: lsc checks literal calls of imported functions, a declaration file can declare contracts, and lucash checks each `ensures` clause before `exit` or a stop by `set -e`.
- Replace the made-up package `gh:acme/retry` on the home page with lanoda (`gh:lucash-org/lanoda`), a Lean 4 proof checker in lucash. The script gets a real Lean 4 proof that uses `Quot.sound` with curl, and checks it. lucash.org serves a copy of the export from lanoda at `/audit-quotientSound.ndjson`, so that the curl command is short. The site reads the version of lanoda from the module proxy at build time, and from GitHub in the browser.
- Use lucash-org/lucash for release downloads, documentation links, and build attestations. Keep the exact signed attestation of v0.5.0 valid after the repository move.
- List only the archives for macOS and Linux in the install table. Name the WebAssembly archive for WASI in its own line, because it does not install on a system.
- Add Google Analytics 4 to each page, in the property "lucash.org". play.lucash.org uses the same web stream.
- Put an interactive lucash shell from https://play.lucash.org in the hero of the home page, in place of the sample code. The sample code shows when the browser cannot run the shell. Add Playground to the top nav, and a link under the shell that opens the full playground. Remove `$ lucash script.lsh` above the tagline.
- The install script checks the build attestation of the archive when `gh` is logged in, for releases after v0.4.0. `--require-attestation` stops the install when the script cannot check it.
- Add the install script at https://lucash.org/install.sh. It reads the newest release one time, checks the SHA-256 hash of the archive, runs each binary one time, and only then installs `lucash`, `lsc`, `lv`, and `lvx`.
- Show the bash compatibility score on the home page: the goal of 95%, the score of the newest release, and the areas with the most cases that do not pass yet. Remove the text that said that each bash script runs unchanged.
- Make the manual archive steps stop at the first error, with the archive and the checksum file from the same release.
- Rewrite the quickstart: a bash deploy script, a bad port that `lsc` finds, and the fixed script.
- Use the last known release and score from lucash.org when GitHub fails at build time. Never say that lucash has no release.
- Show the note about `--HEAD` only when Homebrew is known to install an older version. Move `--HEAD` to the install from source.
- Give each example script a name that ends in `.lsh`, and show the name in a comment in the script, so that readers know which file a command runs. The example check reads the name from the comment.
- Document expressions and `${name@J}`, types and narrowing in `lsc`, blocks on calls, `if` and `while`, `needs`, command declarations in `.d.lsh`, `lv search`, `retract`, `lv lucash install`, and `--posix-bash`.
- Add a types page and a control-flow page.
- Correct the notes that the runtime checks only `number` parameters, that a `number` refuses space around the text, and that lucash has only `filter`, `startsWith`, and `each`.
- Let a wide docs table scroll sideways on a small screen.
- Use gradual typing in the tagline and related text.
- Add a page for typed variables (`local`, `declare`, `typeset`, and `readonly` with a type), and a page for packages (`gh:` and `git:` imports, `lv`, `lvx`, `lucash.lock`, the module proxy, and the checksum log).
- Show return values of typed functions, `result` for each return type in contracts, `$( … )` in lucash strings, the new strict rules, and `lsc --help` and `lsc --version`.
- Install: Homebrew installs release binaries and four commands. Add the archive steps with the latest-release URLs and the checksum check, and the `lv` and `lvx` symlinks for archive and cargo installs.
- Read the version from the release URLs in the Homebrew formula, and match the checksum files of the releases (`lucash-TARGET.sha256`).
- The example check fills a temporary package cache from `scripts/example-packages`, so that examples that import a package get a check.
- Add a contracts page for `requires` and `ensures`, and a contracts step on the home page.
- Show functions without parameters, rest parameters, names with a hyphen, expressions with operators, and the new import forms.
- Show the newest lucash release and its archives when a GitHub release has archives.
- Put the Homebrew install first, with the version that the formula installs. Remove the text that said that lucash has no release.
- Show a note on contracts while Homebrew installs a version older than the one that added them.
- Show `rustup update stable` before the install from source, and the vim package.
- Make `llms.txt` at build time, so that its install facts follow the release state.
- Show "A real shell, not a compiler" under the tagline.
- Change the tagline to "A regular old bash shell with modern progressive typing."
- Add the lucash.org site: a landing page and six docs pages (getting started, typed functions, data and blocks, modules, levels, and lsc).
- Show the newest commit of lucash `main` instead of a version number.
- Check each docs example with `lsc` (`pnpm run check:examples`).
