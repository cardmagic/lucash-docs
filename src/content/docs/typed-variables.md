---
title: Typed variables
description: Put a type on a bash variable with local, declare, typeset, or readonly, and let the runtime check each later assignment.
order: 3
since: "0.3.0"
---

## Add a type to a variable

Put a type after the name in `local`, `declare`, `typeset`, or `readonly`. The `= value` part is optional:

```bash lsc-errors
#!/usr/bin/env lucash
# ports.lsh
declare port: number = 8080
readonly limit: number = 10
port=9090
echo "port $port"
port=http
echo "not reached"
```

The value is bash text, as in `declare port=8080`. Bash expands it with the rules of an assignment, so `$(command)` and `"$name"` work, and the text does not split. Use `local` in a function, as in bash.

## Each assignment gets a check

The type stays with the variable for its life. The runtime checks the first value and each later assignment:

- A plain assignment, such as `port=9090` or `port=$(command)`.
- An element assignment, such as `ids[2]=30`.
- `read`, `mapfile`, and `printf -v`.

A value of the wrong type never lands. In a script, the runtime prints the error and stops the script with status 2:

```console
$ lucash ports.lsh
port 9090
ports.lsh:7: error: `port` must be a number, but "http" is not a number
```

At an interactive prompt, the command fails with status 2, and the variable keeps its old value. If the first value is wrong, the variable is not set.

A typed `var` gets the same check. `const` and `var` are on the [data page](/docs/data-and-blocks/).

## Checks before the run

`lsc` checks a literal value in the declaration and in a later plain assignment to the name:

```console
$ lsc ports.lsh
ports.lsh:7:1: error: `port` must be a number, but "http" is not a number
```

`lsc` cannot see a value from a command or from `read`. The runtime checks that value when the script runs:

```bash
#!/usr/bin/env lucash
# answer.lsh
declare count: number = 0
read -r count <<< "forty"
echo "not reached"
```

```console
$ lucash answer.lsh
answer.lsh:4: error: `count` must be a number, but "forty" is not a number
```

## Text that each type accepts

| Type | Accepted text |
|---|---|
| `string` | Any text |
| `number` | A decimal integer or decimal fraction, with an optional sign. Space before or after it does not count. |
| `boolean` | `true` or `false` |
| An array or a record | JSON text of the correct shape |

Space around a number does not count, so `$(wc -l < file)` is a number on macOS, where `wc` puts spaces before the count:

```bash
#!/usr/bin/env lucash
# count-lines.lsh
declare total: number = 0

function count(file: string) {
  local lines: number = $(wc -l < "$file")
  total=$((total + lines))
}

count /etc/hosts
count /etc/shells
echo "total $total"
```

## Typed variables in strict files

In a [strict file](/docs/levels/), `local`, `declare`, and `typeset` need a type. A flag that gives a type is enough, such as `-i` for a `number`, or `-a` and `-A` for arrays.
