import {
  payInvoiceFromPrivateBalance,
  type OrdinaryTransferSubmit,
  type PayeeAccountLookup,
  type PayInvoiceOutcome,
} from "./pay-invoice-from-private-balance";
import type { InvoicePayGate } from "./invoice-pay-gate";

const INVOICE_ID = "abc123invoice";
const PAYEE_ACCOUNT = "GPAYEEACCOUNT01";
const PAYER_ACCOUNT = "GPAYERACCOUNT01";
const ASSET_ID = "USDC";
const ASSET_TOKEN_CONTRACT = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";
const AMOUNT_DISPLAY = 40;
const TX_ID = "stellar-op-1";

const READY_GATE: InvoicePayGate = {
  source: "private",
  canPay: true,
  offeredSources: ["private", "public"],
};
const INSUFFICIENT_GATE: InvoicePayGate = {
  source: "private",
  canPay: false,
  reason: "insufficient_balance",
  offeredSources: ["private", "public"],
};
const QUOTING_GATE: InvoicePayGate = {
  source: "private",
  canPay: false,
  reason: "quoting_fee",
  offeredSources: ["private", "public"],
};
const PUBLIC_ONLY_GATE: InvoicePayGate = {
  source: "public",
  canPay: true,
  offeredSources: ["public"],
};

type RecordedSubmit = Parameters<OrdinaryTransferSubmit>[0];

function recordingSubmit(): {
  submit: OrdinaryTransferSubmit;
  calls: RecordedSubmit[];
} {
  const calls: RecordedSubmit[] = [];
  return {
    calls,
    submit: async (arguments_) => {
      calls.push(arguments_);
      return { txId: TX_ID };
    },
  };
}

function throwingSubmit(error: unknown): OrdinaryTransferSubmit {
  return () => Promise.reject(error);
}

type RecordedLookup = Parameters<PayeeAccountLookup>[0];

