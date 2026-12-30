import { privateBalanceNeeded, invoicePayGate } from "./invoice-pay-gate";

const ONE_STROOP = 1n;
const AMOUNT_STROOPS = 400_000_000n;
const FEE_STROOPS = 40_000_000n;
const AMOUNT_AND_FEE = AMOUNT_STROOPS + FEE_STROOPS;
const AMOUNT_AND_FEE_MINUS_ONE = AMOUNT_AND_FEE - ONE_STROOP;

function expectPrivateIsSelectedAndReadyWhenBalanceCoversAmountAndFee(): void {
  const gate = invoicePayGate({
    walletConnected: true,
    hasPrivateAddress: true,
    selectedSource: "private",
    assetKnown: true,
    balanceStroops: AMOUNT_AND_FEE,
    amountStroops: AMOUNT_STROOPS,
    feeStroops: FEE_STROOPS,
  });

  expect(gate).toEqual({
    source: "private",
    canPay: true,
    offeredSources: ["private", "public"],
  });
}

function expectPrivateIsSelectedAndNotReadyWhenBalanceIsOneStroopShort(): void {
  const gate = invoicePayGate({
    walletConnected: true,
    hasPrivateAddress: true,
    selectedSource: "private",
    assetKnown: true,
    balanceStroops: AMOUNT_AND_FEE_MINUS_ONE,
    amountStroops: AMOUNT_STROOPS,
    feeStroops: FEE_STROOPS,
  });

  expect(gate).toEqual({
    source: "private",
    canPay: false,
    reason: "insufficient_balance",
    offeredSources: ["private", "public"],
  });
}

function expectPrivateIsSelectedAndNotReadyWhileFeeIsBeingQuoted(): void {
  const gate = invoicePayGate({
    walletConnected: true,
    hasPrivateAddress: true,
    selectedSource: "private",
    assetKnown: true,
    balanceStroops: AMOUNT_AND_FEE,
    amountStroops: AMOUNT_STROOPS,
    feeStroops: undefined,
  });

  expect(gate).toEqual({
    source: "private",
    canPay: false,
    reason: "quoting_fee",
    offeredSources: ["private", "public"],
  });
}

function expectPayerWithoutPrivateAddressIsOfferedOnlyPublic(): void {
  const gate = invoicePayGate({
    walletConnected: true,
    hasPrivateAddress: false,
    selectedSource: "public",
    assetKnown: true,
    balanceStroops: AMOUNT_AND_FEE,
    amountStroops: AMOUNT_STROOPS,
    feeStroops: FEE_STROOPS,
  });

  expect(gate).toEqual({
    source: "public",
    canPay: true,
    offeredSources: ["public"],
  });
}

function expectPublicPayWaitsUntilThePublicBalanceIsLoaded(): void {
  const gate = invoicePayGate({
    walletConnected: true,
    hasPrivateAddress: true,
    selectedSource: "public",
    assetKnown: true,
    balanceStroops: 0n,
    amountStroops: AMOUNT_STROOPS,
    feeStroops: FEE_STROOPS,
    balancesReady: false,
  });

  expect(gate).toEqual({
    source: "public",
    canPay: false,
    reason: "quoting_fee",
    offeredSources: ["private", "public"],
  });
}

function expectPublicIsReadyWhenPublicBalanceCoversAmountAndDepositFee(): void {
  const gate = invoicePayGate({
    walletConnected: true,
    hasPrivateAddress: true,
    selectedSource: "public",
    assetKnown: true,
    balanceStroops: AMOUNT_AND_FEE,
    amountStroops: AMOUNT_STROOPS,
    feeStroops: FEE_STROOPS,
  });

  expect(gate).toEqual({
    source: "public",
    canPay: true,
    offeredSources: ["private", "public"],
  });
}

function expectPublicIsNotReadyWhenPublicBalanceIsOneStroopShort(): void {
  const gate = invoicePayGate({
    walletConnected: true,
    hasPrivateAddress: true,
    selectedSource: "public",
    assetKnown: true,
    balanceStroops: AMOUNT_AND_FEE_MINUS_ONE,
    amountStroops: AMOUNT_STROOPS,
    feeStroops: FEE_STROOPS,
  });

  expect(gate).toEqual({
    source: "public",
    canPay: false,
    reason: "insufficient_balance",
    offeredSources: ["private", "public"],
  });
}

function expectUnconnectedWalletHasNoSource(): void {
  const gate = invoicePayGate({
    walletConnected: false,
    hasPrivateAddress: false,
    selectedSource: "public",
    assetKnown: true,
    balanceStroops: AMOUNT_AND_FEE,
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
    selectedSource: "private",
    assetKnown: false,
    balanceStroops: 0n,
    amountStroops: AMOUNT_STROOPS,
    feeStroops: FEE_STROOPS,
  });

  expect(gate).toEqual({
    source: "private",
    canPay: false,
    reason: "unknown_asset",
    offeredSources: ["private", "public"],
  });
}

function expectSelectedPrivateFallsBackToPublicWhenPayerHasNoPrivateAddress(): void {
  const gate = invoicePayGate({
    walletConnected: true,
    hasPrivateAddress: false,
    selectedSource: "private",
    assetKnown: true,
    balanceStroops: AMOUNT_AND_FEE,
    amountStroops: AMOUNT_STROOPS,
    feeStroops: FEE_STROOPS,
  });

  expect(gate).toEqual({
    source: "public",
    canPay: true,
    offeredSources: ["public"],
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
    "offers only the public source for a payer without a private address",
    expectPayerWithoutPrivateAddressIsOfferedOnlyPublic,
  );
  it(
    "does not treat an unloaded public balance as insufficient",
    expectPublicPayWaitsUntilThePublicBalanceIsLoaded,
  );
  it(
    "allows Pay from the public source when the public balance covers amount and deposit fee",
    expectPublicIsReadyWhenPublicBalanceCoversAmountAndDepositFee,
  );
  it(
    "does not allow Pay from the public source when the public balance is short by one stroop",
    expectPublicIsNotReadyWhenPublicBalanceIsOneStroopShort,
  );
  it(
    "offers no source when the wallet is not connected",
    expectUnconnectedWalletHasNoSource,
  );
  it(
    "does not allow Pay for an asset that the payer does not hold",
    expectInvoiceAssetThatIsNotInThePayerBalanceIsNotPayable,
  );
  it(
    "uses the public source when private is selected but the payer has no private address",
    expectSelectedPrivateFallsBackToPublicWhenPayerHasNoPrivateAddress,
  );
});

describe("privateBalanceNeeded", () => {
  it("adds 1%, rounded up, to the amount", () => {
    expect(privateBalanceNeeded(BigInt(100_000_000), BigInt(0))).toBe(
      BigInt(101_000_000),
    );
    expect(privateBalanceNeeded(BigInt(150), BigInt(0))).toBe(BigInt(152));
  });

  it("takes the fee when it is above the reserve", () => {
    expect(privateBalanceNeeded(BigInt(100), BigInt(5))).toBe(BigInt(105));
  });
});
