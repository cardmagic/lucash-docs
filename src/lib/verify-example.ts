export const verifyScript = `# typed: strong
# scale.lsh
function scale(replicas: number): boolean
  requires replicas >= 1 && replicas <= 20
{
  ./scale-service web "$replicas"
}

function scale_up(current: number): boolean
  requires current >= 1
{
  const next: number = current + 1
  scale "$next"
}`;

export const verifyFailure = `$ lsc --verify scale.lsh
scale.lsh:13:3: error: cannot prove \`requires replicas >= 1 && replicas <= 20\` at call of \`scale\` (line 4) (exact reals); counterexample: current=20, next=21`;

/** The requires clause of scale_up that makes the proof pass. */
export const verifyClause = "requires current >= 1 && current <= 19";

export const verifyProof = `$ lsc --verify scale.lsh
scale.lsh:13:3: note: proven \`requires replicas >= 1 && replicas <= 20\` at call of \`scale\` (line 4) (exact reals, excluding runtime rounding and overflow)`;
