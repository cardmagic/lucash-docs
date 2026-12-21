export const hallucinationScript = `#!/usr/bin/env lucash
# typed: strong
# rollout.lsh
function scale(service: string, replicas: number): boolean
  requires replicas >= 1 && replicas <= 20
{
  ./scale-service $service "$replicas"
}

const timeout: number = "30s"
scale web --replicas=3
scale api 50`;

export const hallucinationOutput = `$ lucash rollout.lsh
rollout.lsh:7:19: error: \`$service\` can split into words; put it in double quotes
rollout.lsh:10:1: error: \`timeout\` must be a number, but the value is "30s"
rollout.lsh:11:11: error: argument 2 of \`scale\` must be a number, but "--replicas=3" is not a number
rollout.lsh:12:1: error: call of \`scale\` breaks \`requires replicas >= 1 && replicas <= 20\` (line 5)
lucash: rollout.lsh is strong and has 4 type errors. No line ran.`;