function recordingLookup(result: string): {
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

const throwingLookup: PayeeAccountLookup = () =>
  Promise.reject(new Error("lookup refused"));

async function expectReadyGateSubmitsAnOrdinaryTransferForTheExactAssetAndAmount(): Promise<void> {
  const submit = recordingSubmit();
  const lookup = recordingLookup(PAYEE_ACCOUNT);

  const outcome = await payInvoiceFromPrivateBalance({
    gate: READY_GATE,
    invoiceId: INVOICE_ID,
    payerAccountAddress: PAYER_ACCOUNT,
    assetId: ASSET_ID,
    assetTokenContract: ASSET_TOKEN_CONTRACT,
    amountDisplay: AMOUNT_DISPLAY,
    fetchPayeeAccount: lookup.lookup,
    submitOrdinaryTransfer: submit.submit,
  });

  expect(outcome).toEqual<PayInvoiceOutcome>({ kind: "success", txId: TX_ID });
  expect(lookup.calls).toEqual([
    { invoiceId: INVOICE_ID, payerAccountAddress: PAYER_ACCOUNT },
  ]);
  expect(submit.calls).toHaveLength(1);
  expect(submit.calls[0]).toEqual({
    recipientAccountAddress: PAYEE_ACCOUNT,
    assetId: ASSET_ID,
    tokenContractRaw: ASSET_TOKEN_CONTRACT,
    amountDisplay: AMOUNT_DISPLAY,
  });
}

async function expectInsufficientBalanceDoesNotStartAPaymentAttempt(): Promise<void> {
  const submit = recordingSubmit();
  const lookup = recordingLookup(PAYEE_ACCOUNT);

  const outcome = await payInvoiceFromPrivateBalance({
    gate: INSUFFICIENT_GATE,
    invoiceId: INVOICE_ID,
    payerAccountAddress: PAYER_ACCOUNT,
    assetId: ASSET_ID,
    assetTokenContract: ASSET_TOKEN_CONTRACT,
    amountDisplay: AMOUNT_DISPLAY,
    fetchPayeeAccount: lookup.lookup,
    submitOrdinaryTransfer: submit.submit,
  });

  expect(outcome).toEqual<PayInvoiceOutcome>({ kind: "blocked" });
  expect(submit.calls).toHaveLength(0);
  expect(lookup.calls).toHaveLength(0);
}

async function expectAGateStillQuotingDoesNotStartAPaymentAttempt(): Promise<void> {
  const submit = recordingSubmit();
  const lookup = recordingLookup(PAYEE_ACCOUNT);

  const outcome = await payInvoiceFromPrivateBalance({
    gate: QUOTING_GATE,
    invoiceId: INVOICE_ID,
    payerAccountAddress: PAYER_ACCOUNT,
    assetId: ASSET_ID,
    assetTokenContract: ASSET_TOKEN_CONTRACT,
    amountDisplay: AMOUNT_DISPLAY,
    fetchPayeeAccount: lookup.lookup,
    submitOrdinaryTransfer: submit.submit,
  });

  expect(outcome).toEqual<PayInvoiceOutcome>({ kind: "blocked" });
  expect(submit.calls).toHaveLength(0);
  expect(lookup.calls).toHaveLength(0);
}

async function expectAPublicSourceGateDoesNotStartAPrivateTransfer(): Promise<void> {
  const submit = recordingSubmit();
  const lookup = recordingLookup(PAYEE_ACCOUNT);

  const outcome = await payInvoiceFromPrivateBalance({
    gate: PUBLIC_ONLY_GATE,
    invoiceId: INVOICE_ID,
    payerAccountAddress: PAYER_ACCOUNT,
    assetId: ASSET_ID,
    assetTokenContract: ASSET_TOKEN_CONTRACT,
    amountDisplay: AMOUNT_DISPLAY,
    fetchPayeeAccount: lookup.lookup,
    submitOrdinaryTransfer: submit.submit,
  });

  expect(outcome).toEqual<PayInvoiceOutcome>({ kind: "blocked" });
  expect(submit.calls).toHaveLength(0);
  expect(lookup.calls).toHaveLength(0);
}

async function expectAPayeeLookupFailureReportsNotBuiltAndNeverSubmits(): Promise<void> {
  const submit = recordingSubmit();

  const outcome = await payInvoiceFromPrivateBalance({
    gate: READY_GATE,
    invoiceId: INVOICE_ID,
    payerAccountAddress: PAYER_ACCOUNT,
    assetId: ASSET_ID,
    assetTokenContract: ASSET_TOKEN_CONTRACT,
    amountDisplay: AMOUNT_DISPLAY,
    fetchPayeeAccount: throwingLookup,
    submitOrdinaryTransfer: submit.submit,
  });

  expect(outcome).toEqual<PayInvoiceOutcome>({ kind: "not_built" });
  expect(submit.calls).toHaveLength(0);
}

async function expectASubmitFailureReportsNotBuilt(): Promise<void> {
  const lookup = recordingLookup(PAYEE_ACCOUNT);

  const outcome = await payInvoiceFromPrivateBalance({
    gate: READY_GATE,
    invoiceId: INVOICE_ID,
    payerAccountAddress: PAYER_ACCOUNT,
    assetId: ASSET_ID,
    assetTokenContract: ASSET_TOKEN_CONTRACT,
    amountDisplay: AMOUNT_DISPLAY,
    fetchPayeeAccount: lookup.lookup,
    submitOrdinaryTransfer: throwingSubmit(new Error("the network rejected")),
  });

  expect(outcome.kind).not.toBe("success");
  expect(outcome.kind).not.toBe("blocked");
}

describe("payInvoiceFromPrivateBalance", () => {
  it(
    "submits an ordinary transfer of the exact asset and amount to the invoice payee",
    expectReadyGateSubmitsAnOrdinaryTransferForTheExactAssetAndAmount,
  );
  it(
    "does not start a payment attempt when the private balance cannot cover amount and fee",
    expectInsufficientBalanceDoesNotStartAPaymentAttempt,
  );
  it(
    "does not start a payment attempt while the fee is still being quoted",
    expectAGateStillQuotingDoesNotStartAPaymentAttempt,
  );
  it(
    "does not start a private transfer when the selected source is the public balance",
    expectAPublicSourceGateDoesNotStartAPrivateTransfer,
  );
  it(
    "does not submit when the payee account address could not be learned",
    expectAPayeeLookupFailureReportsNotBuiltAndNeverSubmits,
  );
  it(
    "reports a failure outcome when the submit throws",
    expectASubmitFailureReportsNotBuilt,
  );
});
