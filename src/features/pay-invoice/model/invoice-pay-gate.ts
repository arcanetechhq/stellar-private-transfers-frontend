export type InvoicePaySource = "private" | "public";

export type InvoicePayGate =
  | {
      source: "none";
      canPay: false;
      reason: "not_connected";
    }
  | {
      source: InvoicePaySource;
      canPay: true;
      offeredSources: InvoicePaySource[];
    }
  | {
      source: InvoicePaySource;
      canPay: false;
      reason: "unknown_asset" | "quoting_fee" | "insufficient_balance";
      offeredSources: InvoicePaySource[];
    };

const RESERVE_SHARE = BigInt(100);

// NOTE: The SDK spends from the private balance only with 1% on top of the amount, kept for a fee. What the payment does not take stays with the payer.
export function privateBalanceNeeded(
  amountStroops: bigint,
  feeStroops: bigint,
): bigint {
  const reserve =
    (amountStroops + RESERVE_SHARE - BigInt(1)) / RESERVE_SHARE;
  return amountStroops + (feeStroops > reserve ? feeStroops : reserve);
}

export function offeredInvoicePaySources(
  hasPrivateAddress: boolean,
): InvoicePaySource[] {
  return hasPrivateAddress ? ["private", "public"] : ["public"];
}

export function defaultInvoicePaySource(
  hasPrivateAddress: boolean,
): InvoicePaySource {
  return hasPrivateAddress ? "private" : "public";
}

export function invoicePaySourceOnPrivateAddressChange(input: {
  hasPrivateAddress: boolean;
  selectedSource: InvoicePaySource;
  sourceChosenByPayer: boolean;
}): InvoicePaySource {
  const offeredSources = offeredInvoicePaySources(input.hasPrivateAddress);
  if (
    input.sourceChosenByPayer &&
    offeredSources.includes(input.selectedSource)
  ) {
    return input.selectedSource;
  }
  return defaultInvoicePaySource(input.hasPrivateAddress);
}

export function invoicePayGate(input: {
  walletConnected: boolean;
  hasPrivateAddress: boolean;
  selectedSource: InvoicePaySource;
  assetKnown: boolean;
  balanceStroops: bigint;
  amountStroops: bigint;
  feeStroops: bigint | undefined;
  balancesReady?: boolean;
}): InvoicePayGate {
  if (!input.walletConnected) {
    return { source: "none", canPay: false, reason: "not_connected" };
  }
  const offeredSources = offeredInvoicePaySources(input.hasPrivateAddress);
  const source = offeredSources.includes(input.selectedSource)
    ? input.selectedSource
    : offeredSources[0]!;
  if (!input.assetKnown) {
    return {
      source,
      canPay: false,
      reason: "unknown_asset",
      offeredSources,
    };
  }
  if (input.balancesReady === false || input.feeStroops === undefined) {
    return {
      source,
      canPay: false,
      reason: "quoting_fee",
      offeredSources,
    };
  }
  const required =
    source === "private"
      ? privateBalanceNeeded(input.amountStroops, input.feeStroops)
      : input.amountStroops + input.feeStroops;
  if (input.balanceStroops < required) {
    return {
      source,
      canPay: false,
      reason: "insufficient_balance",
      offeredSources,
    };
  }
  return { source, canPay: true, offeredSources };
}
