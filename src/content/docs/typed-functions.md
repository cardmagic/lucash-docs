---
title: Typed functions
description: Give a bash function named parameters with types, and let lsc and the runtime check each call.
order: 2
---

## Start with plain bash

Lucash runs this function unchanged:

```bash
check() {
  curl -sf "http://$1:$2/health" > /dev/null
}

check web1 8080 || echo "web1 is down" >&2
```

## Add a typed signature

A typed signature names each parameter and gives it a type. The callers do not change.

```bash
function check(host: string, port: number = 80): boolean {
  curl -sf "http://$host:$port/health" > /dev/null
}

check web1 8080 || echo "web1 is down" >&2
```

- Each parameter becomes a local variable of the function. `$1` and `$2` still work.
- `= 80` gives a default value for a missing argument.
- The return type `boolean` is the exit status: 0 is `true`, and each other status is `false`.
- A call stays a bash call. Each argument is text.

## Checks before the run

`lsc` checks each argument that is literal text. This script passes `http` as a port:

```bash lsc-errors
function check(host: string, port: number = 80): boolean {
  curl -sf "http://$host:$port/health" > /dev/null
}

check web1 8080 || echo "web1 is down" >&2
check web1 http
```

`lsc` finds the error before the script runs:

```console
$ lsc check-hosts
check-hosts:6:12: error: argument 2 of `check` must be a number, but "http" is not a number
```

## Checks during the run

`lsc` cannot see the value of a variable or the output of a command. Thus the runtime also checks each `number` parameter when the function starts. A wrong value stops the script with status 2:

```bash
function wait_for(seconds: number) {
  sleep "$seconds"
}

delay=$(printf soon)
wait_for "$delay"
echo "not reached"
```

```console
$ lucash wait.lsh
wait.lsh:6: error: argument 1 of `wait_for` must be a number, but "soon" is not a number
$ echo $?
2
```

Today the runtime checks parameters of the type `number`. A parameter of another type receives the text as it is.

## Functions without parameters

A typed function without parameters needs a return type. Without it, `function cleanup() {` is a bash function.

```bash
function cleanup(): boolean {
  echo "cleaned"
}

cleanup
```

## Rest parameters

A rest parameter `...name: string[]` binds each remaining argument to one element of an array. It must be the last parameter. Its type is `string[]`, because each argument is text.

```bash
function run-tests(...arguments: string[]) {
  echo "count ${#arguments[@]}: ${arguments[*]}"
}

run-tests unit integration e2e
```

A function name can have a hyphen after its first character, as in bash, for example `run-tests`. A parameter name is a bash variable name.

## Contracts

A typed function can also have `requires` and `ensures` clauses. The [contracts page](/docs/contracts/) tells more.

## Untyped functions

A function without a typed signature is a bash function, and its parameters have the type `any`. In a [strict file](/docs/levels/), `lsc` asks for a typed signature on each function.
