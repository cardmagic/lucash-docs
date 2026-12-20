---
title: Control flow
description: Write if and while with lucash expressions, and keep bash if … then … fi when you need it.
order: 7
since: "0.4.0"
---

## if and while

`if (expression)` and `while (expression)` take a lucash expression. The value must be a `boolean`. Lucash does not change other values into a `boolean`.

```bash
#!/usr/bin/env lucash
var replicas: number = 3
if (replicas > 2) {
  echo "many"
} else if (replicas == 2) {
  echo "two"
} else {
  echo "few"
}

var left: number = 3
while (left > 0) {
  echo "web$left"
  left=$((left - 1))
}
```

A whole `if` or `while` can be on one line:

```bash
#!/usr/bin/env lucash
var replicas: number = 3
if (replicas > 2) { echo "big" } else { echo "small" }
```

- Each form of a block on several lines is on its own line, and a `}` on a later line closes it.
- The one-line form and the form on several lines do not mix.
- In the one-line form, each body is bash text.
- `break` and `continue` work in a `while` loop, as in bash.
- A line without `) {` after the condition stays bash, so `if (cd /tmp && ls); then` keeps its bash meaning.

## Checks

If the expression is not valid, or its value is not a `boolean`, the runtime prints the error. A script stops with status 2:

```bash
#!/usr/bin/env lucash
# if-number.lsh
if (1) {
  echo "x"
}
```

```console
$ lucash if-number.lsh
if-number.lsh:3: error: the condition `1` gives a number, not a boolean
```

`lsc` reports a condition that is not a valid expression:

```bash lsc-errors
#!/usr/bin/env lucash
# if-bad.lsh
if (1 +) {
  echo "x"
}
```

```console
$ lsc if-bad.lsh
if-bad.lsh:3:5: error: cannot read the condition: the expression ends too early
```

`lsc` also [narrows a type](/docs/types/#narrow-a-type) in an `if` branch.

## Bash conditions

Bash lines such as `if … then … fi` still work, also in the body of `for (… of …)` and of a lucash `if`. Use them when the condition is a command, as in bash.
