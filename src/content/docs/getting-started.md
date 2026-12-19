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

Homebrew builds `lucash` and `lsc` from the source of the newest tagged version of lucash, so the first install takes a few minutes. The [install section of the home page](/#install) shows the version that it installs. To build the newest commit on `main` instead, run `brew install --HEAD cardmagic/tap/lucash`.

### With cargo

Cargo builds the newest commit on `main`. Lucash needs a recent stable Rust, so update Rust first. If you do not have Rust, install it with [rustup](https://rustup.rs).

```sh
rustup update stable
cargo install --locked --git https://github.com/cardmagic/lucash lucash-shell lsc
```

Cargo puts both programs in `~/.cargo/bin`.

### From a release archive

When a GitHub release of lucash has archives, the [install section of the home page](/#install) lists them, for macOS (Apple silicon and Intel) and Linux (x86-64 and ARM64):

1. Download the archive for your system, for example with `curl -fLO`.
2. Compare the SHA-256 hash of the archive with its `.sha256` file: `shasum -a 256 lucash-TARGET.tar.gz`.
3. Unpack the archive, and put `lucash` and `lsc` in a folder on your `PATH`:

```console
$ tar -xzf lucash-TARGET.tar.gz
$ mkdir -p ~/.local/bin
$ mv lucash lsc ~/.local/bin/
```

Each way installs two programs:

- `lucash`, the shell. It runs bash scripts and lucash scripts.
- `lsc`, the lucash type checker. It finds type errors before a script runs.

## Run a script

Each bash script is a lucash script. Put this text in a file named `hello.lsh`:

```bash
#!/usr/bin/env lucash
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

## Edit lucash in Vim

The lucash repository has a vim package in `lucash/editors/vim`. It colors bash and the lucash forms. It sets the `lucash` filetype for `*.lsh` files, for `~/.lucashrc`, for a file with a `lucash` shebang, and for a file with a `# typed:` line. To install it from a clone of the repository:

```sh
mkdir -p ~/.vim/pack/lucash/start
ln -s "$PWD/lucash/editors/vim" ~/.vim/pack/lucash/start/lucash
```

## Next steps

- [Typed functions](/docs/typed-functions/): add types to a bash function.
- [Contracts](/docs/contracts/): give a function conditions with `requires` and `ensures`.
- [Data, loops, and blocks](/docs/data-and-blocks/): declare typed arrays and records.
- [Strict and strong files](/docs/levels/): let lucash refuse a file with type errors.
