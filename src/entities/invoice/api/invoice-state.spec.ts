import { getInvoice } from "./invoice-api";
import type { InvoiceFetch } from "./invoice-request";

const HTTP_OK = 200;
const HTTP_UNAVAILABLE = 503;
const TERMS = {
  asset: "CASSET",
  amount: "40",
  description: "",
  accountAddress: "GPAYEEACCOUNT",
};

function answer(status: number, body: object): InvoiceFetch {
  return async () => ({
    ok: status === HTTP_OK,
    status,
    text: async () => JSON.stringify(body),
  });
}

function read(fetchInvoice: InvoiceFetch): ReturnType<typeof getInvoice> {
  return getInvoice({
    apiBaseUrl: "https://transfers.example",
    invoiceId: "invoice-1",
    fetchInvoice,
  });
}

describe("Seam: invoice state", () => {
  it("takes the payment state from the server", async () => {
    await expect(
      read(answer(HTTP_OK, { ...TERMS, status: "paid", acceptsPayments: true })),
    ).resolves.toMatchObject({ status: "paid", acceptsPayments: true });
  });

  it("does not confirm payments on a server without them", async () => {
    await expect(read(answer(HTTP_OK, TERMS))).resolves.toMatchObject({
      status: "free",
      acceptsPayments: false,
    });
  });

  it("does not take an outage for an unknown invoice", async () => {
    await expect(read(answer(HTTP_UNAVAILABLE, {}))).rejects.toThrow();
  });
});
