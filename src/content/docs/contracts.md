---
title: Contracts
description: Give a typed function conditions on its arguments and on its outcome with requires and ensures, and let the runtime and lsc check them.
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

`lsc` finds a broken `requires` clause before the script runs when the arguments of the call are literal text:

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

## Limits

- No `ensures` clause runs if the body calls `exit`, or if `set -e` stops the script in the body.
- If an `ensures` clause uses `result` and the return type is not `boolean`, lucash keeps the output of the body until the body returns, and then writes it. The output does not stream. The body still runs in the current shell, so its changes to variables stay.
- In a function with an `ensures` clause, the body runs in a second function named `__lucash_body_NAME`. In the body, `FUNCNAME[0]` is that name, and `BASH_SOURCE`, `BASH_LINENO`, and `caller` have one more frame.
- A [declaration file](/docs/modules/#declaration-files) does not declare contracts. The runtime still checks the contract of an imported function.
