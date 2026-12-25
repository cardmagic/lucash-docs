# Agent guide for lucash-docs

This repo builds https://lucash.org, the site of Lucash, a Bash shell with gradual typing. The source of Lucash is https://github.com/lucash-org/lucash.

## Commands

| Command | What it does |
|---|---|
| `pnpm install` | Installs the dependencies. pnpm 11 comes from `packageManager`. |
| `pnpm dev` | Starts the dev server. |
| `pnpm build` | Builds the static site into `dist/`. |
| `pnpm check` | Runs `astro check`. It needs TypeScript 6. |
| `pnpm test` | Runs the vitest tests, also the tests of `public/install.sh`. |
| `pnpm run check:examples` | Runs `lsc` on each `bash` example in the docs. Set `LSC` to choose the `lsc` program. `LUCASH` defaults to the `lucash` next to it. |
| `fnox exec -- pnpm run deploy` | Builds and deploys by hand. Workers Builds deploys each push to `main`. |

Before you say that work is done, run `pnpm test`, `pnpm check`, `pnpm build`, and `pnpm run check:examples`.

An example that imports a package needs the package in a cache, because `lsc` never uses the network. Put the files of the package in `scripts/example-packages/HOST/OWNER/REPO@VERSION/`. The example check makes a git repository with the tag `vVERSION` from each folder, and `lucash` fetches each one into a temporary cache through `LUCASH_GIT_MIRROR`. The check does not use the proxy, the checksum log, or your own cache.

The example check compares only the exit status of `lsc`. Before you change a `console` block, run its command with the `lucash` and `lsc` of the newest release, and copy the output.

## Content rules

- Write all text in ASD-STE100 Simplified Technical English.
- Each lucash example must run on the newest commit of lucash `main`. Run it with `lucash` and `lsc` before you publish it.
- A docs example in a `bash` fence gets checked by `lsc`. Add `lsc-errors` to the fence when the example must have type errors.
- A whole file gets a comment line with its name, such as `# check-hosts.lsh`. The comment goes on line 1, after the shebang, or after a `# typed:` line, because `# typed:` must be on line 1 or 2. Readers see the name, and the example check uses it as the file name, so that a command or an import on the same page can name the file. Script names end in `.lsh`.
- The comment moves the other lines down by one, so copy the line numbers of a `console` block from a real run.
- Use `console` for terminal sessions and `sh` for commands that are not lucash code.
- Never type the current lucash version or the bash compatibility score. The site reads each install source at build time and again in the browser:
  - `src/lib/homebrew.ts` reads the tag in the Homebrew formula (`cardmagic/homebrew-tap`, `Formula/lucash.rb`).
  - `src/lib/release.ts` reads the newest GitHub release and its archives.
  - `src/lib/commit.ts` reads the newest commit on `main`.
- `src/lib/compat.ts` reads the bash compatibility score at build time only. It makes a sparse clone of the tag of the newest release (`main` when no release is known), with `scripts/lucash/compat.sh` and `brush-shell/tests/cases/compat`. It reads the goal from `goal_percent` in `compat.sh`, and it counts the cases with the patterns of `compat.sh`. If `compat.sh` changes its patterns, change `compat.ts` too, so that the site shows the same number as `just compat-score`.
- When GitHub fails at build time, the build uses the last known value: the release from `https://lucash.org/release.json`, and the score from `https://lucash.org/compat.json`. Each build writes both files. A build never says that lucash has no release.
- The package example on the Packages docs page (front matter `example: package`, rendered by `src/pages/docs/[...slug].astro`; moved off the home page on 2026-12-21, user request) uses the real package lanoda (`gh:lucash-org/lanoda`), a Lean 4 proof checker in lucash. `src/lib/package-example.ts` reads the version of lanoda from the module proxy at build time, because `lv add` reads the proxy. The browser reads the tags on GitHub, because the proxy sends no CORS headers. `public/audit-quotientSound.ndjson` is a copy of `fixtures/audit-quotientSound.ndjson` from lanoda v0.1.0, so that the curl command is short. Keep the copy the same as the file in lanoda. The example check does not read the home page. Before you change the example, run it with the release binaries and copy the output.
- `src/pages/lanoda.astro` is the home page of lanoda. It has its own layout and colors, and it does not use `BaseLayout.astro`. The two verdicts under the proof tree are recorded output of `bin/lanoda.lsh`. The numbers come from `docs/compiled-kernel.md` in lanoda. Keep the text that says who wrote the proof, and keep the limits.
- The `lsc --verify` examples on the contracts page need `z3` on `PATH`. `check:examples` runs only plain `lsc`, so run `lsc --verify` by hand with the `lsc` of the newest release, and copy the output.
- The primary button on the home page opens the Shell tab at https://play.lucash.org/#shell. The second button links to the agent prompt (`src/lib/agent-prompt.ts`). A person can paste it into any coding agent. Keep `AGENT_PROMPT` short (a test limits it to 7 lines): it installs lucash, asks where the rules go, and gets `AGENT_RULES` from `/agent-rules.md` with `curl`, because a fetch tool of an agent can summarize a page and lose the template. Put each rule in `AGENT_RULES`. The user's global `~/.claude/CLAUDE.md` and `~/.codex/AGENTS.md` hold the same rules, so change them together. It names only commands and flags of the newest release; tests check the flags of `lsc` and `lucash`. `lsc` has no `--strong` flag (use `lsc --level strong` or `# typed: strong`). Add a feature such as `lsc --audit` or Wasm extensions only after a release has it. llms.txt includes the same prompt.
- Never say that each bash script runs unchanged. Bash compatibility is not complete. Link to the score at `/#compatibility`.
- The headline is "Lucash: Gradual typing for Bash" (`TAGLINE` in `src/lib/site.ts`), with no period. Lead with adding types one function at a time. Show how this helps people check scripts that agents write. Support each safety claim with the specific check that enforces it, such as the strong gate, `lsc --verify` with Z3, or the runtime. Keep the limits line on the home page, and the full list on `/docs/agents/`. A contract limits values. It cannot make a command safe. Leave out features that are only in an open pull request until a release has them.
- Keep the home page short and plain (user request, 2026-12-21: the page was "way too wordy" and read as AI slop). Give each idea one example or one sentence, and put detail in the docs.
- The agent examples on the home page (`src/lib/agent-example.ts`) and on `/docs/agents/` run destructive commands if the gate fails. Run them by hand with stub `find` and `git` programs first on `PATH`, and copy the output.
- A version that added a feature is a fixed fact, so you can type it. Put it in `since:` in the front matter of a docs page, or pass it to `VersionNote`. The note shows only while Homebrew installs an older version. When the Homebrew version is not known, the note stays hidden, so that the site does not send users to `--HEAD` for a feature that a release has.
- Homebrew comes first in each install list. `--HEAD` and cargo go under "From source", because they build `main`.

