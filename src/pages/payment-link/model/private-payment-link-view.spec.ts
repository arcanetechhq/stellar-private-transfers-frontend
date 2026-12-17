import { privatePaymentLinkView } from "./private-payment-link-view";

describe("Seam: owner reads a private payment link", () => {
  it("shows the sealed private note without payment facts that were not returned", () => {
    const view = privatePaymentLinkView({
      known: true,
      kind: "private note",
      encryptedData: "aabb",
      ephemeralX: "ex",
      ephemeralY: "ey",
      commitment: "cc",
    });

    expect(view).toEqual({
      heading: "private note",
      encryptedData: "aabb",
    });
    expect(view).not.toHaveProperty("amount");
    expect(view).not.toHaveProperty("accountAddress");
    expect(view).not.toHaveProperty("privateAddress");
  });

  it("shows the same unknown link when the read is refused", () => {
    expect(privatePaymentLinkView({ known: false })).toEqual({
      heading: "Unknown link",
    });
  });
});
