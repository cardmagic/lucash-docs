---
title: Data, loops, and blocks
description: Declare typed arrays and records with const and var, and walk them with for … of, each blocks, and do blocks.
order: 5
---

## Declare a value

`const` and `var` declare a value with a type:

```bash
const hosts: string[] = ["web1", "web2", "db1"]
var ports: Record<string, number> = { web1: 8080, web2: 8081, db1: 5432 }
var count: number = 0
```

- The types are `string`, `number`, `boolean`, arrays such as `string[]`, and records such as `Record<string, number>`.
- Bash cannot change a `const`. A `var` can change.
- The runtime checks the value against the type. `var count: number = "ten"` stops the script with status 2 and the error `` `count` must be a number, but the value is a string``.

The values stay bash values. An array is a bash indexed array, and a record is a bash associative array, so bash code can read them:

```bash
var ports: Record<string, number> = { web1: 8080, web2: 8081 }
echo "${ports[web1]}"
echo "${!ports[@]}"
```

## Expressions

The value after `=` is a lucash expression. Text in double quotes can hold `$name`, and lucash puts the value of the name in its place:

```bash
const name: string = "web1"
const greeting: string = "hello $name"
echo "$greeting"
```

A `$( … )` in a lucash string runs the command, with the bash rules for quotes and nested substitutions:

```bash
const stamp: string = "build $(date +%Y)"
const user: string = "$(id -un | tr a-z A-Z)"
echo "$stamp by $user"
```

If `lsc` cannot read a value, it reports the value. For example, `const stamp: string = "build $(date +%Y"` gives `cannot read the value of \`stamp\`: the expression ends too early`.

Expressions can compare and combine values. Lucash 0.2.0 added these operators, `true`, `false`, and parentheses. The [install section](/#install) tells which version each way of install gives.

- `==` and `!=` compare two values. They never change the type of a value.
- `<`, `<=`, `>`, and `>=` compare two numbers or two strings.
- `&&`, `||`, and `!` need `boolean` values. `&&` and `||` stop after the left side if it decides the value.
- Parentheses group a part of an expression. A comparison cannot be the operand of a second comparison, so write `(a < b) == c`, not `a < b < c`.

```bash
const ready: boolean = 5 > 3 && !(1 == 2)
echo "$ready"
```

The same operators make the clauses of a [contract](/docs/contracts/).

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

## Filter

`filter` keeps the elements for which a test is true:

```bash
const hosts: string[] = ["web1", "web2", "db1"]
const web = hosts.filter(h => h.startsWith("web"))
web.each { |h| echo "deploy $h" }
```

Today lucash has the methods `filter`, `startsWith`, and `each`. The [language spec](https://github.com/cardmagic/lucash/blob/main/docs/lucash/language.md) lists the methods that come next.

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
