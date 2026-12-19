---
title: Getting started
description: Install lucash and lsc, run your first script, and check it for type errors.
order: 1
---

## Install

Lucash is early, and it has no release yet. Build it from source with Rust. If you do not have Rust, install it with [rustup](https://rustup.rs).

```sh
cargo install --locked --git https://github.com/cardmagic/lucash lucash-shell lsc
```

This command puts two programs in `~/.cargo/bin`:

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

## Next steps

- [Typed functions](/docs/typed-functions/): add types to a bash function.
- [Data, loops, and blocks](/docs/data-and-blocks/): declare typed arrays and records.
- [Strict and strong files](/docs/levels/): let lucash refuse a file with type errors.
