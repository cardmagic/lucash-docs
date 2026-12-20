import { buildRelease } from "./build-release";
import { compatScore, gitCheckout, isCompatScore, type Checkout, type CompatScore } from "./compat";
import { lastKnown } from "./last-known";

interface BuildCompatOptions {
  checkout?: Checkout;
  fetcher?: typeof fetch;
}

let pending: Promise<CompatScore | undefined> | undefined;

async function score({ checkout = gitCheckout, fetcher = fetch }: BuildCompatOptions): Promise<CompatScore | undefined> {
  const release = await buildRelease(fetcher);
  const measured = await compatScore(release?.tag ?? "main", checkout);
  return measured ?? lastKnown("compat.json", isCompatScore, fetcher);
}

export function buildCompat(options: BuildCompatOptions = {}): Promise<CompatScore | undefined> {
  pending ??= score(options);
  return pending;
}
