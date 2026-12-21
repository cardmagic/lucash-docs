export const gateScript = `#!/usr/bin/env lucash
# typed: strong
# cleanup.lsh
function cleanup(dir: string, days: number): boolean
  requires dir.startsWith("/srv/app/tmp/")
  requires days >= 7
{
  find "$dir" -type f -mtime "+$days" -delete
}

cleanup /srv/app/tmp/build 30
cleanup / 0`;

export const gateOutput = `$ lucash cleanup.lsh
cleanup.lsh:12:1: error: call of \`cleanup\` breaks \`requires days >= 7\` (line 6)
cleanup.lsh:12:1: error: call of \`cleanup\` breaks \`requires dir.startsWith("/srv/app/tmp/")\` (line 5)
lucash: cleanup.lsh is strong and has 2 type errors. No line ran.`;

export const injectScript = `#!/usr/bin/env lucash
# typed: strong
# push.lsh
const branch: string = "$BRANCH"
const tool: string = "$TOOL"
eval "git push origin $branch"
"$tool" push origin "$branch"
git push origin $branch`;

export const injectOutput = `$ lucash push.lsh
push.lsh:6:1: error: \`eval\` is not allowed in a strong file
push.lsh:7:1: error: the command name \`"$tool"\` comes from an expansion; use a fixed name
push.lsh:8:17: error: \`$branch\` can split into words; put it in double quotes
lucash: push.lsh is strong and has 3 type errors. No line ran.`;
