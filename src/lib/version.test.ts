import { describe, expect, it } from "vitest";
import { isOlder, showsVersionNote } from "./version";

describe("isOlder", () => {
  it("finds an older minor version", () => {
    expect(isOlder("0.1.0", "0.2.0")).toBe(true);
  });

  it("does not find the same version older", () => {
    expect(isOlder("0.2.0", "0.2.0")).toBe(false);
  });

  it("compares each part as a number, not as text", () => {
    expect(isOlder("0.10.0", "0.2.0")).toBe(false);
    expect(isOlder("0.2.0", "0.10.0")).toBe(true);
  });

  it("does not find a newer major version older", () => {
    expect(isOlder("1.0.0", "0.2.0")).toBe(false);
  });

  it("reads a missing part as 0", () => {
    expect(isOlder("0.2", "0.2.0")).toBe(false);
    expect(isOlder("0.1", "0.1.1")).toBe(true);
  });
});

describe("showsVersionNote", () => {
  it("shows the note only while Homebrew installs a version older than the feature", () => {
    expect(showsVersionNote("0.2.0", "0.3.0")).toBe(true);
    expect(showsVersionNote("0.4.0", "0.3.0")).toBe(false);
  });

  it("hides the note when the Homebrew version is not known", () => {
    expect(showsVersionNote(undefined, "0.3.0")).toBe(false);
  });
});
