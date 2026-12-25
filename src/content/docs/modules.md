---
title: Modules
description: Split a script into modules with export and import, give a module its types with a declaration file, and run a local WebAssembly program with std:wasm.
order: 8
---

## Export and import

`export` marks the public names of a file. `import` loads the file one time and binds only the names that it lists.

```bash
# hosts.lsh
export function check(host: string, port: number = 80): boolean {
  curl -sf "http://$host:$port/health" > /dev/null
}
```

```bash
#!/usr/bin/env lucash
# check-web.lsh
import { check } from "./hosts.lsh"

check web1 8080 || echo "web1 is down" >&2
check web2 8081 || echo "web2 is down" >&2
```

- A path that starts with `./` or `../` is relative to the real path of the file that imports it. A symlink to the file does not change where its modules are.
- Lucash loads each module one time, also when several files import it.
- A name can have a hyphen, as a function name can: `import { deploy-web } from "./web.lsh"`.
- `export function`, `export const`, `export var`, and `export type` mark public names. `export NAME=value` keeps its bash meaning.
- An import can also name a package from a git repository, such as `gh:acme/retry@^1`. The [packages page](/docs/packages/) tells more.

## Import a module for its settings

`import "./settings.lsh"` loads a module for its aliases, variables, and environment, and binds no names. The path starts with `./` or `../` and ends with `.lsh`.

```bash
# settings.lsh
export REGION=us-east-1
retries=3
```

```bash
# deploy.lsh
import "./settings.lsh"

echo "region $REGION, retries $retries"
```

## Imports through source and in ~/.lucashrc

- `source` runs a file in the current scope, as in bash. Thus an import in a file that `source` reads also binds its names for the file that sources it.
- An import in a startup file of an interactive shell, such as `~/.lucashrc`, binds its names for the prompt. Each name becomes a global function, so `type`, `declare -f`, and completion know it.

## Private names

Each other function of a module stays private. Two modules can each have a function named `log`, and a module function always calls the `log` of its own module.

## Rename and namespaces

`as` gives an import another name. `import * as` binds each export with a prefix:

```bash
# rename.lsh
import { check as check_host } from "./hosts.lsh"
import * as hosts from "./hosts.lsh"

check_host web1 8080
hosts.check web2 8081
```

## Calls across modules

`lsc` reads the signatures of an imported module. It checks each call to an imported function, also after `as` and `import * as`. This script passes `http` as a port:

```bash lsc-errors
#!/usr/bin/env lucash
# check-ports.lsh
import { check } from "./hosts.lsh"

check web1 http
```

```console
$ lsc check-ports.lsh
check-ports.lsh:5:12: error: argument 2 of `check` must be a number, but "http" is not a number
```

## Declaration files

A declaration file gives the types of the exports of a module, the same as a `.d.ts` file in TypeScript. The declaration file of `hosts.lsh` is `hosts.d.lsh`, in the same folder:

```bash
# hosts.d.lsh
export function check(host: string, port: number): boolean
```

- Each line is blank, a comment, `export function name(parameters): type` without a body, `export const name: type`, `export var name: type`, `export type Name = type`, or `command name(parameters): type`.
- A function declaration can have `requires` and `ensures` lines after it, the same as a function with a [contract](/docs/contracts/).
- `lsc hosts.d.lsh` checks that each line is a declaration or a clause, that `hosts.lsh` exports each declared name, and that each declared function has the same parameter types and the same clauses as in the module.
- A [strong file](/docs/levels/) can import a module that is not strict or strong, if the module has a declaration file without errors.
- The runtime does not read declaration files.

For example, `check` in `hosts.lsh` has the clause `requires port > 0 && port <= 65535`, but `hosts.d.lsh` has only `requires port > 0` on line 3:

```console
$ lsc hosts.d.lsh
hosts.d.lsh:2:1: error: `check` has the clauses `requires port > 0 && port <= 65535` in hosts.lsh, but `requires port > 0` here
```

## Declarations of commands

A declaration file can also give the types of external commands, such as `nproc` or `sleep`. `lsc` reads the types. The runtime does not check the arguments or the output of an external command.

```bash
# tools.d.lsh
command nproc(): number
command sleep(seconds: number): boolean
```

```bash lsc-errors
#!/usr/bin/env lucash
# show-cores.lsh
import "./tools.d.lsh"

function show() {
  local cores: number = $(nproc)
  echo "$cores"
}

show
sleep soon
```

```console
$ lsc show-cores.lsh
show-cores.lsh:11:7: error: argument 1 of `sleep` must be a number, but "soon" is not a number
```

A file gets the commands of a declaration file in two ways:

1. An import of the file: `import "./tools.d.lsh"`. The import binds no names. The runtime loads nothing for it.
2. `declarations = ["types/tools.d.lsh"]` in the `[types]` table of `lucash.toml`. The commands apply to each file of the project.

A declaration file with only `command` lines belongs to no module.

## Run a WebAssembly program with `std:wasm`

Lucash 0.10.0 added the standard module `std:wasm`. It runs a local `.wasm` program as machine code. Use it for a program that is too large or too slow for the shell. Use an extension package for a small function from another person: that package has strict limits, such as 1,000,000 fuel units for each call.

```bash
# typed: strong
# run-count.lsh
import { wasm-run } from "std:wasm"

wasm-run ./count.wasm 8 1000 --file ./large.txt
```

`std:wasm` exports `wasm-run(module: string, ...words: string[]): boolean`.

- Each word is a signed 64-bit whole number, or `--file PATH`. `--file` can come at any place among the words.
- The exit status is the status of the program. An error or a trap gives status 2.
- The module must export `memory`, `main` with no parameter, and `worker` with one `i64` parameter. `main` and `worker` each return an `i64`.

A program can import only these functions, and shared memories, from the module `lucash`. It has no other access to files, and no access to the network, the environment, or other programs.

| Function | What it does |
|---|---|
| `read(file, position, start, length)` | Reads bytes of a file into `memory`. |
| `write(stream, start, length)` | Writes bytes of `memory` to stream 1 or 2. |
| `parameter(number)` | Gives a whole number of the command. |
| `run(count)` | Runs `worker` in 1 to 256 threads. A worker cannot start workers. |
| `claim()` | Gives the next whole number, from 0. Two workers never get the same number. |
| `finish(status)` | Stops the program or the worker. |

- Each worker has private memories. Only the shared memories are common.
- A worker that fails starts again while the workers still claim numbers. Its status stays in the result.
- A worker that ends with a negative status starts again with new private memories, if it claimed a number since its start. This status is not a failure.
- After a worker traps, no new worker starts, and the status of the program is 2.

There is no time limit and no fuel limit. Run only a program that you trust. `wasm-run` works on 64-bit ARM and x86 Linux, macOS, and Windows. It gives an error on each other platform and in the WASI build. The [language spec](https://github.com/lucash-org/lucash/blob/main/docs/lucash/language.md#124-stdwasm) tells more.
