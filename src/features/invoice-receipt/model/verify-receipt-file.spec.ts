import {
  type InvoiceReceipt,
  MAX_INVOICE_RECEIPT_BYTES,
  serializeInvoiceReceipt,
} from "@/entities/invoice";
import { RECEIPT } from "./receipt-fixture";
import { verifyReceiptFile } from "./verify-receipt-file";

function check(input: {
  content: string;
  invoiceId?: string;
  verify?: (receipt: InvoiceReceipt) => Promise<boolean>;
}) {
  return verifyReceiptFile({
    file: new Blob([input.content]),
    invoiceId: input.invoiceId ?? RECEIPT.invoice.invoiceId,
    verify: input.verify ?? (async () => true),
  });
}

const content = serializeInvoiceReceipt(RECEIPT);

describe("verifyReceiptFile", () => {
  it("returns the receipt the server confirmed", async () => {
    await expect(check({ content })).resolves.toEqual({ receipt: RECEIPT });
  });

  it("keeps the terms away from the server", async () => {
    const verify = jest.fn(async () => true);
    await check({ content, verify });
    const { terms, ...signed } = RECEIPT;
    expect(terms.description).toBe("Coffee");
    expect(verify).toHaveBeenCalledWith(signed);
  });

  it("refuses terms that differ from the signed hashes", async () => {
    const verify = jest.fn(async () => true);
    const terms = { ...RECEIPT.terms, amount: "4" };
    await expect(
      check({ content: JSON.stringify({ ...RECEIPT, terms }), verify }),
    ).resolves.toEqual({ problem: "receiptInvalid" });
    expect(verify).not.toHaveBeenCalled();
  });

  it("refuses a receipt the server does not confirm", async () => {
    await expect(
      check({ content, verify: async () => false }),
    ).resolves.toEqual({ problem: "receiptInvalid" });
  });

  it("refuses a genuine receipt of another invoice without asking", async () => {
    const verify = jest.fn(async () => true);
    await expect(
      check({ content, invoiceId: "invoice-2", verify }),
    ).resolves.toEqual({ problem: "receiptOtherInvoice" });
    expect(verify).not.toHaveBeenCalled();
  });

  it("checks any genuine receipt where the page names no invoice", async () => {
    await expect(
      verifyReceiptFile({
        file: new Blob([content]),
        invoiceId: undefined,
        verify: async () => true,
      }),
    ).resolves.toEqual({ receipt: RECEIPT });
  });

  it("does not call a receipt false when the server is down", async () => {
    await expect(
      check({
        content,
        verify: async () => {
          throw new Error("down");
        },
      }),
    ).resolves.toEqual({ problem: "receiptUnchecked" });
  });

  it("refuses other files", async () => {
    await expect(check({ content: "{" })).resolves.toEqual({
      problem: "receiptInvalid",
    });
    await expect(
      check({ content: JSON.stringify({ ...RECEIPT, version: 1 }) }),
    ).resolves.toEqual({ problem: "receiptInvalid" });
    await expect(
      check({ content: " ".repeat(MAX_INVOICE_RECEIPT_BYTES + 1) }),
    ).resolves.toEqual({ problem: "receiptTooLarge" });
  });
});