## The script in the hero

The hero of the home page frames https://play.lucash.org/embed: the Script view of the playground with the agent example, the Problems list, and a Run button (user request, 2026-12-21: the errors that lsc finds show the value better than the shell). The playground is the Worker `lucash-play`, from `static-sites/lucash-play` in the cf-services repo.

- The embed page sends `Cross-Origin-Resource-Policy: same-site` and `frame-ancestors https://lucash.org`, so only lucash.org can frame it.
- The Script view needs no `SharedArrayBuffer`, so the embed works without cross-origin isolation. `public/_headers` still sends `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` on `/`, from the time of the shell embed. Because of `require-corp`, each image, script, style, or font of the home page must come from lucash.org, or come with CORS or a `Cross-Origin-Resource-Policy` header.
- The embed page tells its state, `ready`, with `postMessage`. `src/lib/embed.ts` reads it. If no state comes 15 seconds after the frame shows, `PlaygroundEmbed.astro` shows its slot, the static agent example, in place of the frame.
- A change to the embed messages must go to both repos.

## The install script

`public/install.sh` is served at https://lucash.org/install.sh. Users run it as `curl --proto '=https' --tlsv1.2 -fsSL https://lucash.org/install.sh | sh`.

- It is POSIX sh. `tests/install-script.test.ts` runs it with `sh`, `dash`, and `bash`, with a stub `curl` and a stub `uname`, so the tests use no network. The tests also run `shellcheck` when it is installed.
- It reads the newest release one time, so that the archive and the checksum file come from the same release.
- It checks the SHA-256 hash, then runs `lucash --version` and `lsc --version` from the archive, before it changes a file in the install folder. A rename puts each binary in place.
- When `gh` is logged in, it checks the build attestation with `gh attestation verify`, for the signer workflow `lucash-org/lucash/.github/workflows/lucash-release.yml` and the source ref `refs/tags/TAG` or, for a rebuild, `refs/heads/main`. For the historical release v0.5.0, the script can verify the attestation from the former owner only: it checks the exact release tag and commit, signer workflow, and immutable repository and owner IDs in the certificate. A failed check stops the install. `--require-attestation` also stops when `gh` is missing or not logged in. `LAST_UNATTESTED` names the newest release without an attestation, because the release workflow attests only releases after it.
- The targets in `detect_target` must match the matrix of `.github/workflows/lucash-release.yml` in the lucash repo. When the release workflow adds a target, add it to the script and to its tests.
- After a change, also run the script for real into a scratch folder: `sh public/install.sh --dir "$(mktemp -d)"`.
- Put each change that a reader can see under `## Unreleased` in `CHANGELOG.md`.

## Deploy

Cloudflare Workers Builds builds and deploys the Worker `lucash-docs` from `main`:

| Setting | Value |
|---|---|
| Branch | `main`. Other branches do not build. |
| Build command | `pnpm run build` |
| Deploy command | `npx wrangler deploy` |
| Root | `/`, with build caching |
| Build token | The account build token, the same as classifier-docs |

The build makes a sparse clone of `lucash-org/lucash` for the bash compatibility score, so it needs access to GitHub.

The deploy hook "lucash release" also builds `main`. The `rebuild-site` job of the lucash release workflow posts to it, through the secret `LUCASH_DOCS_DEPLOY_HOOK` of `lucash-org/lucash`, so that a new release shows on the site. The hook URL is a credential. If it leaks, delete the hook in the dashboard (Worker > Settings > Builds > Deploy Hooks), make a new one, and set the secret again.

`fnox exec -- pnpm run deploy` still deploys by hand.

The domain is not in `wrangler.json`. OpenTofu in `cardmagic/cf-salt` owns it, in `tf/cloudflare/lucash_org.tf`: the Workers custom domain lucash.org, the redirect from www.lucash.org to the apex, and Always Use HTTPS. Do not add `routes` to `wrangler.json`.

## Analytics

Each page loads Google Analytics 4, the same way as rubyclassifier.com: `gtag.js` and an inline script in `BaseLayout.astro`.

- The property is "lucash.org" (property 571120240) in the Google Analytics account "Craftsman Founder". Its one web stream, "lucash.org", has the measurement ID in `src/lib/analytics.ts`.
- play.lucash.org sends to the same stream, so one report shows both hosts. Use the hostname dimension to tell them apart. The embed page in the hero sends nothing, so a visit to the home page does not count as a playground visit.
- `gtag.js` and the collect endpoint send `Cross-Origin-Resource-Policy: cross-origin`, so the isolated home page can load them.

