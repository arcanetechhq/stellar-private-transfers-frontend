import { invoicePageView } from "./invoice-page-view";

const ASSET = "CASSET";
const AMOUNT = "40";
const DESCRIPTION = "Coffee and a croissant";

function expectKnownInvoiceShowsTheThreeFieldsAndNoAccount(): void {
  const view = invoicePageView({
    known: true,
    asset: ASSET,
    amount: AMOUNT,
    description: DESCRIPTION,
    addressReveal: true,
  });

  expect(view).toEqual({
    heading: "Invoice",
    asset: ASSET,
    amount: AMOUNT,
    description: DESCRIPTION,
    addressReveal: true,
  });
  expect(view).not.toHaveProperty("accountAddress");
  expect(view).not.toHaveProperty("privateAddress");
}

function expectEmptyDescriptionIsKept(): void {
  const view = invoicePageView({
    known: true,
    asset: ASSET,
    amount: AMOUNT,
    description: "",
    addressReveal: true,
  });

  expect(view).toEqual({
    heading: "Invoice",
    asset: ASSET,
    amount: AMOUNT,
    description: "",
    addressReveal: true,
  });
}

function expectUnknownInvoiceShowsTheUnknownHeadingOnly(): void {
  const view = invoicePageView({ known: false });

  expect(view).toEqual({ heading: "Unknown invoice" });
  expect(view).not.toHaveProperty("asset");
  expect(view).not.toHaveProperty("amount");
  expect(view).not.toHaveProperty("description");
}

describe("invoicePageView", () => {
  it(
    "shows asset, amount and description for a known invoice, and no account",
    expectKnownInvoiceShowsTheThreeFieldsAndNoAccount,
  );
  it("keeps an empty description as the invoice description", expectEmptyDescriptionIsKept);
  it(
    "shows only the unknown heading when the read was refused",
    expectUnknownInvoiceShowsTheUnknownHeadingOnly,
  );
});
