import type { HistoryInvoice } from "@/entities/invoice";
import { filterHistory } from "./filter-history";

jest.mock("@/entities/invoice", () => ({
  invoiceReference: (id: string) => id.toUpperCase(),
}));

const invoice: HistoryInvoice = {
  invoiceId: "abc",
  asset: "asset",
  status: "paid",
  createdAt: undefined,
  expiresAt: undefined,
  paidAt: undefined,
  terms: undefined,
  amount: "12.5",
  description: "Coffee",
  key: "key",
};
const locked: HistoryInvoice = {
  ...invoice,
  invoiceId: "def",
  status: "free",
  amount: undefined,
  description: undefined,
};

function found(search: string, status = "all"): string[] {
  return filterHistory([invoice, locked], {
    search,
    status,
    fallbackName: "Payment request",
  }).map((item) => item.invoiceId);
}

describe("filterHistory", () => {
  it("searches the description, the amount and the reference", () => {
    expect(found("coff")).toEqual(["abc"]);
    expect(found("12.5")).toEqual(["abc"]);
    expect(found("DEF")).toEqual(["def"]);
    expect(found("request")).toEqual(["def"]);
  });

  it("filters by status together with the search", () => {
    expect(found("", "paid")).toEqual(["abc"]);
    expect(found("coff", "free")).toEqual([]);
  });
});
