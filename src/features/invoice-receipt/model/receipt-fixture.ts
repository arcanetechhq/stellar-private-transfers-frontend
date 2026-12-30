import type { InvoiceReceiptFile } from "@/entities/invoice";

const HEX_BYTES = 32;
const EXPIRES_IN_DAYS = 7;
const LEDGER = 1234;

export const RECEIPT: InvoiceReceiptFile = {
  version: 2,
  network: "Test SDF Network ; September 2015",
  pool: "CPOOL",
  invoice: {
    invoiceId: "invoice-1",
    accountAddress: "GPAYEE",
    asset: "CASSET",
    amountHash: 
      "556f695a18e24aa6d7a222f07b8568a122df86f3ea2a369d05eb475b3748ab26",
    descriptionHash: 
      "0ef3511b64aa29e612cadce4a94fe7a1f03a36cfe84c0dd98029cce53cebc64b",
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
  terms: {
    amount: "40",
    description: "Coffee",
    amountSalt: "aa",
    descriptionSalt: "bb",
  },
  server: { keyId: "0123456789abcdef", signature: "c2VydmVy" },
};
