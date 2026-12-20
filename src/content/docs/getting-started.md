---
title: Getting started
description: Install lucash and lsc, run your first script, and check it for type errors.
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

`lv` and `lvx` are other names of the `lucash` binary. To build the newest commit on `main` instead, run `brew install --HEAD cardmagic/tap/lucash`. That build needs Rust.

### From a release archive

Each [release](https://github.com/cardmagic/lucash/releases) has an archive of `lucash` and `lsc` for each system, and a checksum file for each archive. Find the target of your system:

| System | Target |
|---|---|
| macOS, Apple silicon | `aarch64-apple-darwin` |
| macOS, Intel | `x86_64-apple-darwin` |
| Linux, x86-64 | `x86_64-unknown-linux-gnu` |
| Linux, ARM64 | `aarch64-unknown-linux-gnu` |

Put the target in place of `TARGET`, and run these commands. They download the newest release, compare its hash with the checksum file, and put the four commands in `~/.local/bin`:

```sh
curl -fLO https://github.com/cardmagic/lucash/releases/latest/download/lucash-TARGET.tar.gz
curl -fLO https://github.com/cardmagic/lucash/releases/latest/download/lucash-TARGET.sha256
shasum -a 256 -c lucash-TARGET.sha256
tar -xzf lucash-TARGET.tar.gz
mkdir -p ~/.local/bin
mv lucash lsc ~/.local/bin/
ln -sf lucash ~/.local/bin/lv
ln -sf lucash ~/.local/bin/lvx
```

On Linux without `shasum`, use `sha256sum -c lucash-TARGET.sha256`. If the newest release has no archive for your system, `curl` stops with an error. Then use Homebrew or cargo. The [install section of the home page](/#install) lists the archives of the newest release.

### With cargo

Cargo builds the newest commit on `main`. Lucash needs a recent stable Rust, so update Rust first. If you do not have Rust, install it with [rustup](https://rustup.rs).

```sh
rustup update stable
cargo install --locked --git https://github.com/cardmagic/lucash lucash-shell lsc
ln -sf lucash ~/.cargo/bin/lv
ln -sf lucash ~/.cargo/bin/lvx
```

Cargo puts `lucash` and `lsc` in `~/.cargo/bin`. It does not make `lv` and `lvx`, so the last two commands make them.

### Check the install

`lucash --version` and `lsc --version` each print the name and the version of the command.

## Run a script

Each bash script is a lucash script. Put this text in a file named `hello.lsh`:

```bash
#!/usr/bin/env lucash
# hello.lsh
function greet(name: string) {
  echo "hello $name"
}

greet world
```

Run the script with lucash, or make it executable and run it directly:

```console
$ lucash hello.lsh
hello world
$ chmod +x hello.lsh
$ ./hello.lsh
hello world
```

## Check a script

`lsc` reads a script and prints each type error. It does not run the script.

```console
$ lsc hello.lsh
$ echo $?
0
```

When `lsc` finds no error, it prints nothing and exits with status 0. The [lsc page](/docs/lsc/) tells more.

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
