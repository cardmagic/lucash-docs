---
title: lsc, the type checker
description: Run lsc on your scripts and in CI, read its errors, and set the level for one run.
order: 7
---

## Run lsc

`lsc` checks each file that you give it. It does not run the files.

```console
$ lsc check-hosts deploy.lsh
check-hosts:6:12: error: argument 2 of `check` must be a number, but "http" is not a number
```

Each error is one line: the file, the line, the column, and the message. The format is the same as the errors of `tsc`, so editors and CI tools can read it.

## Exit status

| Status | Meaning |
|---|---|
| 0 | No type errors. |
| 1 | `lsc` found a type error, or it cannot read a file. |
| 2 | The command line is not valid, for example an unknown level or no file. |

## Choose the level

`lsc` uses the level of each file: its `# typed:` line, the nearest `lucash.toml`, `--level`, and `LUCASH_LEVEL`. The highest level applies. The [levels page](/docs/levels/) tells more.

```console
$ lsc --level strict bin/*.lsh
$ LUCASH_LEVEL=strong lsc bin/*.lsh
```

## Check a declaration file

Give `lsc` a declaration file, such as `hosts.d.lsh`, to check it against its module `hosts.lsh`. The [modules page](/docs/modules/#declaration-files) tells more.

## Use lsc in CI

Run `lsc` on each script before a merge. A type error gives status 1, which stops the job:

```yaml
- name: Check the types of the lucash scripts
  run: lsc --level strict $(git ls-files '*.lsh')
```

## What lsc checks today

- The literal arguments of each call to a typed function, also a function from a module.
- Contracts: each clause, and each call with literal arguments that breaks a `requires` clause. The [contracts page](/docs/contracts/) tells more.
- At `strict`: typed signatures and declared names.
- At `strong`: the strong rules, imports, and the rules in `[[ … ]]`, `case`, redirects, and command substitutions.

`lsc` cannot see a value that comes from a variable or from command output. For those values, the runtime checks each `number` parameter, each typed declaration, and each contract when the script runs.
