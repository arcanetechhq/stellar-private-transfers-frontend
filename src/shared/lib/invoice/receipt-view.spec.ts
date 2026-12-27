import {
  assessReceiptCommitment,
  receiptViewForViewer,
  type OpenedInvoicePaymentNote,
} from "./receipt-view";

const PAYER_ACCOUNT =
  "GPAYERACCOUNTADDRESS000000000000000000000000000000000000";
const OPENED: OpenedInvoicePaymentNote = {
  asset: "CASSET",
  amount: "40",
  invoiceId: "invoice-1",
  paymentLinkId: "link-1",
  revealedAccountAddress: PAYER_ACCOUNT,
  commitment: "aa".repeat(32),
  secret: "secret",
  nullifier: "nullifier",
};

function expectAStrangerSeesTheUnknownPage(): void {
  expect(
    receiptViewForViewer({
      isOwner: false,
      opened: OPENED,
      commitmentCheck: "matched",
      viewer: "stranger",
    }),
  ).toEqual({ heading: "Unknown link" });
}

function expectTheReceiptShowsAssetAndAmountWithoutReadReceiveOrDescription(): void {
  const view = receiptViewForViewer({
    isOwner: true,
    opened: OPENED,
    commitmentCheck: "matched",
    viewer: "payee",
  });
  expect(view).toEqual({
    heading: "Receipt",
    asset: "CASSET",
    amount: "40",
    invoiceId: "invoice-1",
    paymentLinkId: "link-1",
    revealedAccountAddress: PAYER_ACCOUNT,
    showRead: false,
    showReceive: false,
  });
  expect(view).not.toHaveProperty("description");
}

function expectAMatchingCommitmentShowsTheAddressWithoutWarning(): void {
  const view = receiptViewForViewer({
    isOwner: true,
    opened: OPENED,
    commitmentCheck: "matched",
    viewer: "payee",
  });
  expect(view).toMatchObject({
    heading: "Receipt",
    revealedAccountAddress: PAYER_ACCOUNT,
  });
  expect(view).not.toHaveProperty("addressWarning");
}

function expectAMismatchKeepsTheAddressAndWarnsOnTheReceiptOnly(): void {
  const receipt = receiptViewForViewer({
    isOwner: true,
    opened: OPENED,
    commitmentCheck: "mismatched",
    viewer: "payee",
  });
  expect(receipt).toMatchObject({
    heading: "Receipt",
    revealedAccountAddress: PAYER_ACCOUNT,
    addressWarning: "not confirmed",
  });
}

function expectThePayersOwnPageDoesNotWarn(): void {
  const view = receiptViewForViewer({
    isOwner: true,
    opened: OPENED,
    commitmentCheck: "mismatched",
    viewer: "payer",
  });
  expect(view).toMatchObject({
    heading: "Receipt",
    revealedAccountAddress: PAYER_ACCOUNT,
  });
  expect(view).not.toHaveProperty("addressWarning");
}

function expectCommitmentAssessmentUsesTheOpenedNoteOnly(): void {
  const matched = assessReceiptCommitment({
    opened: OPENED,
    recomputeCommitment: (note) =>
      note.secret === "secret" && note.nullifier === "nullifier"
        ? "aa".repeat(32)
        : "",
  });
  const mismatched = assessReceiptCommitment({
    opened: OPENED,
    recomputeCommitment: (note) =>
      note.secret === "secret" && note.nullifier === "nullifier"
        ? "bb".repeat(32)
        : "",
  });
  expect(matched).toBe("matched");
  expect(mismatched).toBe("mismatched");
}

describe("invoice payment receipt", () => {
  it("shows the unknown page to a stranger", expectAStrangerSeesTheUnknownPage);
  it(
    "shows asset and amount with no Read, no Receive, and no description",
    expectTheReceiptShowsAssetAndAmountWithoutReadReceiveOrDescription,
  );
  it(
    "shows the revealed address with no warning when the commitment matches",
    expectAMatchingCommitmentShowsTheAddressWithoutWarning,
  );
  it(
    "keeps the address and warns only on the receipt when the commitment does not match",
    expectAMismatchKeepsTheAddressAndWarnsOnTheReceiptOnly,
  );
  it(
    "does not warn on the payer's own page",
    expectThePayersOwnPageDoesNotWarn,
  );
  it(
    "recomputes the commitment from the opened note without the payer's private key",
    expectCommitmentAssessmentUsesTheOpenedNoteOnly,
  );
});
