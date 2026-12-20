---
title: Data, loops, and blocks
description: Declare typed arrays and records with const and var, write lucash expressions, walk values with for … of and each, and pass a block to a call.
order: 6
---

## Declare a value

`const` and `var` declare a value with a type:

```bash
const hosts: string[] = ["web1", "web2", "db1"]
var ports: Record<string, number> = { web1: 8080, web2: 8081, db1: 5432 }
var count: number = 0
```

- The [types page](/docs/types/) lists each type form.
- Bash cannot change a `const`. A `var` can change.
- The runtime checks the value against the type. `var count: number = "ten"` stops the script with status 2 and the error `` `count` must be a number, but the value is a string``.

The values stay bash values. An array is a bash indexed array, and a record is a bash associative array, so bash code can read them:

```bash
var ports: Record<string, number> = { web1: 8080, web2: 8081 }
echo "${ports[web1]}"
echo "${!ports[@]}"
```

A nested array or record goes into its bash element as JSON text. `${name@J}` gives the JSON text of the whole variable:

```bash
#!/usr/bin/env lucash
const hosts: string[] = ["web1", "web2"]
echo "${hosts@J}"
const m = [[1, 2], [3]]
echo "${m[0]}"
```

`${name@J}` is a lucash form. Bash rejects the `J` operator. A bash array gives a JSON array of strings.

## Expressions

The value after `=` is a lucash expression. Text in double quotes can hold `$name` and `${expression}`:

```bash
const name: string = "web1"
const greeting: string = "hello $name"
echo "$greeting"
const hosts: string[] = ["web1", "web2", "db1"]
const n: number = hosts.length
echo "$n"
```

A `'raw text'` string has no variables and no escapes, as in bash.

A `$( … )` in a lucash string runs the command, with the bash rules for quotes and nested substitutions:

```bash
const stamp: string = "build $(date +%Y)"
const user: string = "$(id -un | tr a-z A-Z)"
echo "$stamp by $user"
```

Put `$( … )` in quotes in a lucash expression. `const user: string = $(id -un)` is not a valid expression.

If `lsc` cannot read a value, it reports the value. For example, `const stamp: string = "build $(date +%Y"` gives `cannot read the value of \`stamp\`: the expression ends too early`.

Expressions can compare and combine values. Lucash 0.2.0 added `==`, `!=`, `<`, `<=`, `>`, `>=`, `&&`, `||`, `!`, `true`, `false`, and parentheses. Lucash 0.4.0 added the other operators and forms of this section.

- `+`, `-`, `*`, `/`, and `%` need two numbers. `+` also joins two strings. `"3" + 1` is an error.
- A whole number stays exact. A number with a fraction is a 64-bit float: `0.1 + 0.2` is `0.30000000000000004`.
- `==` and `!=` compare two values. They never change the type of a value.
- `<`, `<=`, `>`, and `>=` compare two numbers or two strings.
- `&&`, `||`, and `!` need `boolean` values. `&&` and `||` stop after the left side if it decides the value.
- `a ?? b` gives `a` unless `a` is `null`. Then it gives `b`.
- `condition ? a : b` gives `a` if the condition is `true`, and `b` if it is `false`.
- `typeof value` gives `"string"`, `"number"`, `"boolean"`, `"null"`, or `"object"`.
- Parentheses group a part of an expression. A comparison cannot be the operand of a second comparison, so write `(a < b) == c`, not `a < b < c`.

```bash
const ready: boolean = 5 > 3 && !(1 == 2)
echo "$ready"
const sum: number = 1 + 2 * 3
echo "$sum"
```

Access uses `record.key`, `array[0]`, `record["key"]`, and `value?.key`. A missing key or an index outside the array gives `null`. `length` is a property: `hosts.length` and `name.length`.

A call in an expression runs a function and converts its output to the return type:

```bash
#!/usr/bin/env lucash
function port_of(service: string): number {
  echo 443
}
const port: number = port_of("https") + 1
echo "$port"
```

The same operators make the clauses of a [contract](/docs/contracts/) and the conditions of [control flow](/docs/control-flow/).

## Methods

Methods have the names and the meaning of TypeScript. No method changes its value. Each method gives a new value.

Arrays have `map`, `filter`, `reduce`, `find`, `some`, `every`, `includes`, `join`, `slice`, `sort`, and `each`. Strings have `split`, `trim`, `startsWith`, `endsWith`, `includes`, `toUpperCase`, and `toLowerCase`. Records have `keys`, `values`, and `entries`.

```bash
#!/usr/bin/env lucash
const hosts: string[] = ["web1", "db1", "web2"]
const web = hosts.filter(h => h.startsWith("web"))
echo "${web@J}"
const found = hosts.find(h => h.startsWith("db"))
echo "$found"
const joined = hosts.join(",")
echo "$joined"
```

`record.keys` without parentheses reads the key `keys`. A method needs its parentheses. Put a method call in a lucash expression, not in a bash expansion such as `"${ports.keys()@J}"`.

## Loop with for … of

```bash
const hosts: string[] = ["web1", "web2"]
for (const host of hosts) {
  echo "checking $host"
}
```

Bash lines such as `if … then … fi` work in the body. Lucash changes the loop into a bash `for` loop.

## Blocks

A declared name has methods. `each` runs a block for each element. A block on one line uses braces:

```bash
const web = ["web1", "web2"]
web.each { |h| ./deploy.sh "$h" }
```

A chain can end with `.each`:

```bash
#!/usr/bin/env lucash
const hosts: string[] = ["web1", "web2", "db1"]
hosts.filter(h => h.startsWith("web")).each { |h| echo "deploy $h" }
```

A block over several lines can use braces, or `do` and `done`, the words of a bash loop:

```bash
const hosts: string[] = ["web1", "web2"]
hosts.each do |h|
  awk -v host="$h" '{
    print host ": " $2
  }' "$h.log"
done
```

Lucash finds the end of a brace block by the bash rules for words. A `}` in quotes, in a comment, or in a heredoc does not end the block.

## Blocks on calls

A function can take a block as its last argument. The function decides when the block runs, and how often. The last parameter has the type `block`.

```bash file=retry.lsh
export function retry(times: number, body: block): boolean {
  for ((attempt = 1; attempt <= times; attempt++)); do
    "$body" && return 0
  done
  return 1
}
```

```bash file=run-retry
#!/usr/bin/env lucash
import { retry } from "./retry.lsh"

retry 2 do
  echo "try"
  true
done

retry 2 { echo "once"; true; }
```

- A block on a call starts after a name that `import` bound, or after a typed function of the file whose last parameter is a `block`.
- A call without a block stops with the error `` `retry` needs a block: add `do … done` ``.
- A `block` parameter can come after a rest parameter: `function it(name: string, ...options: string[], body: block)`.
- The runtime checks that the argument names a function.

## The declared-name rule

`web.each` is a method call only because `const` declared `web`. Without that declaration, `web.each` is an ordinary command name, as in bash. Thus old scripts keep their meaning.

## A full example

```bash
#!/usr/bin/env lucash
const hosts: string[] = ["web1", "web2", "db1"]
var ports: Record<string, number> = { web1: 8080, web2: 8081, db1: 5432 }

function check(host: string, port: number = 80): boolean {
  curl -sf "http://$host:$port/health" > /dev/null
}

for (const host of hosts) {
  if ! check "$host" "${ports[$host]}"; then
    echo "$host is down" >&2
  fi
}

const web = hosts.filter(h => h.startsWith("web"))
web.each { |h| ./deploy.sh "$h" }
```
