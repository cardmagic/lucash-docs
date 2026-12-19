---
title: Strict and strong files
description: Choose how much lsc checks with a typed line, lucash.toml, a flag, or LUCASH_LEVEL, and let lucash refuse a file with type errors.
order: 6
---

## Levels

A level tells `lsc` which rules to check. Each level keeps the rules of the levels below it.

| Level | What `lsc` reports | Does lucash run a file with errors? |
|---|---|---|
| `off` | Nothing. The runtime checks still run. | Yes |
| `basic` (default) | Type errors in typed code. An untyped value has the type `any`. | Yes. A runtime check still stops bad data at a typed boundary. |
| `strict` | Also each function without a typed signature, and each new name without a declaration. | No |
| `strong` | Also each value of an unknown type, such as an unquoted string, and code that lsc cannot check, such as `eval`. | No |

At `strict` and `strong`, lucash checks the whole file before it runs. If `lsc` finds an error, lucash prints the errors, runs no line of the file, and exits with status 2.

## Set the level of a file

Put `# typed: strict` or `# typed: strong` on line 1, or on line 2 after the shebang. Bash reads the line as a comment.

```bash file=strict-hosts lsc-errors
#!/usr/bin/env lucash
# typed: strict
check() {
  curl -sf "http://$1:$2/health" > /dev/null
}

port=8080
check web1 "$port"
```

```console
$ lucash strict-hosts
strict-hosts:3:1: error: function `check` has no typed signature
strict-hosts:7:1: error: `port` has no declared type; declare it with var or const
lucash: strict-hosts is strict and has 2 type errors. No line ran.
```

## Strict rules

- A function needs a typed signature.
- A new name needs `var`, `const`, or a declaration command such as `local`. An assignment to a name that `var` declared is allowed.

## Strong rules

- No `eval`, and no `source` or `.`. Use `import`.
- No unquoted expansion that can split into words. A `number` cannot split, so it needs no quotes.
- No unquoted expansion in a pattern: the right side of `==` or `!=` in `[[ … ]]`, and a `case` pattern.
- No command name from an expansion, such as `"$cmd" args`.
- No indirect names, such as `${!name}` and `declare -n`.
- An import comes from a strict or strong module, or from a module with a [declaration file](/docs/modules/#declaration-files).

The rules apply at each depth, also in `$( … )` and `<( … )`.

```bash file=hosts.lsh
export function check(host: string, port: number = 80): boolean {
  curl -sf "http://$host:$port/health" > /dev/null
}
```

```bash file=strong-hosts lsc-errors
#!/usr/bin/env lucash
# typed: strong
import { check } from "./hosts.lsh"

const hosts: string[] = ["web1", "web2"]
for (const host of hosts) {
  check $host || echo "$host is down" >&2
}
```

```console
$ lucash strong-hosts
strong-hosts:3:1: error: module "./hosts.lsh" is not strict or strong; add `# typed: strict` to it
strong-hosts:7:9: error: `$host` can split into words; put it in double quotes
lucash: strong-hosts is strong and has 2 type errors. No line ran.
```

To fix the file, add `# typed: strict` on line 1 of `hosts.lsh` or write `hosts.d.lsh`, and write `"$host"`.

## Set a level for a project or a run

These settings set a lowest level. A file can set a higher level with its `# typed:` line, but not a lower one. The highest level applies.

- **A project:** put `level = "strict"` in the `[types]` table of `lucash.toml`. The project of a file is the nearest `lucash.toml` in the folder of the file or in a parent folder.
- **One run of lucash:** `lucash --strict script.lsh` or `lucash --strong script.lsh`. Put the flag before the script name.
- **One run of lsc:** `lsc --level strong script.lsh`.
- **The environment:** `LUCASH_LEVEL=strong`.

```toml
[types]
level = "strict"
```

The command line and `LUCASH_LEVEL` apply only to script files. An interactive shell ignores them, so that `LUCASH_LEVEL=strong` cannot stop `~/.bashrc`. A `# typed: off` line turns `lsc` off for one file, unless a lowest level is set.

## Allow one error

A comment `# lsc-expect-error: <reason>` on its own line allows each type error on the next line, the same as `// @ts-expect-error` in TypeScript. If the next line has no type error, the comment itself is an error. Thus an old comment cannot stay after a fix.

```bash
# typed: strong
const words: string = "a b"
# lsc-expect-error: the words must split here
printf '%s\n' $words
```
