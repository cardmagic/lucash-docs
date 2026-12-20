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
- `?` marks an optional parameter: `verbose?: boolean`. Without its argument, the parameter is empty text. An optional parameter cannot also have a default value.
- The return type `boolean` is the exit status: 0 is `true`, and each other status is `false`.
- A call stays a bash call. Each argument is text. The runtime converts each argument to the parameter type.

## Checks before the run

`lsc` checks each argument that is literal text. This script passes `http` as a port:

```bash lsc-errors
# check-hosts.lsh
function check(host: string, port: number = 80): boolean {
  curl -sf "http://$host:$port/health" > /dev/null
}

check web1 8080 || echo "web1 is down" >&2
check web1 http
```

`lsc` finds the error before the script runs:

```console
$ lsc check-hosts.lsh
check-hosts.lsh:7:12: error: argument 2 of `check` must be a number, but "http" is not a number
```

## Checks during the run

`lsc` cannot see the value of a variable or the output of a command. Thus the runtime also checks each `number` parameter when the function starts. A wrong value stops the script with status 2:

```bash
# wait.lsh
function wait_for(seconds: number) {
  sleep "$seconds"
}

delay=$(printf soon)
wait_for "$delay"
echo "not reached"
```

```console
$ lucash wait.lsh
wait.lsh:7: error: argument 1 of `wait_for` must be a number, but "soon" is not a number
$ echo $?
2
```

The runtime checks each typed parameter, not only `number`. A type that takes each text, such as `string`, gets no check.

## Functions without parameters

A typed function without parameters needs a return type. Without it, `function cleanup() {` is a bash function.

```bash
function cleanup(): boolean {
  echo "cleaned"
}

cleanup
```

## Rest parameters

A rest parameter `...name: string[]` binds each remaining argument to one element of an array. It is the last parameter, or the parameter before a last `block` parameter. Its type is `string[]`, because each argument is text.

```bash
function run-tests(...arguments: string[]) {
  echo "count ${#arguments[@]}: ${arguments[*]}"
}

run-tests unit integration e2e
```

A function name can have a hyphen after its first character, as in bash, for example `run-tests`. A parameter name is a bash variable name.

## Return values

A typed function returns its standard output, the value that `$(name args)` gives. The return type `boolean` is different: it is the exit status, as for each bash command.

```bash
#!/usr/bin/env lucash
# connect.lsh
function port_of(service: string): number {
  case "$service" in
    https) echo 443 ;;
    ssh) echo 22 ;;
    *) echo "unknown" ;;
  esac
}

function connect(service: string) {
  local port: number = $(port_of "$service")
  echo "connecting to port $port"
}

connect https
connect gopher
```

The runtime checks the value where a [typed variable](/docs/typed-variables/) takes it:

```console
$ lucash connect.lsh
connecting to port 443
connect.lsh:12: error: `port` must be a number, but "unknown" is not a number
```

`lsc` compares the return type of the function with the type of the variable before the run:

```bash lsc-errors
# lookup.lsh
function host_of(service: string): string {
  echo "$service.example.com"
}

function connect(service: string) {
  local port: number = $(host_of "$service")
  echo "connecting to port $port"
}
```

```console
$ lsc lookup.lsh
lookup.lsh:7:3: error: `port` must be a number, but `host_of` returns a string
```

## Optional parameters

```bash
function greet(name: string, verbose?: boolean) {
  echo "$name $verbose"
}

greet world
greet world true
```

## Block parameters

A last parameter of the type `block` takes the name of a function, usually the function of a [block on the call](/docs/data-and-blocks/#blocks-on-calls).

## Contracts

A typed function can also have `requires` and `ensures` clauses. The [contracts page](/docs/contracts/) tells more. The [types page](/docs/types/) lists unions, object types, and aliases.

## Untyped functions

A function without a typed signature is a bash function, and its parameters have the type `any`. In a [strict file](/docs/levels/), `lsc` asks for a typed signature on each function, and a typed function must use its parameter names, not `$1` or `$@`.
