---
title: Packages
description: "Import code from a git repository with gh: and git:, lock the versions of a project, and run commands of packages with lv and lvx."
order: 9
since: "0.3.0"
example: package
---

Find packages at [pkg.lucash.org](https://pkg.lucash.org). Each page shows the README, the exports, the versions, the license, and the checksum status of a package.

## Import a package

A package is a git repository with version tags, such as `v1.4.0`. An import names a package with `gh:` for GitHub or `git:` for each other git host, and a version range:

```bash
#!/usr/bin/env lucash
# deploy-all.lsh
import { retry } from "gh:acme/retry@^1"

retry 3 ./deploy.sh web1
```

The first run fetches the highest tag that matches the range and keeps it in the cache, `~/.cache/lucash`. Later runs use the cache, so they need no network. A package is a [module](/docs/modules/), so it keeps its own names.

| Specifier | Source |
|---|---|
| `./path`, `../path` | A file, relative to the importing file |
| `gh:OWNER/REPO@RANGE` | The repository `https://github.com/OWNER/REPO`, through the module proxy |
| `git:HOST/PATH@RANGE` | The repository `https://HOST/PATH` on a different host |

- `@RANGE` is optional. Without it, each version matches.
- A path after the range names one file of the package, for example `gh:acme/retry@^1/lib/backoff.lsh`. Without a path, the module is `mod.lsh`, or the file that `main` names in the `lucash.toml` of the package.
- `import "gh:acme/settings@^1"` loads the module and binds no names.
- Lucash runs `git` for each fetch from a git host, so your git settings apply, for example `url.<base>.insteadOf` for SSH and credential helpers. A fetch never asks for a password.

## needs

A `needs` line states a command that the file needs. Lucash checks it before the first line of the file runs. Lucash does not install commands.

```bash
#!/usr/bin/env lucash
# needs-jq.lsh
needs jq ">=2"
needs git

jq --version
```

- The forms are `needs NAME` and `needs NAME "RANGE"`. The line starts at the first column.
- Without a range, lucash checks only that the command is on `PATH`.
- With a range, lucash runs `NAME --version` and reads the first version in the output.
- If a check fails, lucash prints the error and an install hint. A script stops with status 2.

This file needs jq 2 or a later version. On a computer with jq 1.8.2, the check fails, and no line of the file runs:

```console
$ lucash needs-jq.lsh
needs-jq.lsh:3: error: needs jq ">=2": jq --version gives 1.8.2; install a matching version with a package manager, such as brew, apt, or mise
```

`lsc` reports a range that is not valid. `lsc` does not look for the command.

## Versions and ranges

A tag `vX.Y.Z` or `X.Y.Z` gives a version. Lucash ignores other tags, such as `v2.0.0-rc.1`. It takes the highest version that matches the range. The ranges follow npm:

| Range | Matches |
|---|---|
| `1.4.0` | That version only |
| `1.4` | `>=1.4.0 <1.5.0` |
| `^1.4` | `>=1.4.0 <2.0.0`. `^0.2.3` is `>=0.2.3 <0.3.0`. |
| `~2.1` | `>=2.1.0 <2.2.0` |
| `>=1.2, <1.5` | Each comparison must match |
| `*` | Each version |

## Lock the versions of a project

A project is a folder with a `lucash.toml` file. `lv add` makes the file if it does not exist, adds the package, and writes `lucash.lock`:

```console
$ lv add gh:acme/retry@^1
added retry = "gh:acme/retry@^1" (1.4.0)
```

```toml
# lucash.toml
[dependencies]
retry = "gh:acme/retry@^1"
```

`lucash.lock` records the version, the tag, the commit, and the hash of the files of each package:

```toml
# lucash.lock: lucash and lv write this file. Do not edit it.
version = 1

[[package]]
specifier = "gh:acme/retry@^1"
version = "1.4.0"
tag = "v1.4.0"
commit = "84e5966ae747e4c05dd1b1014e71fcc6b4fcbf9c"
hash = "sha256:385b0cdf78f9ec68cd78bd3d900145ac28a0fe707315945c6293a503a3ca0deb"
```

Put both files in git. Each run of a script in the project uses the locked versions. If the files of a locked tag change, for example because its author moved the tag, the run stops:

```console
$ lucash deploy-all.lsh
deploy-all.lsh:3: error: cannot import "gh:acme/retry@^1": tag v1.4.0 of github.com/acme/retry has hash sha256:a93c0f6da6c2b3cc99e96b1afa24e3843d50dc5c1f30c2d6096e896bd2f42a0c, but lucash.lock has sha256:385b0cdf78f9ec68cd78bd3d900145ac28a0fe707315945c6293a503a3ca0deb
```

A script outside a project has no lockfile. Lucash does not write a lockfile next to a single script, because the script can be in a shared folder such as `~/bin`.

## The commands of lv

`lv` and `lvx` are other names of the `lucash` binary. Homebrew installs them. The [install steps](/docs/getting-started/#install) show how to make them after other installs.

| Command | What it does |
|---|---|
| `lv add SPECIFIER` | Adds the package to `[dependencies]` and locks it. A specifier without a range gets `^` and the newest version, for example `gh:acme/deploy@^2.0.1`. |
| `lv remove NAME` | Removes the dependency. |
| `lv lock` | Locks each dependency, and the dependencies of each package. A locked version stays. |
| `lv sync` | Locks, then puts each locked package in the cache and checks its hash. |
| `lv vendor` | Syncs, then copies each locked package into `lucash_modules/` in the project. A run uses the copy first, so a project can change it. |
| `lv run SCRIPT` | Runs the script, the same as `lucash SCRIPT`. |
| `lv tool install SPECIFIER` | Installs the commands of a package in `~/.local/bin`. |
| `lv search TERM` | Finds the packages that the module proxy knows. |
| `lv lucash install VERSION` | Installs a release of lucash as `lucash-VERSION`. |
| `lvx SPECIFIER [ARGUMENT...]` | Runs a command of a package without an install. |

A NAME in place of a specifier is the name of a dependency in `lucash.toml`, for example `lvx deploy web2`.

## Run without the network

After `lv sync`, the cache has each locked package. Then `--offline` or `LUCASH_OFFLINE=1` turns off the network:

```console
$ lv sync
synced 2 packages
$ lucash --offline deploy-all.lsh
```

Put `--offline` before the script name. After the script name, it is an argument of the script. If the cache does not have a package, the import stops:

```console
$ lucash --offline deploy-all.lsh
deploy-all.lsh:3: error: cannot import "gh:acme/retry@^1": the package is not in the cache, and lucash is offline; run `lv sync` while online
```

## Run the commands of a package

The `[bin]` table of the `lucash.toml` of a package names its commands:

```console
$ lvx gh:acme/deploy@^2 web1
deploying web1
$ lv tool install gh:acme/deploy@^2
installed deploy in /home/user/.local/bin
```

`lv tool install` writes a small `sh` launcher for each command. Windows cannot run the launcher, so use `lvx` there.

## Search for a package

`lv search TERM` prints the packages that the module proxy knows, one package per line. The search needs the network and the proxy.

```console
$ lv search lucash
gh:lucash-org/lucash v0.2.0
```

No match is an error. `--offline` and `LUCASH_PROXY=direct` are errors for `lv search`.

## Install another lucash release

`lv lucash install VERSION` installs a release of lucash next to the `lucash` that runs it. VERSION is a full version, such as `1.2.3` or `v1.2.3`. `lv` checks the sha256 of the archive, unpacks it, and links `lucash-VERSION` and `lsc-VERSION` in `~/.local/bin`. The command does not change the `lucash` on `PATH`. Run the other version as `lucash-VERSION`.

## Write a package

A package needs only a git repository with a module and a version tag. There are no accounts, and there is no publish step. Put the module in `mod.lsh`:

```bash
# mod.lsh
export function retry(times: number, ...command: string[]): boolean {
  local attempt: number = 1
  until "${command[@]}"; do
    if (( attempt >= times )); then
      return 1
    fi
    attempt=$((attempt + 1))
    sleep 1
  done
}
```

Then tag a version and push the tag:

```sh
git tag v1.4.0
git push origin v1.4.0
```

A `lucash.toml` in the package is optional:

```toml
[package]
main = "lib/retry.lsh"
retract = ["1.3.0"]

[bin]
retry = "bin/retry.lsh"

[dependencies]
log = "gh:acme/log@^2"
```

- `main` names the module of the package. The default is `mod.lsh`.
- `retract` lists the versions that the author retracts. A new resolution skips a retracted version. A version in `lucash.lock` stays. `lv lock`, `lv sync`, and `lv vendor` print a warning for each locked version that is retracted.
- `[bin]` names the commands of the package. Each value is the path of a lucash script in the package.
- `[dependencies]` lists the packages that the package imports, so that `lv lock` finds them.

There are no accounts, so an author cannot delete a version. The author retracts it in a later version, the same idea as `retract` in Go modules. The `retract` of the highest version that matches the range of the specifier counts.

A package cannot run code when someone installs it. It holds only lucash modules and type declarations.

## The proxy and the checksum log

Each `gh:` package comes through the module proxy at `proxy.lucash.org`. The proxy keeps each version that it fetched, also after its author moves the tag or deletes the repository.

Before a `gh:` version goes into the cache, `lv` looks it up in the checksum log at `sum.lucash.org`. The log is append-only, and it signs its state. Lucash checks these items, and each failure stops the fetch:

1. The signature of the log.
2. The proof that the log holds the version.
3. The hash of the fetched files against the hash in the log.
4. That the log did not change its past since the last check.

Thus each user gets the same files for each version. A `git:` package does not use the proxy or the log. The lockfile checks it.

## Settings

| Variable | What it does | Default |
|---|---|---|
| `LUCASH_CACHE` | The cache folder | `$XDG_CACHE_HOME/lucash`, else `~/.cache/lucash` |
| `LUCASH_OFFLINE` | Any value other than empty text or `0` turns off the network | Online |
| `LUCASH_BIN` | The folder for the commands of `lv tool install` and the links of `lv lucash install` | `~/.local/bin` |
| `LUCASH_RELEASES` | The base URL of the release downloads of `lv lucash install` | `https://github.com/lucash-org/lucash/releases/download` |
| `LUCASH_PROXY` | The module proxy for `gh:` packages. `direct` fetches with git. | `https://proxy.lucash.org` |
| `LUCASH_PRIVATE` | Globs of private sources, such as `github.com/acme/*`, with commas between them. A private source never uses the proxy or the log. | None |
| `LUCASH_SUMDB` | The checksum log. `off` turns the check off. | `https://sum.lucash.org` |
| `LUCASH_SUMDB_KEY` | The public key of the log, in base64 | The key of `sum.lucash.org` |
| `LUCASH_GIT_MIRROR` | The base of a git mirror, in place of each git host. A base without `://` is a folder. | None |

A script can set these variables before its imports. `lsc`, `lv`, and `lvx` read them from the environment.

## lsc and packages

`lsc` reads packages from the lockfile and the cache only. It never uses the network, and it never writes a file. It checks each call to a function of a package with the signature in the package:

```console
$ lsc deploy-all.lsh
deploy-all.lsh:3:1: error: cannot import "gh:acme/retry@^1": the package is not in the cache; run `lv sync`
```

An import at the interactive prompt uses the project of the current folder.
