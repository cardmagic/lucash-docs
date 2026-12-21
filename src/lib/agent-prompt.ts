import { HOMEBREW_COMMAND, INSTALL_SCRIPT_COMMAND, SITE_URL } from "./site";

/** A prompt that a person pastes into a coding agent to set up lucash in a project. */
export const AGENT_PROMPT = `Set up lucash, so that each shell script you write is checked before it runs.

1. If \`lucash --version\` fails, install lucash with \`${HOMEBREW_COMMAND}\`, or with \`${INSTALL_SCRIPT_COMMAND}\`.
2. Ask me where to put the rules below, as a multiple-choice question:
   a. Globally, for all my projects (the default): the global instructions file of your agent, such as ~/.claude/CLAUDE.md for Claude Code or ~/.codex/AGENTS.md for Codex.
   b. Only in this directory: the instructions file of this project, such as AGENTS.md or CLAUDE.md.
   If I do not choose, use a.
3. Add the rules to the file that I chose, and follow them from now on.

## Shell scripts
- Write each shell script that you save as a \`.lsh\` file. Start it with \`#!/usr/bin/env lucash\` and \`# typed: strong\`.
- Give each function typed parameters, such as \`function prune(dir: string, days: number): boolean\`. Pass script arguments such as \`"$1"\` straight to a typed function, which checks them at the call.
- Put a \`requires\` clause on each value that can do damage, such as a path to delete or a count: \`requires dir.startsWith("/srv/app/tmp/") && !dir.includes("..")\`. Resolve a path with \`realpath\` before the call.
- Name each command that the script needs on a \`needs\` line at the start of a line, such as \`needs jq ">=1.7"\`.
- Before you run a script, run \`lsc FILE\`, and fix each error that it reports.
- If \`z3\` is installed, also run \`lsc --verify FILE\`, and fix each counterexample. A "verification skipped" note means no proof: lucash checks that clause only when the script runs. To get a proof, check the values with \`if (...)\` in a typed function before the call.
- Run the script with \`lucash FILE\`. Lucash runs no line of a strong file until the file passes lsc.
- To check a long one-off command, save it in a file and run \`lsc --level strong FILE\`.
- Never add \`# lsc-expect-error\` to get past an error. Fix the code.
- What lucash catches and misses: ${SITE_URL}/docs/agents/
- Reference for agents: ${SITE_URL}/llms.txt`;
