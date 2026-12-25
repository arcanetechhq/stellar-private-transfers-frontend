import { invoicePageView } from "./invoice-page-view";

const ASSET = "CASSET";
const AMOUNT = "40";
const DESCRIPTION = "Coffee and a croissant";
const EXPIRES_AT = "2026-12-24T12:00:00.000Z";

function expectKnownInvoiceShowsTheThreeFieldsAndNoAccount(): void {
  const view = invoicePageView({
    known: true,
    asset: ASSET,
    amount: AMOUNT,
    description: DESCRIPTION,
    addressReveal: true,
    accountAddress: "GPAYEEACCOUNT",
    expiresAt: EXPIRES_AT,
  });

  expect(view).toEqual({
    heading: "Invoice",
    asset: ASSET,
    amount: AMOUNT,
    description: DESCRIPTION,
    addressReveal: true,
    accountAddress: "GPAYEEACCOUNT",
    expiresAt: EXPIRES_AT,
  });
  expect(view).not.toHaveProperty("privateAddress");
}

function expectEmptyDescriptionIsKept(): void {
  const view = invoicePageView({
    known: true,
    asset: ASSET,
    amount: AMOUNT,
    description: "",
    addressReveal: true,
    accountAddress: "GPAYEEACCOUNT",
    expiresAt: undefined,
  });

  expect(view).toEqual({
    heading: "Invoice",
    asset: ASSET,
    amount: AMOUNT,
    description: "",
    addressReveal: true,
    accountAddress: "GPAYEEACCOUNT",
    expiresAt: undefined,
  });
}

function expectUnknownInvoiceShowsTheUnknownHeadingOnly(): void {
  const view = invoicePageView({ known: false, expired: false });

  expect(view).toEqual({ heading: "Unknown invoice" });
  expect(view).not.toHaveProperty("asset");
  expect(view).not.toHaveProperty("amount");
  expect(view).not.toHaveProperty("description");
}

function expectExpiredInvoiceShowsTheExpiredHeadingOnly(): void {
  const view = invoicePageView({ known: false, expired: true });

  expect(view).toEqual({ heading: "Expired invoice" });
  expect(view).not.toHaveProperty("asset");
  expect(view).not.toHaveProperty("amount");
  expect(view).not.toHaveProperty("description");
}

describe("invoicePageView", () => {
  it(
    "shows asset, amount, description and payee account for a known invoice",
    expectKnownInvoiceShowsTheThreeFieldsAndNoAccount,
  );
  it(
    "keeps an empty description as the invoice description",
    expectEmptyDescriptionIsKept,
  );
  it(
    "shows only the unknown heading when the read was refused",
    expectUnknownInvoiceShowsTheUnknownHeadingOnly,
  );
  it(
    "shows only the expired heading when the invoice has expired",
    expectExpiredInvoiceShowsTheExpiredHeadingOnly,
  );
});
