import { sealTerms } from "../lib/sealed-terms";
import { getInvoice } from "./invoice-api";

const HTTP_OK = 200;
const PARTIES = { accountAddress: "GPAYEE", asset: "CASSET" };
const TERMS = { amount: "40.5", description: "Кофе ☕" };
const INVOICE = { ...PARTIES, ...TERMS };

function read(body: object, key?: string): ReturnType<typeof getInvoice> {
  return getInvoice({
    apiBaseUrl: "https://transfers.example",
    invoiceId: "invoice-1",
    key,
    fetchInvoice: async () => ({
      ok: true,
      status: HTTP_OK,
      text: async () =>
        JSON.stringify({
          ...PARTIES,
          status: "free",
          acceptsPayments: true,
          ...body,
        }),
    }),
  });
}

const LOCKED = { known: false, expired: false, isLocked: true, isPaid: false };

describe("Seam: sealed invoice", () => {
  it("opens the terms with the key from the link", async () => {
    const { key, sealed } = await sealTerms(INVOICE);
    await expect(read(sealed, key)).resolves.toMatchObject({
      known: true,
      ...TERMS,
      seal: { amountHash: sealed.amountHash },
    });
  });

  it("stays locked without the right key", async () => {
    const { sealed } = await sealTerms(INVOICE);
    const other = await sealTerms(INVOICE);
    await expect(read(sealed)).resolves.toEqual(LOCKED);
    await expect(read(sealed, "cut-off")).resolves.toEqual(LOCKED);
    await expect(read(sealed, other.key)).resolves.toEqual(LOCKED);
  });

  it("refuses terms that the payee did not sign", async () => {
    const { key, sealed } = await sealTerms(INVOICE);
    const other = await sealTerms({ ...INVOICE, amount: "4" });
    const { amountHash } = other.sealed;
    await expect(read({ ...sealed, amountHash }, key)).resolves.toEqual(LOCKED);
  });

  it("refuses terms that are answered with another payee or asset", async () => {
    const { key, sealed } = await sealTerms(INVOICE);
    await expect(
      read({ ...sealed, accountAddress: "GOTHER" }, key),
    ).resolves.toEqual(LOCKED);
    await expect(read({ ...sealed, asset: "COTHER" }, key)).resolves.toEqual(
      LOCKED,
    );
  });

  it("refuses open terms behind a link that has a key", async () => {
    const { key } = await sealTerms(INVOICE);
    await expect(read(TERMS, key)).resolves.toEqual(LOCKED);
    await expect(read(TERMS)).resolves.toMatchObject({ known: true, ...TERMS });
  });

  it("says that a locked invoice is paid", async () => {
    const { sealed } = await sealTerms(INVOICE);
    await expect(read({ ...sealed, status: "paid" })).resolves.toEqual({
      ...LOCKED,
      isPaid: true,
    });
  });
});
