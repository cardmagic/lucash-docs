# Agent guide for lucash-docs

This repo builds https://lucash.org, the site of lucash: a regular old bash shell with modern progressive typing. The source of lucash is https://github.com/cardmagic/lucash.

## Commands

| Command | What it does |
|---|---|
| `pnpm install` | Installs the dependencies. pnpm 11 comes from `packageManager`. |
| `pnpm dev` | Starts the dev server. |
| `pnpm build` | Builds the static site into `dist/`. |
| `pnpm check` | Runs `astro check`. It needs TypeScript 6. |
| `pnpm test` | Runs the vitest tests. |
| `pnpm run check:examples` | Runs `lsc` on each `bash` example in the docs. Set `LSC` to choose the `lsc` program. |
| `fnox exec -- pnpm run deploy` | Builds and deploys by hand. Workers Builds normally deploys. |

Before you say that work is done, run `pnpm test`, `pnpm check`, `pnpm build`, and `pnpm run check:examples`.

## Content rules

- Write all text in ASD-STE100 Simplified Technical English.
- Each lucash example must run on the newest commit of lucash `main`. Run it with `lucash` and `lsc` before you publish it.
- A docs example in a `bash` fence gets checked by `lsc`. Add `file=NAME` to the fence to give the example a file name, so that another example on the same page can import it. Add `lsc-errors` when the example must have type errors.
- Use `console` for terminal sessions and `sh` for commands that are not lucash code.
- Never type the current lucash version. The site reads each install source at build time and again in the browser:
  - `src/lib/homebrew.ts` reads the tag in the Homebrew formula (`cardmagic/homebrew-tap`, `Formula/lucash.rb`).
  - `src/lib/release.ts` reads the newest GitHub release and its archives.
  - `src/lib/commit.ts` reads the newest commit on `main`.
- A version that added a feature is a fixed fact, so you can type it. Put it in `since:` in the front matter of a docs page, or pass it to `VersionNote`. The note shows only while Homebrew installs an older version.
- Put each change that a reader can see under `## Unreleased` in `CHANGELOG.md`.

## Deploy

Cloudflare Workers Builds builds and deploys the Worker `lucash-docs` from this repo:

| Trigger | Branches | Build command | Deploy command |
|---|---|---|---|
| Deploy default branch | `main` | `pnpm run build` | `npx wrangler deploy` |
| Deploy non-production branches | each branch except `main` | `pnpm run build` | `npx wrangler versions upload` |

Both triggers use root `/` and build caching. A pull request gets a preview URL from the Cloudflare bot.

The domain is not in `wrangler.json`. OpenTofu in `cardmagic/cf-salt` owns it, in `tf/cloudflare/lucash_org.tf`: the Workers custom domain lucash.org, the redirect from www.lucash.org to the apex, and Always Use HTTPS. Do not add `routes` to `wrangler.json`.
