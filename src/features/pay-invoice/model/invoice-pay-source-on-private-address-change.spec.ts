import { invoicePaySourceOnPrivateAddressChange } from "./invoice-pay-gate";

function expectUnchosenSourceFollowsTheDefaultWhenPrivateAddressBecomesActive(): void {
  expect(
    invoicePaySourceOnPrivateAddressChange({
      hasPrivateAddress: true,
      selectedSource: "public",
      sourceChosenByPayer: false,
    }),
  ).toBe("private");
}

function expectPayerChosenPublicSourceStaysWhenPrivateAddressBecomesActive(): void {
  expect(
    invoicePaySourceOnPrivateAddressChange({
      hasPrivateAddress: true,
      selectedSource: "public",
      sourceChosenByPayer: true,
    }),
  ).toBe("public");
}

function expectChosenPrivateSourceFallsBackToPublicWhenPrivateAddressIsGone(): void {
  expect(
    invoicePaySourceOnPrivateAddressChange({
      hasPrivateAddress: false,
      selectedSource: "private",
      sourceChosenByPayer: true,
    }),
  ).toBe("public");
}

describe("invoicePaySourceOnPrivateAddressChange", () => {
  it(
    "selects the private default when the private address becomes active and the payer has not chosen a source",
    expectUnchosenSourceFollowsTheDefaultWhenPrivateAddressBecomesActive,
  );
  it(
    "keeps a payer-chosen public source when the private address becomes active",
    expectPayerChosenPublicSourceStaysWhenPrivateAddressBecomesActive,
  );
  it(
    "falls back to public when the payer chose private and the private address is gone",
    expectChosenPrivateSourceFallsBackToPublicWhenPrivateAddressIsGone,
  );
});
