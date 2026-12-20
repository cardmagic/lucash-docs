---
title: Types
description: Name a type with type, use unions and object types, and let lsc narrow a type in an if branch.
order: 5
since: "0.4.0"
---

## Name a type

`type Name = T` gives a name to a type. The line is lucash only when `=` is the third word, so `type ls` stays the bash builtin.

```bash
type Port = number
type Stage = "build" | "deploy"
type Server = { host: string; port: Port }

function deploy(stage: Stage, server: Server) {
  echo "$stage ${server[host]} ${server[port]}"
}

deploy build '{"host":"web1","port":8080}'
```

- The name is a bash variable name. It cannot be `string`, `number`, `boolean`, `null`, `any`, `unknown`, `block`, `true`, `false`, or `Record`.
- An alias can use only the aliases before it. An alias cannot refer to itself.
- An error shows the type of an alias, not its name.

## Type forms

| Form | Meaning |
|---|---|
| `string`, `number`, `boolean` | Text, a number, or `true` and `false` |
| `null` | No value |
| `block` | The name of a function that a [block on a call](/docs/data-and-blocks/#blocks-on-calls) gives |
| `"web1"`, `8080`, `true` | A literal type: one exact value |
| `T[]` | An array whose elements have the type `T` |
| `Record<K, V>` | A record whose keys have the type `K` and whose values have the type `V` |
| `{ host: string; port?: number }` | An object type: a record with these fields |
| `A \| B` | A union: a value of `A` or a value of `B` |
| `Name` | A type alias |
| `any` | Each value, with no checks |
| `unknown` | Each value. A use of the value needs a check first. |

- `[]` binds closer than `|`. Thus `string | number[]` is a string or an array of numbers.
- `?` after a field name makes the field optional. `null` is not a value of `port?: number`.
- A field name that is not a bash variable name needs quotes: `{ "content-type": string }`.

## Convert text to a type

A typed parameter, a typed variable, and a `const` or `var` with a type convert text:

| Type | Accepted text |
|---|---|
| `string` | Any text |
| `number` | A decimal integer or decimal fraction, with an optional sign. Space before or after it does not count. |
| `boolean` | `true` or `false` |
| `null` | Empty text, and the text `null` |
| A literal type | The exact text |
| An array, a record, or an object type | JSON text of the correct shape |
| A union | The text that the first member accepts |
| `any`, `unknown` | Any text |

A literal such as `"x"` keeps the type `string`, so `const port: number = "x"` is a type error. Text with an expansion converts, because outside data comes in there:

```bash
#!/usr/bin/env lucash
line='["web1", "db1"]'
const hosts: string[] = "$line"
echo "${hosts[0]} ${hosts[1]}"
```

A union takes the first member that accepts the text. Thus `string | number` with the text `3` is a `string`, and `number | string` with the same text is a `number`.

## unknown

`unknown` accepts each value. `lsc` refuses a use of that value as a more specific type until a check narrows it:

```bash lsc-errors
#!/usr/bin/env lucash
# unknown.lsh
var value: unknown = 3
const n: number = value
```

```console
$ lsc unknown.lsh
unknown.lsh:4:1: error: `n` must be a number, but the value is unknown
```

## Narrow a type

`lsc` narrows a type in an `if` branch. `x != null` removes `null`. `typeof x == "kind"` keeps only the members of that kind. The kinds are `"string"`, `"number"`, `"boolean"`, `"null"`, and `"object"`.

```bash
#!/usr/bin/env lucash
var port: number | null = null
if (port != null) {
  const next: number = port
  echo "$next"
} else {
  const missing: null = port
  echo "none"
}
```

Without the check, `lsc` reports the assignment:

```bash lsc-errors
#!/usr/bin/env lucash
# narrow.lsh
var port: number | null = 8080
const next: number = port
```

```console
$ lsc narrow.lsh
narrow.lsh:4:1: error: `next` must be a number, but the value is number | null
```

- `} else {` narrows with the opposite condition.
- In a condition with `&&`, each part must narrow a name. A condition with `||` does not narrow.
- A branch on one line, `if (…) { … }`, does not narrow.
- Narrowing exists only in `lsc`. The runtime checks each value against the declared type.

Put `typeof` in a lucash expression, such as the value of a `const` or the condition of `if (…)`. In a bash line such as `echo "$(typeof port)"`, bash runs a command named `typeof`.

## Export a type

`export type Name = T` lets another file import the alias. The [modules page](/docs/modules/) tells more.
