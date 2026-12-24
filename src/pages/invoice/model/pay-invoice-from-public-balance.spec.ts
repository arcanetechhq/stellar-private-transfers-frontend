import {
  payInvoiceFromPublicBalance,
  type PublicDepositSubmit,
  type PayeePrivateAddressLookup,
} from "./pay-invoice-from-public-balance";
import type { PayeeAccountLookup } from "./pay-invoice-from-private-balance";
import type { InvoicePayGate } from "./invoice-pay-gate";
import type { PayInvoiceOutcome } from "./pay-invoice-from-private-balance";

const INVOICE_ID = "abc123invoice";
const PAYEE_ACCOUNT = "GPAYEEACCOUNT01";
const PAYEE_PRIVATE = "stpl1payeeprivateaddress";
const PAYER_ACCOUNT = "GPAYERACCOUNT01";
const ASSET_ID = "USDC";
const ASSET_TOKEN_CONTRACT = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";
const AMOUNT_DISPLAY = 40;
const TX_ID = "stellar-deposit-1";

const READY_PUBLIC_GATE: InvoicePayGate = {
  source: "public",
  canPay: true,
  offeredSources: ["public"],
};
const READY_PRIVATE_GATE: InvoicePayGate = {
  source: "private",
  canPay: true,
  offeredSources: ["private", "public"],
};
const INSUFFICIENT_PUBLIC_GATE: InvoicePayGate = {
  source: "public",
  canPay: false,
  reason: "insufficient_balance",
  offeredSources: ["public"],
};

type RecordedDeposit = Parameters<PublicDepositSubmit>[0];

function recordingDeposit(): {
  submit: PublicDepositSubmit;
  calls: RecordedDeposit[];
} {
  const calls: RecordedDeposit[] = [];
  return {
    calls,
    submit: async (arguments_) => {
      calls.push(arguments_);
      return { txId: TX_ID };
    },
  };
}

function throwingDeposit(error: unknown): PublicDepositSubmit {
  return () => Promise.reject(error);
}

type RecordedLookup = Parameters<PayeeAccountLookup>[0];

function recordingAccountLookup(result: string): {
  lookup: PayeeAccountLookup;
  calls: RecordedLookup[];
} {
  const calls: RecordedLookup[] = [];
  return {
    calls,
    lookup: async (arguments_) => {
      calls.push(arguments_);
      return result;
    },
  };
}

type RecordedPrivateLookup = Parameters<PayeePrivateAddressLookup>[0];

function recordingPrivateLookup(result: string): {
  lookup: PayeePrivateAddressLookup;
  calls: RecordedPrivateLookup[];
} {
  const calls: RecordedPrivateLookup[] = [];
  return {
    calls,
    lookup: async (arguments_) => {
      calls.push(arguments_);
      return result;
    },
  };
}

const throwingAccountLookup: PayeeAccountLookup = () =>
  Promise.reject(new Error("lookup refused"));

const throwingPrivateLookup: PayeePrivateAddressLookup = () =>
  Promise.reject(new Error("private address unresolved"));

async function expectReadyPublicGateDepositsExactAmountToPayeePrivateAddress(): Promise<void> {
  const deposit = recordingDeposit();
  const account = recordingAccountLookup(PAYEE_ACCOUNT);
  const privateAddress = recordingPrivateLookup(PAYEE_PRIVATE);

  const outcome = await payInvoiceFromPublicBalance({
    gate: READY_PUBLIC_GATE,
    invoiceId: INVOICE_ID,
    payerAccountAddress: PAYER_ACCOUNT,
    assetId: ASSET_ID,
    assetTokenContract: ASSET_TOKEN_CONTRACT,
    amountDisplay: AMOUNT_DISPLAY,
    fetchPayeeAccount: account.lookup,
    resolvePayeePrivateAddress: privateAddress.lookup,
    submitPublicDeposit: deposit.submit,
  });

  expect(outcome).toEqual<PayInvoiceOutcome>({ kind: "success", txId: TX_ID });
  expect(account.calls).toEqual([
    { invoiceId: INVOICE_ID, payerAccountAddress: PAYER_ACCOUNT },
  ]);
  expect(privateAddress.calls).toEqual([
    {
      payeeAccountAddress: PAYEE_ACCOUNT,
      payerAccountAddress: PAYER_ACCOUNT,
    },
  ]);
  expect(deposit.calls).toHaveLength(1);
  expect(deposit.calls[0]).toEqual({
    payeePrivateAddress: PAYEE_PRIVATE,
    payerAccountAddress: PAYER_ACCOUNT,
    assetId: ASSET_ID,
    tokenContractRaw: ASSET_TOKEN_CONTRACT,
    amountDisplay: AMOUNT_DISPLAY,
  });
}

