import { describe, expect, it } from "@jest/globals";
import { passwordIssue } from "./copy-password";

describe("password of a copy", () => {
  it("is long enough and typed twice", () => {
    const good = "four plain words";
    expect(passwordIssue({ first: "short", second: "short" })).toBe(
      "copyPasswordShort",
    );
    expect(passwordIssue({ first: good, second: "" })).toBe(
      "copyPasswordDifferent",
    );
    expect(passwordIssue({ first: good, second: good })).toBeUndefined();
  });
});
