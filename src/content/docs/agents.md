---
title: Guardrails for agents
description: What lucash catches in the bash that an agent writes, the safety layers behind provably safe, and what it misses.
order: 1.5
---

An agent writes a script and runs it in the same step. Lucash checks that script before the first line runs, at each call, and with proofs. It checks the script, not what each command does.

## What lucash catches

| When | What |
|---|---|
| Before the first line, with `lsc` | A literal value of the wrong type for a typed parameter or variable, such as `"30s"` for a number. A call with literal arguments that breaks a contract. In a strong file: `eval`, `source`, a word that can split, and a command name from a variable. |
| Before the first line, with `lsc --verify` | A contract that some input can break, in the part of lucash that Z3 models. A clause outside that part, a timeout, or a missing Z3 gives a note, and the clause stays a runtime check. |
| During the run, at that line | A value from outside of the wrong type, or one that breaks a contract. A method that does not exist, and an import that the module does not export. |
| Not caught yet | A misspelled variable name, which bash reads as empty. An extra argument. A flag that an external command does not have. A command that does not exist fails at its line, unless a [`needs`](/docs/packages/#needs) line names it. |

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

## Is lucash safe to give to an agent?

Lucash checks the script that an agent writes. Give an agent a strong file, contracts, and a sandbox. Each claim below names the check that makes it true.

### Static safety

A `# typed: strong` file, or `lsc --level strong FILE`, uses the strong rules. `strong` keeps the `strict` rules. Those rules need a type on each function and each new name. They also check positional parameters and reads of the environment.

A strong file refuses:

- `eval`, `source`, and `.`
- a command name from an expansion, except a typed `block` parameter
- a nameref (`declare -n`, `local -n`, or `typeset -n`)
- an indirect expansion, such as `${!var}`
- an unquoted expansion that can split into words, or that acts as an unquoted pattern

An unquoted expansion of a number is allowed, because a number cannot split.

Lucash runs no line of a `strict` or `strong` file that has a type error, unless a `# lsc-expect-error` comment lets the errors on the next line through. The runtime still checks each contract.

### Formal and runtime contracts

`lsc --verify` checks each `requires` and `ensures` clause with Z3. The proof uses exact real numbers. It does not model rounding or overflow when the script runs. If a clause can fail, `lsc` prints a counterexample. The [contracts page](/docs/contracts/#prove-contracts-with-lsc---verify) gives the limits of the proof.

At runtime, lucash checks each `requires` clause before the body of the function runs, and each `ensures` clause when the function returns. If a value from outside, or another untrusted value, breaks a contract, the script stops with status 2 before a later destructive step can run.

### Supply chain

`lucash.lock` pins the resolved version of each package and the `sha256` hash of its regular files. The hash does not include `.git`, symlinks, or special files.

Before a public `gh:` package enters the cache, `sum.lucash.org` checks its hash, unless `LUCASH_SUMDB` is `off`. A private source never uses the log. Lucash checks the signed tree head of the log (Ed25519), the inclusion proof of the record, and the consistency proof against the last head that it verified.

`proxy.lucash.org` keeps each cached version, also when a tag moves or a repository disappears. `lv --offline` and `lv vendor` support a run without the network.

### Existing `.sh` files

`lsc` has these flags: `--verify`, `--level LEVEL` (`off`, `basic`, `strict`, `strong`), `--help` or `-h`, and `--version` or `-V`. `LUCASH_LEVEL` sets a lowest level.

To check an existing `.sh` file without an edit, run `lsc --level basic FILE.sh`, or `--level strict` or `--level strong`.

### What lucash does not check

Lucash checks the script, not what each external command does. `rm -rf "$dir"` is still valid bash. A contract can limit `dir`. It cannot limit `rm`. Run agents in an OS sandbox or a container too.
