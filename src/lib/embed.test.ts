import { describe, expect, it } from "vitest";
import { STATE_REQUEST, embedState } from "./embed";
import { PLAYGROUND_URL } from "./site";

describe("embedState", () => {
  it("reads the state that the embed page of the playground sends", () => {
    expect(embedState({ origin: PLAYGROUND_URL, data: { source: "lucash-embed", state: "ready" } })).toBe("ready");
    expect(embedState({ origin: PLAYGROUND_URL, data: { source: "lucash-embed", state: "unsupported" } })).toBe(
      "unsupported",
    );
  });

  it("ignores a message from another origin", () => {
    expect(embedState({ origin: "https://example.com", data: { source: "lucash-embed", state: "ready" } })).toBeUndefined();
  });

  it("ignores a message that is not a state of the embed page", () => {
    expect(embedState({ origin: PLAYGROUND_URL, data: { source: "lucash-embed", state: "done" } })).toBeUndefined();
    expect(embedState({ origin: PLAYGROUND_URL, data: { source: "other", state: "ready" } })).toBeUndefined();
    expect(embedState({ origin: PLAYGROUND_URL, data: "ready" })).toBeUndefined();
    expect(embedState({ origin: PLAYGROUND_URL, data: null })).toBeUndefined();
  });

  it("asks the embed page for its state with the request that the playground knows", () => {
    expect(STATE_REQUEST).toEqual({ source: "lucash-embed", request: "state" });
  });
});
