---
title: Strict and strong files
description: Choose how much lsc checks with a typed line, lucash.toml, a flag, or LUCASH_LEVEL, and let lucash refuse a file with type errors.
order: 10
---

## Levels

A level tells `lsc` which rules to check. Each level keeps the rules of the levels below it.

| Level | What `lsc` reports | Does lucash run a file with errors? |
|---|---|---|
| `off` | Nothing. The runtime checks still run. | Yes |
| `basic` (default) | Type errors in typed code. An untyped value has the type `any`. | Yes. A runtime check still stops bad data at a typed boundary. |
| `strict` | Also each function without a typed signature, each new name without a type, `$1` or `$@` in a typed function, and an environment variable without a type. | No |
| `strong` | Also each value of an unknown type, such as an unquoted string, and code that lsc cannot check, such as `eval`. | No |

At `strict` and `strong`, lucash checks the whole file before it runs. If `lsc` finds an error, lucash prints the errors, runs no line of the file, and exits with status 2.

## Set the level of a file

Put `# typed: strict` or `# typed: strong` on line 1, or on line 2 after the shebang. Bash reads the line as a comment.

```bash lsc-errors
#!/usr/bin/env lucash
# typed: strict
# strict-hosts.lsh
check() {
  curl -sf "http://$1:$2/health" > /dev/null
}

port=8080
check web1 "$port"
```

```console
$ lucash strict-hosts.lsh
strict-hosts.lsh:4:1: error: function `check` has no typed signature
strict-hosts.lsh:8:1: error: `port` has no declared type; declare it with var or const
lucash: strict-hosts.lsh is strict and has 2 type errors. No line ran.
```

## Strict rules

- A function needs a typed signature.
- A new name needs `var`, `const`, or a [type](/docs/typed-variables/) on `local`, `declare`, or `typeset`. An assignment to a name that `var` declared is allowed.
- A flag can give the type: `-i` (`number`), `-a` and `-A` (arrays), and `-r` (a constant). `readonly`, `-n`, and an environment variable (`export` or `-x`) need no type.
- A typed function uses its parameter names, not `$1` to `$9`, `${N}`, `$@`, or `$*`. `$0` and `$#` are allowed.
- An environment variable gets a type where the file reads it first, for example `const region: string = "$REGION"`. Later reads need no type. An environment variable is an uppercase name that the file does not declare or set. Shell variables such as `HOME`, `PATH`, and `IFS` have types already.

```bash lsc-errors
#!/usr/bin/env lucash
# typed: strict
# strict-deploy.lsh
function deploy(host: string, port: number) {
  echo "deploying $1 to $REGION"
  local tries=3
  echo "$host:$port, $tries tries"
}

deploy web1 8080
```

```console
$ lucash strict-deploy.lsh
strict-deploy.lsh:5:8: error: `REGION` comes from the environment; give it a type where the file reads it first, as in `const region: string = "$REGION"`
strict-deploy.lsh:5:8: error: a typed function uses its parameter names, not `$1`
strict-deploy.lsh:6:9: error: `tries` has no declared type; add one, as in `local tries: string`
lucash: strict-deploy.lsh is strict and has 3 type errors. No line ran.
```

The fixed file:

```bash
#!/usr/bin/env lucash
# typed: strict
# strict-deploy-fixed.lsh
const region: string = "$REGION"

function deploy(host: string, port: number) {
  local tries: number = 3
  echo "deploying $host:$port to $region, $tries tries"
}

deploy web1 8080
```

## Strong rules

- No `eval`, and no `source` or `.`. Use `import`.
- No unquoted expansion that can split into words. A `number` cannot split, so it needs no quotes.
- No unquoted expansion in a pattern: the right side of `==` or `!=` in `[[ … ]]`, and a `case` pattern.
- No command name from an expansion, such as `"$cmd" args`.
- No indirect names, such as `${!name}` and `declare -n`.
- An import comes from a strict or strong module, or from a module with a [declaration file](/docs/modules/#declaration-files).

The rules apply at each depth, also in `$( … )` and `<( … )`.

```bash
# hosts.lsh
export function check(host: string, port: number = 80): boolean {
  curl -sf "http://$host:$port/health" > /dev/null
}
```

```bash lsc-errors
#!/usr/bin/env lucash
# typed: strong
# strong-hosts.lsh
import { check } from "./hosts.lsh"

const hosts: string[] = ["web1", "web2"]
for (const host of hosts) {
  check $host || echo "$host is down" >&2
}
```

```console
$ lucash strong-hosts.lsh
strong-hosts.lsh:4:1: error: module "./hosts.lsh" is not strict or strong; add `# typed: strict` to it
strong-hosts.lsh:8:9: error: `$host` can split into words; put it in double quotes
lucash: strong-hosts.lsh is strong and has 2 type errors. No line ran.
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

`lucash --posix-bash` turns off the lucash keywords and the gate. Put the flag before the script name or `-c`. After the script name, it is an argument of the script. The [getting started page](/docs/getting-started/#posix-bash) tells more.

## Allow one error

A comment `# lsc-expect-error: <reason>` on its own line allows each type error on the next line, the same as `// @ts-expect-error` in TypeScript. If the next line has no type error, the comment itself is an error. Thus an old comment cannot stay after a fix.

```bash
# typed: strong
const words: string = "a b"
# lsc-expect-error: the words must split here
printf '%s\n' $words
```
