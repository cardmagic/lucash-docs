import { PLAYGROUND_URL } from "./site";

export type EmbedState = "ready" | "unsupported";

export interface EmbedEvent {
  origin: string;
  data: unknown;
}

const SOURCE = "lucash-embed";
const STATES: readonly EmbedState[] = ["ready", "unsupported"];

/** The message that asks the embed page of the playground for its state. */
export const STATE_REQUEST = { source: SOURCE, request: "state" } as const;

/** Reads the state from a message of the embed page, and ignores each other message. */
export function embedState(event: EmbedEvent): EmbedState | undefined {
  if (event.origin !== PLAYGROUND_URL) return undefined;
  if (typeof event.data !== "object" || event.data === null) return undefined;
  const message = event.data as Record<string, unknown>;
  if (message.source !== SOURCE) return undefined;
  return STATES.find((state) => state === message.state);
}
