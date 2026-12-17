export type InvoicePayGate =
  | {
      source: "none";
      canPay: false;
      reason: "not_connected" | "no_private_address";
    }
  | {
      source: "private";
      canPay: true;
    }
  | {
      source: "private";
      canPay: false;
      reason: "unknown_asset" | "quoting_fee" | "insufficient_balance";
    };

export function invoicePayGate(input: {
  walletConnected: boolean;
  hasPrivateAddress: boolean;
  assetKnown: boolean;
  privateBalanceStroops: bigint;
  amountStroops: bigint;
  feeStroops: bigint | undefined;
}): InvoicePayGate {
  if (!input.walletConnected) {
    return { source: "none", canPay: false, reason: "not_connected" };
  }
  if (!input.hasPrivateAddress) {
    return { source: "none", canPay: false, reason: "no_private_address" };
  }
  if (!input.assetKnown) {
    return { source: "private", canPay: false, reason: "unknown_asset" };
  }
  if (input.feeStroops === undefined) {
    return { source: "private", canPay: false, reason: "quoting_fee" };
  }
  const required = input.amountStroops + input.feeStroops;
  if (input.privateBalanceStroops < required) {
    return { source: "private", canPay: false, reason: "insufficient_balance" };
  }
  return { source: "private", canPay: true };
}
