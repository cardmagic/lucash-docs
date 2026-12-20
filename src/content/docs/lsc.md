---
title: lsc, the type checker
description: Run lsc on your scripts and in CI, read its errors, and set the level for one run.
order: 11
---

## Run lsc

`lsc` checks each file that you give it. It does not run the files.

```console
$ lsc check-hosts.lsh deploy.lsh
check-hosts.lsh:7:12: error: argument 2 of `check` must be a number, but "http" is not a number
```

Each error is one line: the file, the line, the column, and the message. The format is the same as the errors of `tsc`, so editors and CI tools can read it.

## Exit status

| Status | Meaning |
|---|---|
| 0 | No type errors, or `--help` or `--version`. |
| 1 | `lsc` found a type error, or it cannot read a file. |
| 2 | The command line is not valid, for example an unknown level or no file. |

## Help and version

`lsc --help` (or `-h`) prints the usage line. `lsc --version` (or `-V`) prints `lsc` and its version. Both exit with status 0, also with `--level`.

```console
$ lsc --help
usage: lsc [--level LEVEL] FILE...
```

To check a file with the name `--help`, write `./--help`.

## Choose the level

`lsc` uses the level of each file: its `# typed:` line, the nearest `lucash.toml`, `--level`, and `LUCASH_LEVEL`. The highest level applies. The [levels page](/docs/levels/) tells more.

```console
$ lsc --level strict bin/*.lsh
$ LUCASH_LEVEL=strong lsc bin/*.lsh
```

## Check a declaration file

Give `lsc` a declaration file, such as `hosts.d.lsh`, to check it against its module `hosts.lsh`. The [modules page](/docs/modules/#declaration-files) tells more.

## Use lsc in CI

Install lucash in the CI job with Homebrew or from a [release archive](/docs/getting-started/#install). Then run `lsc` on each script before a merge. A type error gives status 1, which stops the job:

```yaml
- name: Check the types of the lucash scripts
  run: lsc --level strict $(git ls-files '*.lsh')
```

## What lsc checks today

- The literal arguments of each call to a typed function, also a function from a module or a [package](/docs/packages/).
- The literal value of a [typed variable](/docs/typed-variables/), in its declaration and in a later plain assignment.
- A value from `$(name args)` against the [return type](/docs/typed-functions/#return-values) of the function.
- Contracts: each clause, and each call with literal arguments that breaks a `requires` clause. The [contracts page](/docs/contracts/) tells more.
- The type of each `const` and `var` value, and a value that it cannot read.
- Literal values against each [type](/docs/types/), the types of bash words, and an operator on values of the wrong kinds.
- A type that an `if` branch [narrows](/docs/types/#narrow-a-type) with `typeof x == "number"` or `x != null`.
- A condition of `if` or `while` that is not a valid expression.
- A call of a command that a [declaration file](/docs/modules/#declarations-of-commands) declares.
- At `strict`: typed signatures, types on new names, parameter names in place of `$1` and `$@`, and types on environment variables.
- At `strong`: the strong rules, imports, and the rules in `[[ … ]]`, `case`, redirects, and command substitutions.

`lsc` reads packages from the lockfile and the cache only, and it never uses the network.

`lsc` cannot see a value that comes from a variable or from command output. For those values, the runtime checks each `number` parameter, each typed variable, and each contract when the script runs.
