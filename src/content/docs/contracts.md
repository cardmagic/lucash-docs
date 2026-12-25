---
title: Contracts
description: Give a typed function conditions on its arguments and on its outcome with requires and ensures. The runtime and lsc check them, and lsc --verify proves them with Z3.
order: 4
since: "0.2.0"
---

## Add a contract

A typed function can have a contract. Put each clause on its own line between the signature and the `{` of the body:

- `requires condition`: each call must meet the condition. The condition can use the parameters.
- `ensures condition`: the function must meet the condition when it returns.

```bash lsc-errors
#!/usr/bin/env lucash
# scale-web.lsh
function scale(service: string, replicas: number): boolean
  requires service != ""
  requires replicas >= 1 && replicas <= 20
  ensures result || status == 3
{
  ./scale-service "$service" "$replicas"
}

scale web 3
scale web 0
```

A contract is optional. A function can have zero or more clauses of each kind.

## Names in a clause

- A clause can use the parameters of the function.
- An `ensures` clause can also use `status`, the exit status of the function, a `number`.
- An `ensures` clause can also use `result`:
  - For the return type `boolean`, `result` is `true` if the status is 0.
  - For another return type, `result` is the [output of the function](/docs/typed-functions/#return-values), the value that `$(name args)` gives, without its last newlines. Lucash converts it to the return type.
  - A function without a return type has no `result`.
- An `ensures` clause sees each parameter with its value at the call, also if the body changes the parameter.

A clause is a lucash expression, and its value must be a `boolean`. It can use `==`, `!=`, `<`, `<=`, `>`, `>=`, `&&`, `||`, `!`, and parentheses.

## Checks during the run

The runtime checks each clause at each call. Each broken clause stops the script with status 2.

A broken `requires` clause is the fault of the caller, so the error is at the call. The line of the clause is in parentheses:

```console
$ lucash scale-web.lsh
scaled web to 3
scale-web.lsh:12: error: call of `scale` breaks `requires replicas >= 1 && replicas <= 20` (line 5)
```

A broken `ensures` clause is the fault of the function, so the error is at the clause. The error gives the status of the body:

```bash
# backup.lsh
function backup(path: string): boolean
  requires path != ""
  ensures result
{
  test -d "$path"
}

backup /tmp
backup /no-such-folder
echo "not reached"
```

```console
$ lucash backup.lsh
backup.lsh:4: error: `backup` breaks `ensures result` (status 1)
```

For a return type that is not `boolean`, `result` is the output. This function must return a port higher than its argument:

```bash
#!/usr/bin/env lucash
# next-port.lsh
function next_port(start: number): number
  ensures result > start
{
  echo "$start"
}

next_port 8080
```

```console
$ lucash next-port.lsh
8080
next-port.lsh:4: error: `next_port` breaks `ensures result > start` (status 0)
```

## Checks before the run

`lsc` finds a broken `requires` clause before the script runs when the arguments of the call are literal text. This check also works for a function that `import` gives, also through `as` and `import * as`. The parentheses then give the file and the line of the clause.

```console
$ lsc scale-web.lsh
scale-web.lsh:12:1: error: call of `scale` breaks `requires replicas >= 1 && replicas <= 20` (line 5)
```

`lsc` knows strings with parameters in them, such as `"$dir/bin"`, `length`, and the string methods `startsWith`, `endsWith`, `includes`, `trim`, `toUpperCase`, and `toLowerCase`. It skips a clause with another method, an index, `?.`, a call, or a command substitution.

`lsc` also reports a clause that cannot work, at each level except `off`:

```bash lsc-errors
# cleanup.lsh
function cleanup(path: string)
  requires count > 0
  requires status == 0
  ensures result
{
  rm -rf -- "$path"
}
```

```console
$ lsc cleanup.lsh
cleanup.lsh:3:12: error: `count` is not a parameter of `cleanup`
cleanup.lsh:4:12: error: a `requires` clause cannot use `status`: the body has not run
cleanup.lsh:5:11: error: `result` needs a return type
```

## Prove contracts with `lsc --verify`

`lsc` checks only literal arguments. `lsc --verify` uses the [Z3](https://github.com/Z3Prover/z3) solver to check the clauses for all values:

- For each function, it assumes the `requires` clauses and looks for values that make an `ensures` clause false.
- At each call, it looks for values that break the `requires` clauses of the function. This also works for a function from a module.

`lsc --verify` needs `z3` on your `PATH`. It proves only [strong files](/docs/levels/): add `# typed: strong`, or use `--level strong`.

This script has a bug that no literal call shows:

```bash
# typed: strong
# scale.lsh
function scale(replicas: number): boolean
  requires replicas >= 1 && replicas <= 20
{
  ./scale-service web "$replicas"
}

function scale_up(current: number): boolean
  requires current >= 1
{
  const next: number = current + 1
  scale "$next"
}
```

```console
$ lsc --verify scale.lsh
scale.lsh:13:3: error: cannot prove `requires replicas >= 1 && replicas <= 20` at call of `scale` (line 4) (exact reals); counterexample: current=20, next=21
```

The counterexample gives the values that break the clause: when `current` is 20, `scale_up` gives 21 to `scale`. `lsc` exits with status 1. Change the clause of `scale_up` to `requires current >= 1 && current <= 19`, and `lsc` proves the call:

```console
$ lsc --verify scale.lsh
scale.lsh:13:3: note: proven `requires replicas >= 1 && replicas <= 20` at call of `scale` (line 4) (exact reals, excluding runtime rounding and overflow)
```

A proof uses exact real numbers. Thus `current < 20` is not sufficient, because it lets 19.5 in.

An `ensures` clause works the same way. This function must return true when the replicas fit in the quota, but its condition uses `<` where it must use `<=`:

```bash
# typed: strong
# fits.lsh
function fits(replicas: number, quota: number): boolean
  requires replicas >= 1 && quota >= 1
  ensures result || replicas > quota
{
  if (replicas < quota) {
    return 0
  }
  return 1
}
```

```console
$ lsc --verify fits.lsh
fits.lsh:5:11: error: cannot prove `ensures result || replicas > quota` of `fits` (exact reals); counterexample: quota=1, replicas=1, result=false, status=1
```

### Three checks

| Check | What it does |
|---|---|
| `lsc` | Checks the names and the form of each clause, and each call with literal arguments. It needs no Z3. |
| `lsc --verify` | Proves the clauses of a strong file for all values on each supported path. |
| The runtime | Checks each clause at each call, also a proven clause. It sees command output, exit statuses, and the other effects of the shell. |

### Notes and exit status

- `note: proven …`: Z3 found no values that break the clause when the `requires` clauses are true. If two `requires` clauses cannot both be true, the proof tells nothing.
- `error: cannot prove …; counterexample: …`: these values break the clause. `lsc` exits with status 1.
- A note that `lsc` skipped a check does not change the exit status. The runtime still checks that clause. A timeout or an unclear answer from Z3 also leaves the clause to the runtime.
- Without Z3, `lsc --verify` prints one note and exits with status 0. The type checks of `lsc` and the runs of `lucash` need no Z3:

```console
$ lsc --verify scale.lsh
scale.lsh: note: verification skipped: z3 not found or unavailable
```

### What a proof covers

- Statements: local `const` and `var`, simple assignments to local variables, `if`, `else if`, `else`, and `return` with a literal status from 0 to 255. In a `boolean` function, `return 0` makes `result` true.
- Parameters: numbers, booleans, strings, and literal unions of one kind.
- Expressions: `null`, `==`, `!=`, `<`, `<=`, `>`, `>=`, `&&`, `||`, `!`, `?:`, `+`, `-`, `*`, unary minus, `%` with a nonzero literal divisor that is not subnormal, and `/` of two known integer literals when the quotient is an exact integer.
- Strings: `.length` in characters, `.startsWith()`, `.endsWith()`, `.includes()`, and `.trim()`.

A proof has these limits:

- A number in a proof is an exact real number. `lsc` skips a check with a number that binary64 cannot hold exactly, such as `0.1`. A proof gives no guarantee about rounding or overflow when the script runs.
- An `ensures` clause that uses a `result` that is not `boolean` stays a runtime check, because a proof does not model output.
- `%` gives the remainder toward zero, with the sign of the dividend. `lsc` skips `%` when the divisor is not a literal, is zero, or is subnormal. It also skips `%` with the integer divisor `-1` when the dividend can be the smallest signed integer.
- Other division is outside the proofs.
- Arrays, records, loops, pipelines, command substitutions, and external commands are outside the proofs.
- A proof follows a path up to the first call. A call can change the state of the shell, so the later clauses on that path stay runtime checks.
- `lsc` skips the body of a function with optional, default, or rest parameters. At a call, it checks the `requires` clauses of an optional parameter only when the call gives the argument.
- `lsc` examines no more than 128 paths in a function.

The [language spec](https://github.com/lucash-org/lucash/blob/main/docs/lucash/language.md#265-checking-contracts-with-lsc---verify) has a longer example: a bound on the error of a Riemann sum.

## Limits

- If the body calls `exit`, or `set -e` stops it, lucash checks each `ensures` clause with the pending exit status, also for `exit 0`. If each clause is true, the shell exits with that status. A broken clause stops the script with status 2.
- A successful `exec` with a command replaces the shell before the `ensures` clauses can run.
- If an `ensures` clause uses `result` and the return type is not `boolean`, lucash keeps the output of the body until the body returns, and then writes it. The output does not stream. The body still runs in the current shell, so its changes to variables stay.
- In a function with an `ensures` clause, the body runs in a second function named `__lucash_body_NAME`. In the body, `FUNCNAME[0]` is that name, and `BASH_SOURCE`, `BASH_LINENO`, and `caller` have one more frame.
- A [declaration file](/docs/modules/#declaration-files) can declare the contract of each function. `lsc` checks that the clauses are the same as in the module. The runtime checks the contract of an imported function from the module.
