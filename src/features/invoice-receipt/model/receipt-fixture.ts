import type { InvoiceReceipt } from "@/entities/invoice";

const HEX_BYTES = 32;
const EXPIRES_IN_DAYS = 7;
const LEDGER = 1234;

export const RECEIPT: InvoiceReceipt = {
  version: 2,
  network: "Test SDF Network ; September 2015",
  pool: "CPOOL",
  invoice: {
    invoiceId: "invoice-1",
    accountAddress: "GPAYEE",
    asset: "CASSET",
    amount: "40",
    description: "",
    addressReveal: false,
    expiresInDays: EXPIRES_IN_DAYS,
    time: "2026-12-28T12:00:00.000Z",
    signature: "c2lnbmF0dXJl",
  },
  payment: {
    transactionHash: "ab".repeat(HEX_BYTES),
    ledger: LEDGER,
    settledAt: "2026-12-28T12:05:00.000Z",
    commitment: "cd".repeat(HEX_BYTES),
  },
  server: { keyId: "0123456789abcdef", signature: "c2VydmVy" },
};
