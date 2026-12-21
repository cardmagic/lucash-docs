import { HOMEBREW_COMMAND, INSTALL_SCRIPT_COMMAND, SITE_URL } from "./site";

/** The URL of the rules that the agent prompt adds to an instructions file. */
export const AGENT_RULES_URL = `${SITE_URL}/agent-rules.md`;

/** A short prompt that a person pastes into a coding agent to set up lucash. */
export const AGENT_PROMPT = `Set up lucash, so that each shell script that you save is checked before it runs.

1. If \`lucash --version\` fails, install lucash with \`${HOMEBREW_COMMAND}\`, or with \`${INSTALL_SCRIPT_COMMAND}\`.
2. Ask me where the rules go, as a multiple-choice question: a. Globally, for all my projects (the default): your global instructions file, such as ~/.claude/CLAUDE.md or ~/.codex/AGENTS.md. b. Only in this directory: the instructions file of this project. If I do not choose, use a.
3. Get the rules with \`curl -fsSL ${AGENT_RULES_URL}\`. Add them with no change to the file that I chose, in place of an old \`## Shell scripts (lucash)\` section if the file has one. Follow them from now on.`;

/** The rules for shell scripts that an agent adds to its instructions file. */
export const AGENT_RULES = `## Shell scripts (lucash)
- Write each shell script that you save as a \`.lsh\` file, in the form of this template. A function body is normal bash: quote each expansion, and give each new name a type, such as \`local count: number = 0\` or \`local -a files\`. \`: boolean\` is the exit status of the function. You do not need to read the lucash docs for a script like this one.

\`\`\`bash
#!/usr/bin/env lucash
# typed: strong
# prune.lsh
needs find

function prune(dir: string, days: number): boolean
  requires dir != "/" && !dir.includes("..")
  requires days >= 1 && days % 1 == 0
{
  local -a files
  mapfile -t files < <(find "$dir" -maxdepth 1 -type f -name '*.log' -mmin "+$((days * 1440))")
  local count: number = 0
  for file in "\${files[@]}"; do
    rm -- "$file"
    count=$((count + 1))
  done
  echo "removed $count files"
}

if (( $# != 2 )); then
  echo "usage: prune.lsh DIR DAYS" >&2
  exit 64
fi
prune "$1" "$2"
\`\`\`

- Put a \`requires\` clause on each value that can do damage, such as a path to delete, a count, or an age. A \`number\` accepts 2.5, so require a whole number where the command needs one, as the template does. Resolve a path with \`realpath\` before the call, so that a symlink cannot get past the check. Check the argument count, then pass script arguments such as \`"$1"\` straight to a typed function, which checks them at the call.
- Name each command that a machine can lack, such as \`jq\`, on a \`needs\` line at the start of a line.
- Write the whole script first. Do not test bash forms in a prototype. Run \`lsc FILE\` and fix each error. Then run the script with \`lucash FILE\`. Lucash runs no line of a strong file until the file passes lsc. If a bash form fails in lucash, change it to a simpler form.
- To check a long one-off command, save it in a file and run \`lsc --level strong FILE\`.
- Test a script that deletes or changes files only on fake files: in the folder that the user names, or else in a new folder from \`mktemp -d\`.
- If \`z3\` is installed, you can also run \`lsc --verify FILE\` and fix each counterexample. A "verification skipped" note is fine: do not rewrite a script only to get a proof.
- Never add \`# lsc-expect-error\` to get past an error. Fix the code.
- Read ${SITE_URL}/llms.txt only when lsc reports an error that you do not understand. What lucash catches and misses: ${SITE_URL}/docs/agents/`;
