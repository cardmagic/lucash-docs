---
title: Contracts
description: Give a typed function conditions on its arguments and on its outcome with requires and ensures, and let the runtime and lsc check them.
order: 3
since: "0.2.0"
---

## Add a contract

A typed function can have a contract. Put each clause on its own line between the signature and the `{` of the body:

- `requires condition`: each call must meet the condition. The condition can use the parameters.
- `ensures condition`: the function must meet the condition when it returns.

```bash file=scale-web lsc-errors
#!/usr/bin/env lucash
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
- In a function with the return type `boolean`, an `ensures` clause can also use `result`. It is `true` if the status is 0.
- An `ensures` clause sees each parameter with its value at the call, also if the body changes the parameter.

A clause is a lucash expression, and its value must be a `boolean`. It can use `==`, `!=`, `<`, `<=`, `>`, `>=`, `&&`, `||`, `!`, and parentheses.

## Checks during the run

The runtime checks each clause at each call. Each broken clause stops the script with status 2.

A broken `requires` clause is the fault of the caller, so the error is at the call. The line of the clause is in parentheses:

```console
$ lucash scale-web
scaled web to 3
scale-web:11: error: call of `scale` breaks `requires replicas >= 1 && replicas <= 20` (line 4)
```

A broken `ensures` clause is the fault of the function, so the error is at the clause. The error gives the status of the body:

```bash file=backup.lsh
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
backup.lsh:3: error: `backup` breaks `ensures result` (status 1)
```

## Checks before the run

`lsc` finds a broken `requires` clause before the script runs when the arguments of the call are literal text:

```console
$ lsc scale-web
scale-web:11:1: error: call of `scale` breaks `requires replicas >= 1 && replicas <= 20` (line 4)
```

`lsc` also reports a clause that cannot work, at each level except `off`:

```bash file=size.lsh lsc-errors
function size(path: string): number
  requires count > 0
  requires status == 0
  ensures result
{
  du -s "$path"
}
```

```console
$ lsc size.lsh
size.lsh:2:12: error: `count` is not a parameter of `size`
size.lsh:3:12: error: a `requires` clause cannot use `status`: the body has not run
size.lsh:4:11: error: `result` needs the return type boolean
```

## Limits

- No `ensures` clause runs if the body calls `exit`, or if `set -e` stops the script in the body.
- In a function with an `ensures` clause, the body runs in a second function named `__lucash_body_NAME`. In the body, `FUNCNAME[0]` is that name, and `BASH_SOURCE`, `BASH_LINENO`, and `caller` have one more frame.
- A [declaration file](/docs/modules/#declaration-files) does not declare contracts. The runtime still checks the contract of an imported function.
