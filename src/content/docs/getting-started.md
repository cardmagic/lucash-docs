---
title: Getting started
description: Install lucash, add types to a bash deploy script, and let lsc find a bad port before the script runs.
order: 1
---

## Install

### With Homebrew

On macOS and Linux with [Homebrew](https://brew.sh):

```sh
brew install cardmagic/tap/lucash
```

Homebrew installs the binaries of a lucash release, so it needs no Rust. The [install section of the home page](/#install) shows the version that it installs. It installs four commands:

- `lucash`, the shell. It runs bash scripts and lucash scripts.
- `lsc`, the type checker. It finds type errors before a script runs.
- `lv`, the [package manager](/docs/packages/).
- `lvx`, which runs a command of a package without an install.

`lv` and `lvx` are other names of the `lucash` binary.

### With the install script

On macOS and Linux without Homebrew, run the install script:

```sh
curl --proto '=https' --tlsv1.2 -fsSL https://lucash.org/install.sh | sh
```

The script does these steps:

1. It finds the build for your system and the newest release.
2. It downloads the archive and its checksum file from that release.
3. It checks the SHA-256 hash of the archive.
4. If the [GitHub CLI](https://cli.github.com) (`gh`) is logged in, it checks the build attestation of the archive. The attestation shows that the release workflow built the archive on a GitHub-hosted runner. The script checks v0.5.0 against its original workflow under `cardmagic/lucash` and its exact source commit. For later releases, it checks `lucash-org/lucash`. Releases after v0.4.0 have an attestation.
5. It runs `lucash --version` and `lsc --version` from the archive.
6. It installs `lucash`, `lsc`, `lv`, and `lvx` in `~/.local/bin`.

The script stops at the first error. It changes no file in the install folder before the checks pass, so a bad download cannot replace a `lucash` that works. Read [the script](/install.sh) before you run it.

| Option | What it does |
|---|---|
| `--version VERSION` | Installs that release in place of the newest release. |
| `--dir FOLDER` | Installs in FOLDER. The default is `$LUCASH_BIN`, else `~/.local/bin`. |
| `--require-attestation` | Stops when the script cannot check the build attestation, for example because `gh` is not logged in. |
| `--help` | Prints the options. |

Put the options after `sh -s --`:

```sh
curl --proto '=https' --tlsv1.2 -fsSL https://lucash.org/install.sh | sh -s -- --dir ~/bin
```

The Linux builds need glibc. On a Linux system without glibc, such as Alpine Linux, the script stops with an error. Then use cargo.

### From a release archive

Each [release](https://github.com/lucash-org/lucash/releases) has an archive of `lucash` and `lsc` for each system, and a checksum file for each archive. Find the target of your system:

| System | Target |
|---|---|
| macOS, Apple silicon | `aarch64-apple-darwin` |
| macOS, Intel | `x86_64-apple-darwin` |
| Linux, x86-64 | `x86_64-unknown-linux-gnu` |
| Linux, ARM64 | `aarch64-unknown-linux-gnu` |

Put the target in place of `TARGET`, and paste these commands into your shell:

```sh
(
  set -eu
  target=TARGET
  latest="$(curl -fsSLI -o /dev/null -w '%{url_effective}' https://github.com/lucash-org/lucash/releases/latest)"
  base="https://github.com/lucash-org/lucash/releases/download/${latest##*/}"
  cd "$(mktemp -d)"
  curl -fLO "$base/lucash-$target.tar.gz"
  curl -fLO "$base/lucash-$target.sha256"
  shasum -a 256 -c "lucash-$target.sha256"
  tar -xzf "lucash-$target.tar.gz" lucash lsc
  mkdir -p ~/.local/bin
  mv lucash lsc ~/.local/bin/
  ln -sf lucash ~/.local/bin/lv
  ln -sf lucash ~/.local/bin/lvx
)
```

- The commands find the newest release one time. Thus the archive and the checksum file come from the same release.
- The commands run in a subshell with `set -eu`. The first error stops the subshell, so a failed hash check stops the commands before `tar`. Your shell stays open.
- On Linux without `shasum`, use `sha256sum -c` in its place.

### From source

A build from source has the newest commit on `main`. It can have changes that no release has yet. Lucash needs a recent stable Rust, so update Rust first. If you do not have Rust, install it with [rustup](https://rustup.rs).

```sh
rustup update stable
cargo install --locked --git https://github.com/lucash-org/lucash lucash-shell lsc
ln -sf lucash ~/.cargo/bin/lv
ln -sf lucash ~/.cargo/bin/lvx
```

Cargo puts `lucash` and `lsc` in `~/.cargo/bin`. It does not make `lv` and `lvx`, so the last two commands make them. Homebrew can also build `main` from source: `brew install --HEAD cardmagic/tap/lucash`.

### Check the install

`lucash --version` and `lsc --version` each print the name and the version of the command.

## Start from a bash script

This bash script deploys two services. For each service, it copies the build to a host, restarts the service, and waits for the health check of the service. The last line has a bug: the port and the host are in the wrong order.

```bash
#!/usr/bin/env bash
# deploy.sh
deploy() {
  rsync -a "./build/$1/" "$2:/srv/$1/" || return 1
  ssh "$2" "sudo systemctl restart $1" || return 1
  curl -sf --retry 5 --retry-connrefused "http://$2:$3/health" > /dev/null || return 1
  echo "$1 is up on $2:$3"
}

deploy api web1 8080
deploy worker 8081 web2
```

Bash does not see the bug. It runs `rsync` and `ssh` for a host with the name `8081`, and `curl` asks for the port `web2`. Lucash runs this script as bash too, so it also does not see the bug.

Lucash runs bash scripts, but its bash compatibility is not complete yet. The [score on the home page](/#compatibility) shows how many cases of the bash test suite pass.

## Add types

Copy the script to `deploy.lsh`. Then give the parameters of `deploy` names and types. The calls do not change:

```bash lsc-errors
#!/usr/bin/env lucash
# deploy.lsh
function deploy(service: string, host: string, port: number): boolean {
  rsync -a "./build/$service/" "$host:/srv/$service/" || return 1
  ssh "$host" "sudo systemctl restart $service" || return 1
  curl -sf --retry 5 --retry-connrefused "http://$host:$port/health" > /dev/null || return 1
  echo "$service is up on $host:$port"
}

deploy api web1 8080
deploy worker 8081 web2
```

`lsc` reads the script and finds the bad port. It does not run the script, so no command starts:

```console
$ lsc deploy.lsh
deploy.lsh:11:20: error: argument 3 of `deploy` must be a number, but "web2" is not a number
$ echo $?
1
```

Lucash also checks the arguments when the script runs. Without `lsc`, the run stops at line 11, but only after the deploy of `api`:

```console
$ lucash deploy.lsh
api is up on web1:8080
deploy.lsh:11: error: argument 3 of `deploy` must be a number, but "web2" is not a number
```

## Fix the call and run the script

Change line 11 to `deploy worker web2 8081`. Then `lsc` prints nothing and exits with status 0. Run the script with lucash, or make it executable and run it directly. When the hosts answer, the script prints this text:

```console
$ lsc deploy.lsh
$ lucash deploy.lsh
api is up on web1:8080
worker is up on web2:8081
$ chmod +x deploy.lsh
$ ./deploy.lsh
api is up on web1:8080
worker is up on web2:8081
```

The [typed functions page](/docs/typed-functions/) tells more about types on parameters, and the [lsc page](/docs/lsc/) tells more about `lsc`.

## Use lucash as your shell

Run `lucash` to start an interactive shell. Lucash reads `~/.bashrc` and then `~/.lucashrc`. It keeps its history in `~/.lucash_history`, and it reads its settings from `~/.config/lucash/config.toml`.

## POSIX bash

`lucash --posix-bash` turns the lucash keywords and the gate off. The shell then reads each program as bash, so `const x = 1` runs a command named `const`. Put the flag before the script name or `-c`. After the script name, it is an argument of the script.

```console
$ lucash --posix-bash -c 'const x = 1; echo "status $?"'
error: command not found: const
status 127
```

## Edit lucash in Vim

The lucash repository has a vim package in `lucash/editors/vim`. It colors bash and the lucash forms. It sets the `lucash` filetype for `*.lsh` files, for `~/.lucashrc`, for a file with a `lucash` shebang, and for a file with a `# typed:` line. To install it from a clone of the repository:

```sh
mkdir -p ~/.vim/pack/lucash/start
ln -s "$PWD/lucash/editors/vim" ~/.vim/pack/lucash/start/lucash
```

## Next steps

- [Typed functions](/docs/typed-functions/): add types to a bash function.
- [Typed variables](/docs/typed-variables/): put a type on `local`, `declare`, or `readonly`.
- [Contracts](/docs/contracts/): give a function conditions with `requires` and `ensures`.
- [Types](/docs/types/): name a type, use a union, and let `lsc` narrow a type.
- [Data, loops, and blocks](/docs/data-and-blocks/): declare typed arrays and records, and write lucash expressions.
- [Control flow](/docs/control-flow/): write `if` and `while` with lucash expressions.
- [Packages](/docs/packages/): import code from git repositories with `lv`.
- [Strict and strong files](/docs/levels/): let lucash refuse a file with type errors.
