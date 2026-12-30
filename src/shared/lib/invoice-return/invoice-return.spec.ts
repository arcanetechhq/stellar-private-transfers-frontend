import { readInvoiceReturn } from "./index";

describe("readInvoiceReturn", () => {
  it("keeps the key of the link", () => {
    const invoiceReturn = { pathname: "/pay/abc/confirm", hash: "#key" };
    expect(readInvoiceReturn({ invoiceReturn })).toEqual(invoiceReturn);
  });

  it("leads nowhere but to an invoice", () => {
    expect(
      readInvoiceReturn({ invoiceReturn: { pathname: "//evil", hash: "" } }),
    ).toBeUndefined();
    expect(readInvoiceReturn(null)).toBeUndefined();
  });
});
