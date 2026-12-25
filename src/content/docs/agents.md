---
title: Guardrails for agents
description: What lucash catches in the bash that an agent writes, when it catches it, and what it misses.
order: 1.5
---

An agent writes a script and runs it in the same step. Lucash checks that script before the first line runs, at each call, and with proofs. It checks the script, not what each command does.

## A template for scripts

The agent prompt on the home page gives agents this template, so an agent needs no docs for a normal script. The body of the function is normal bash. The contracts stop a bad folder or age at the call, before `rm` runs, and a missing argument gives a usage line.

```bash
#!/usr/bin/env lucash
# typed: strong
# prune.lsh
needs find

function prune(dir: string, days: number): boolean
  requires dir != "/" && !dir.includes("..")
  requires days >= 1 && days % 1 == 0
{
  local -a files
  mapfile -t files < <(find "$dir" -maxdepth 1 -type f -name '*.log' -mmin "+$((days * 1440))")
  local count: number = 0
  for file in "${files[@]}"; do
    rm -- "$file"
    count=$((count + 1))
  done
  echo "removed $count files"
}

if (( $# != 2 )); then
  echo "usage: prune.lsh DIR DAYS" >&2
  exit 64
fi
prune "$1" "$2"
```

## What lucash catches

| When | What |
|---|---|
| Before the first line, with `lsc` | A literal value of the wrong type for a typed parameter or variable, such as `"30s"` for a number. A call with too few or too many arguments, when `lsc` can count the words. A call with literal arguments that breaks a contract. In a strong file: `eval`, `source`, a word that can split, and a command name from a variable. |
| Before the first line, with `lsc --verify` | A contract that some input can break, in the part of lucash that Z3 models. A clause outside that part, a timeout, or a missing Z3 gives a note, and the clause stays a runtime check. |
| During the run, at that line | A value from outside of the wrong type, or one that breaks a contract. A method that does not exist, and an import that the module does not export. |
| Not caught yet | A misspelled variable name, which bash reads as empty. A flag that an external command does not have. A command that does not exist fails at its line, unless a [`needs`](/docs/packages/#needs) line names it. |

A `# lsc-expect-error` comment lets the errors on its next line through the check before the run. The runtime still checks each contract. Look for these comments in the code of an agent.

## A bad call stops the whole file

The agent asks for a cleanup of `/`. Lucash refuses the file, so the good call on line 11 does not run either:

```bash lsc-errors
#!/usr/bin/env lucash
# typed: strong
# cleanup.lsh
function cleanup(dir: string, days: number): boolean
  requires dir.startsWith("/srv/app/tmp/") && !dir.includes("..")
  requires days >= 7
{
  find "$dir" -type f -mtime "+$days" -delete
}

cleanup /srv/app/tmp/build 30
cleanup / 0
```

```console
$ lucash cleanup.lsh
cleanup.lsh:12:1: error: call of `cleanup` breaks `requires days >= 7` (line 6)
cleanup.lsh:12:1: error: call of `cleanup` breaks `requires dir.startsWith("/srv/app/tmp/") && !dir.includes("..")` (line 5)
lucash: cleanup.lsh is strong and has 2 type errors. No line ran.
```

A `startsWith` check alone lets `/srv/app/tmp/../../etc` through, so the clause also refuses `..`. Resolve a path with `realpath` before the call, so that a symlink cannot get past the check either. When the path comes in during the run, for example from `$TARGET`, the runtime checks the contract at the call and stops the script before `find` runs.

## An injected value cannot become code

A value such as `--force main` cannot reach `eval`, become a command name, or split into extra arguments:

```bash lsc-errors
#!/usr/bin/env lucash
# typed: strong
# push.lsh
const branch: string = "$BRANCH"
const tool: string = "$TOOL"
eval "git push origin $branch"
"$tool" push origin "$branch"
git push origin $branch
```

```console
$ lucash push.lsh
push.lsh:6:1: error: `eval` is not allowed in a strong file
push.lsh:7:1: error: the command name `"$tool"` comes from an expansion; use a fixed name
push.lsh:8:17: error: `$branch` can split into words; put it in double quotes
lucash: push.lsh is strong and has 3 type errors. No line ran.
```

## What "provably safe" means

- **Proven:** the contracts in the part of lucash that Z3 models: booleans, numbers, some string methods, local values, and `if` branches. The [contracts page](/docs/contracts/#prove-contracts-with-lsc---verify) gives the limits.
- **Checked:** each strong file before its first line runs, and each type and contract at each call. Each locked package against its hash in `lucash.lock`, and each new public `gh:` version against the checksum log, unless `LUCASH_SUMDB` is `off`.
- **Not proven:** what a command does. `rm -rf "$dir"` is valid lucash. A contract can limit `dir`, but not `rm`. Run agents in a sandbox too, such as a container.
