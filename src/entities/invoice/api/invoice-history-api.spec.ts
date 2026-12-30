import { deriveHistoryKey, sealOwnerKey } from "../lib/history-key";
import { sealTerms } from "../lib/sealed-terms";
import { type HistoryRow, openHistory } from "./invoice-history-api";

const ACCOUNT = "GPAYEEACCOUNTGPAYEEACCOUNTGPAYEEACCOUNTGPAYEEACCOUNT0001";
const ASSET = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";
const SIGNATURE_BYTES = 64;
const OTHER_BYTE = 2;

function signature(byte: number): string {
  return btoa(String.fromCodePoint(byte).repeat(SIGNATURE_BYTES));
}

async function storedRow(invoiceId: string): Promise<HistoryRow> {
  const { key, sealed } = await sealTerms({
    accountAddress: ACCOUNT,
    asset: ASSET,
    amount: "40",
    description: "Coffee",
  });
  const historyKey = await deriveHistoryKey(signature(1));
  const ownerKey = await sealOwnerKey({
    historyKey,
    key,
    amountHash: sealed.amountHash,
  });
  return { invoiceId, asset: ASSET, status: "free", ownerKey, ...sealed };
}

describe("openHistory", () => {
  it("restores the terms with the key derived from the same signature", async () => {
    const row = await storedRow("aa".repeat(SIGNATURE_BYTES / 2));
    const [invoice] = await openHistory([row], {
      accountAddress: ACCOUNT,
      historyKey: await deriveHistoryKey(signature(1)),
    });
    expect(invoice).toMatchObject({
      amount: "40",
      description: "Coffee",
      status: "free",
    });
    expect(invoice?.key).toBeDefined();
  });

  it("keeps the terms closed for another signature", async () => {
    const row = await storedRow("bb".repeat(SIGNATURE_BYTES / 2));
    const [invoice] = await openHistory([{ ...row, status: "expired" }], {
      accountAddress: ACCOUNT,
      historyKey: await deriveHistoryKey(signature(OTHER_BYTE)),
    });
    expect(invoice).toMatchObject({
      amount: undefined,
      key: undefined,
      status: "expired",
    });
  });

  it("refuses something that is not a signature", async () => {
    await expect(deriveHistoryKey(btoa("short"))).rejects.toThrow("signature");
  });
});
