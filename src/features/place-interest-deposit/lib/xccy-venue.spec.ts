import { xccyVenue } from "./xccy-venue";

describe("xccy yield venue", () => {
  it("reads Blend from a wrapper that exposes pool", () => {
    expect(xccyVenue({ poolReadable: true, accountReadable: false })).toBe(
      "blend",
    );
  });

  it("reads XOXNO from a wrapper that exposes an account id", () => {
    expect(xccyVenue({ poolReadable: false, accountReadable: true })).toBe(
      "xoxno",
    );
  });

  it("reads Alula when neither probe answers", () => {
    expect(xccyVenue({ poolReadable: false, accountReadable: false })).toBe(
      "alula",
    );
  });
});
