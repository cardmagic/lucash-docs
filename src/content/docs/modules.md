---
title: Modules
description: Split a script into modules with export and import, and give a module its types with a declaration file.
order: 6
---

## Export and import

`export` marks the public names of a file. `import` loads the file one time and binds only the names that it lists.

`hosts.lsh`:

```bash file=hosts.lsh
export function check(host: string, port: number = 80): boolean {
  curl -sf "http://$host:$port/health" > /dev/null
}
```

`check-hosts`:

```bash file=check-hosts
#!/usr/bin/env lucash
import { check } from "./hosts.lsh"

check web1 8080 || echo "web1 is down" >&2
check web2 8081 || echo "web2 is down" >&2
```

- A path that starts with `./` or `../` is relative to the real path of the file that imports it. A symlink to the file does not change where its modules are.
- Lucash loads each module one time, also when several files import it.
- A name can have a hyphen, as a function name can: `import { deploy-web } from "./web.lsh"`.
- `export function`, `export const`, and `export var` mark public names. `export NAME=value` keeps its bash meaning.
- An import can also name a package from a git repository, such as `gh:acme/retry@^1`. The [packages page](/docs/packages/) tells more.

## Import a module for its settings

`import "./settings.lsh"` loads a module for its aliases, variables, and environment, and binds no names. The path starts with `./` or `../` and ends with `.lsh`.

```bash file=settings.lsh
export REGION=us-east-1
retries=3
```

```bash file=deploy.lsh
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

```bash file=rename.lsh
import { check as check_host } from "./hosts.lsh"
import * as hosts from "./hosts.lsh"

check_host web1 8080
hosts.check web2 8081
```

## Calls across modules

`lsc` reads the signatures of an imported module. It checks each call to an imported function, also after `as` and `import * as`. This script passes `http` as a port:

```bash file=check-ports lsc-errors
#!/usr/bin/env lucash
import { check } from "./hosts.lsh"

check web1 http
```

```console
$ lsc check-ports
check-ports:4:12: error: argument 2 of `check` must be a number, but "http" is not a number
```

## Declaration files

A declaration file gives the types of the exports of a module, the same as a `.d.ts` file in TypeScript. The declaration file of `hosts.lsh` is `hosts.d.lsh`, in the same folder:

```bash file=hosts.d.lsh
export function check(host: string, port: number): boolean
```

- Each line is blank, a comment, `export function name(parameters): type` without a body, `export const name: type`, or `export var name: type`.
- `lsc hosts.d.lsh` checks that each line is a declaration, that `hosts.lsh` exports each declared name, and that each declared function has the same parameter types as in the module.
- A [strong file](/docs/levels/) can import a module that is not strict or strong, if the module has a declaration file without errors.
