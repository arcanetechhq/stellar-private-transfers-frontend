import { describe, expect, it } from "@jest/globals";
import { passedLink, passedTextOf } from "./passed-text";

const ORIGIN = "https://arcane.example";
const LONG_TEXT_LENGTH = 5000;

describe("passed text of a shared account", () => {
  it("goes only into the part of a link that browsers do not send", () => {
    const link = new URL(passedLink(ORIGIN, "QVNBMQ") ?? "");
    expect(link.hash).toBe("#QVNBMQ");
    expect(link.pathname + link.search).toBe("/multisig/open");
  });

  it("does not go into a link that is too long", () => {
    expect(passedLink(ORIGIN, "a".repeat(LONG_TEXT_LENGTH))).toBeUndefined();
  });

  it("is read from a link and from a bare text", () => {
    expect(passedTextOf(` ${ORIGIN}/multisig/open#QVNBMQ\n`)).toBe("QVNBMQ");
    expect(passedTextOf("QVNBMQ\n")).toBe("QVNBMQ");
  });
});
