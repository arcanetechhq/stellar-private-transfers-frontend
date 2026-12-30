import type { Transaction } from "../model/transaction";

export type UserTransactionFlowType =
  | "deposit"
  | "received"
  | "sent"
  | "withdrawal"
  | "merge"
  | "claim";

export interface BuildUserTransactionInput {
  txId: string;
  type: UserTransactionFlowType;
  assetId: string;
  amount: number;
  counterparty: string;
  senderPrivateAddress: string;
  invoicePayment?: Transaction["invoicePayment"];
}

export function buildUserTransaction(
  input: BuildUserTransactionInput,
): Transaction {
  return {
    id: input.txId,
    date: new Date().toISOString(),
    type: input.type,
    assetId: input.assetId,
    amount: input.amount,
    counterparty: input.counterparty,
    senderPrivateAddress: input.senderPrivateAddress,
    status: "completed",
    confirmationStatus: "none",
    disclosureStatus: "none",
    ...(input.invoicePayment ? { invoicePayment: input.invoicePayment } : {}),
  };
}