async function expectPrivateGateDoesNotStartAPublicDeposit(): Promise<void> {
  const deposit = recordingDeposit();
  const account = recordingAccountLookup(PAYEE_ACCOUNT);
  const privateAddress = recordingPrivateLookup(PAYEE_PRIVATE);

  const outcome = await payInvoiceFromPublicBalance({
    gate: READY_PRIVATE_GATE,
    invoiceId: INVOICE_ID,
    payerAccountAddress: PAYER_ACCOUNT,
    assetId: ASSET_ID,
    assetTokenContract: ASSET_TOKEN_CONTRACT,
    amountDisplay: AMOUNT_DISPLAY,
    fetchPayeeAccount: account.lookup,
    resolvePayeePrivateAddress: privateAddress.lookup,
    submitPublicDeposit: deposit.submit,
  });

  expect(outcome).toEqual<PayInvoiceOutcome>({ kind: "blocked" });
  expect(deposit.calls).toHaveLength(0);
  expect(account.calls).toHaveLength(0);
  expect(privateAddress.calls).toHaveLength(0);
}

async function expectInsufficientPublicBalanceDoesNotDeposit(): Promise<void> {
  const deposit = recordingDeposit();
  const account = recordingAccountLookup(PAYEE_ACCOUNT);
  const privateAddress = recordingPrivateLookup(PAYEE_PRIVATE);

  const outcome = await payInvoiceFromPublicBalance({
    gate: INSUFFICIENT_PUBLIC_GATE,
    invoiceId: INVOICE_ID,
    payerAccountAddress: PAYER_ACCOUNT,
    assetId: ASSET_ID,
    assetTokenContract: ASSET_TOKEN_CONTRACT,
    amountDisplay: AMOUNT_DISPLAY,
    fetchPayeeAccount: account.lookup,
    resolvePayeePrivateAddress: privateAddress.lookup,
    submitPublicDeposit: deposit.submit,
  });

  expect(outcome).toEqual<PayInvoiceOutcome>({ kind: "blocked" });
  expect(deposit.calls).toHaveLength(0);
}

async function expectPayeeAccountLookupFailureReportsNotBuilt(): Promise<void> {
  const deposit = recordingDeposit();
  const privateAddress = recordingPrivateLookup(PAYEE_PRIVATE);

  const outcome = await payInvoiceFromPublicBalance({
    gate: READY_PUBLIC_GATE,
    invoiceId: INVOICE_ID,
    payerAccountAddress: PAYER_ACCOUNT,
    assetId: ASSET_ID,
    assetTokenContract: ASSET_TOKEN_CONTRACT,
    amountDisplay: AMOUNT_DISPLAY,
    fetchPayeeAccount: throwingAccountLookup,
    resolvePayeePrivateAddress: privateAddress.lookup,
    submitPublicDeposit: deposit.submit,
  });

  expect(outcome).toEqual<PayInvoiceOutcome>({ kind: "not_built" });
  expect(deposit.calls).toHaveLength(0);
  expect(privateAddress.calls).toHaveLength(0);
}

async function expectPrivateAddressLookupFailureReportsNotBuilt(): Promise<void> {
  const deposit = recordingDeposit();
  const account = recordingAccountLookup(PAYEE_ACCOUNT);

  const outcome = await payInvoiceFromPublicBalance({
    gate: READY_PUBLIC_GATE,
    invoiceId: INVOICE_ID,
    payerAccountAddress: PAYER_ACCOUNT,
    assetId: ASSET_ID,
    assetTokenContract: ASSET_TOKEN_CONTRACT,
    amountDisplay: AMOUNT_DISPLAY,
    fetchPayeeAccount: account.lookup,
    resolvePayeePrivateAddress: throwingPrivateLookup,
    submitPublicDeposit: deposit.submit,
  });

  expect(outcome).toEqual<PayInvoiceOutcome>({ kind: "not_built" });
  expect(deposit.calls).toHaveLength(0);
}

async function expectDepositFailureReportsNotBuilt(): Promise<void> {
  const account = recordingAccountLookup(PAYEE_ACCOUNT);
  const privateAddress = recordingPrivateLookup(PAYEE_PRIVATE);

  const outcome = await payInvoiceFromPublicBalance({
    gate: READY_PUBLIC_GATE,
    invoiceId: INVOICE_ID,
    payerAccountAddress: PAYER_ACCOUNT,
    assetId: ASSET_ID,
    assetTokenContract: ASSET_TOKEN_CONTRACT,
    amountDisplay: AMOUNT_DISPLAY,
    fetchPayeeAccount: account.lookup,
    resolvePayeePrivateAddress: privateAddress.lookup,
    submitPublicDeposit: throwingDeposit(new Error("the network rejected")),
  });

  expect(outcome.kind).not.toBe("success");
  expect(outcome.kind).not.toBe("blocked");
}

describe("payInvoiceFromPublicBalance", () => {
  it(
    "submits one public deposit of the exact asset and amount to the payee private address",
    expectReadyPublicGateDepositsExactAmountToPayeePrivateAddress,
  );
  it(
    "does not start a public deposit when the selected source is the private balance",
    expectPrivateGateDoesNotStartAPublicDeposit,
  );
  it(
    "does not start a public deposit when the public balance cannot cover amount and fee",
    expectInsufficientPublicBalanceDoesNotDeposit,
  );
  it(
    "does not deposit when the payee account address could not be learned",
    expectPayeeAccountLookupFailureReportsNotBuilt,
  );
  it(
    "does not deposit when the payee private address could not be resolved",
    expectPrivateAddressLookupFailureReportsNotBuilt,
  );
  it(
    "reports a failure outcome when the deposit throws",
    expectDepositFailureReportsNotBuilt,
  );
});
