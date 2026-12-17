import { invoicePayGate } from "./invoice-pay-gate";

const ONE_STROOP = 1n;
const AMOUNT_STROOPS = 400_000_000n;
const FEE_STROOPS = 40_000_000n;
const AMOUNT_AND_FEE = AMOUNT_STROOPS + FEE_STROOPS;
const AMOUNT_AND_FEE_MINUS_ONE = AMOUNT_AND_FEE - ONE_STROOP;

function expectPrivateIsSelectedAndReadyWhenBalanceCoversAmountAndFee(): void {
  const gate = invoicePayGate({
    walletConnected: true,
    hasPrivateAddress: true,
    assetKnown: true,
    privateBalanceStroops: AMOUNT_AND_FEE,
    amountStroops: AMOUNT_STROOPS,
    feeStroops: FEE_STROOPS,
  });

  expect(gate).toEqual({ source: "private", canPay: true });
}

function expectPrivateIsSelectedAndNotReadyWhenBalanceIsOneStroopShort(): void {
  const gate = invoicePayGate({
    walletConnected: true,
    hasPrivateAddress: true,
    assetKnown: true,
    privateBalanceStroops: AMOUNT_AND_FEE_MINUS_ONE,
    amountStroops: AMOUNT_STROOPS,
    feeStroops: FEE_STROOPS,
  });

  expect(gate).toEqual({
    source: "private",
    canPay: false,
    reason: "insufficient_balance",
  });
}

function expectPrivateIsSelectedAndNotReadyWhileFeeIsBeingQuoted(): void {
  const gate = invoicePayGate({
    walletConnected: true,
    hasPrivateAddress: true,
    assetKnown: true,
    privateBalanceStroops: AMOUNT_AND_FEE,
    amountStroops: AMOUNT_STROOPS,
    feeStroops: undefined,
  });

  expect(gate).toEqual({
    source: "private",
    canPay: false,
    reason: "quoting_fee",
  });
}

function expectPayerWithoutPrivateAddressHasNoSourceInThisTicket(): void {
  const gate = invoicePayGate({
    walletConnected: true,
    hasPrivateAddress: false,
    assetKnown: true,
    privateBalanceStroops: 0n,
    amountStroops: AMOUNT_STROOPS,
    feeStroops: FEE_STROOPS,
  });

  expect(gate).toEqual({
    source: "none",
    canPay: false,
    reason: "no_private_address",
  });
}

function expectUnconnectedWalletHasNoSource(): void {
  const gate = invoicePayGate({
    walletConnected: false,
    hasPrivateAddress: false,
    assetKnown: true,
    privateBalanceStroops: AMOUNT_AND_FEE,
    amountStroops: AMOUNT_STROOPS,
    feeStroops: FEE_STROOPS,
  });

  expect(gate).toEqual({
    source: "none",
    canPay: false,
    reason: "not_connected",
  });
}

function expectInvoiceAssetThatIsNotInThePayerBalanceIsNotPayable(): void {
  const gate = invoicePayGate({
    walletConnected: true,
    hasPrivateAddress: true,
    assetKnown: false,
    privateBalanceStroops: 0n,
    amountStroops: AMOUNT_STROOPS,
    feeStroops: FEE_STROOPS,
  });

  expect(gate).toEqual({
    source: "private",
    canPay: false,
    reason: "unknown_asset",
  });
}

describe("invoicePayGate", () => {
  it(
    "selects the private source and allows Pay when the private balance covers amount and fee",
    expectPrivateIsSelectedAndReadyWhenBalanceCoversAmountAndFee,
  );
  it(
    "selects the private source but does not allow Pay when the balance is short by one stroop",
    expectPrivateIsSelectedAndNotReadyWhenBalanceIsOneStroopShort,
  );
  it(
    "selects the private source and shows a quoting-fee reason until the fee is known",
    expectPrivateIsSelectedAndNotReadyWhileFeeIsBeingQuoted,
  );
  it(
    "offers no source for a payer without a private address in ticket 03 scope",
    expectPayerWithoutPrivateAddressHasNoSourceInThisTicket,
  );
  it(
    "offers no source when the wallet is not connected",
    expectUnconnectedWalletHasNoSource,
  );
  it(
    "does not allow Pay for an asset that the payer does not hold",
    expectInvoiceAssetThatIsNotInThePayerBalanceIsNotPayable,
  );
});
