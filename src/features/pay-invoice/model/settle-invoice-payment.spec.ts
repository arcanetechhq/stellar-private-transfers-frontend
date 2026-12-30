import { InvoiceRequestError } from "@/entities/invoice";
import {
  settleInvoicePayment,
  type SettlementPorts,
} from "./settle-invoice-payment";

const HEX_BYTES = 32;
const HTTP_CONFLICT = 409;
const OPERATION_ID = "ab".repeat(HEX_BYTES);
const COMMITMENT = "cd".repeat(HEX_BYTES);
const AMOUNT_SALT = "ef".repeat(HEX_BYTES);
const TIME = "2026-12-28T12:00:00.000Z";
const FEE = 120_000n;

type Harness = { calls: string[]; ports: SettlementPorts };

function harness(overrides: Partial<SettlementPorts> = {}): Harness {
  const calls: string[] = [];
  return {
    calls,
    ports: {
      newOperationId: () => OPERATION_ID,
      now: () => new Date(TIME),
      sign: async () => {
        calls.push("sign");
        return "signature";
      },
      remember: () => {
        calls.push("remember");
      },
      reserve: async () => {
        calls.push("reserve");
      },
      bind: async ({ commitment }) => {
        calls.push(`bind ${commitment}`);
      },
      release: async () => {
        calls.push("release");
      },
      submit: async ({ context, beforeSubmit }) => {
        await beforeSubmit(COMMITMENT);
        calls.push(`submit ${context.kind} ${context.reference}`);
      },
      ...overrides,
    },
  };
}

function settle(ports: SettlementPorts) {
  return settleInvoicePayment({
    invoiceId: "invoice-1",
    invoice: { asset: "CASSET", amount: "40", addressReveal: false },
    amountSalt: AMOUNT_SALT,
    accountAddress: "GPAYER",
    fee: FEE,
    ports,
  });
}

async function refuse(reason: string): Promise<never> {
  throw new InvoiceRequestError(HTTP_CONFLICT, reason);
}

async function expectBindingBeforeTheRelay(): Promise<void> {
  const { calls, ports } = harness();
  await expect(settle(ports)).resolves.toBeUndefined();
  expect(calls).toEqual([
    "sign",
    "reserve",
    "remember",
    `bind ${COMMITMENT}`,
    `submit invoice ${OPERATION_ID}`,
  ]);
}

async function expectConsentCoversTheExactPayment(): Promise<void> {
  const signed: string[] = [];
  const reserve = jest.fn(async () => {});
  const { ports } = harness({
    reserve,
    sign: async (message) => {
      signed.push(message);
      return "signature";
    },
  });
  await settle(ports);
  expect(signed).toEqual([
    [
      "invoice-payment",
      "invoice-1",
      OPERATION_ID,
      "GPAYER",
      "CASSET",
      "40",
      "120000",
      "hide",
      TIME,
    ].join("\n"),
  ]);
  expect(reserve).toHaveBeenCalledWith({
    operationId: OPERATION_ID,
    accountAddress: "GPAYER",
    amount: "40",
    amountSalt: AMOUNT_SALT,
    fee: "120000",
    time: TIME,
    signature: "signature",
  });
}

async function expectRefusedReservationSendsNothing(): Promise<void> {
  const { calls, ports } = harness({ reserve: () => refuse("fee_changed") });
  await expect(settle(ports)).resolves.toBe("feeChanged");
  expect(calls).toEqual(["sign", "release"]);
}

async function expectRefusedBindingIsReported(): Promise<void> {
  const { ports } = harness({
    bind: () => refuse("unavailable"),
    submit: async ({ beforeSubmit }) => {
      try {
        await beforeSubmit(COMMITMENT);
      } catch {
        throw new Error("Operation failed");
      }
    },
  });
  await expect(settle(ports)).resolves.toBe("unavailable");
}

async function expectRejectedSignatureReservesNothing(): Promise<void> {
  const { calls, ports } = harness({
    sign: async () => {
      throw new Error("closed");
    },
  });
  await expect(settle(ports)).resolves.toBe("walletRejected");
  expect(calls).toEqual([]);
}

async function expectFailedReleaseKeepsTheReason(): Promise<void> {
  const { ports } = harness({
    submit: async () => {
      throw new Error("Failed to fetch");
    },
    release: () => refuse("unavailable"),
  });
  await expect(settle(ports)).resolves.toBe("networkRejected");
}

describe("settleInvoicePayment", () => {
  it(
    "binds the note to the invoice before the relay gets it",
    expectBindingBeforeTheRelay,
  );
  it(
    "signs the invoice, the amount and the fee",
    expectConsentCoversTheExactPayment,
  );
  it(
    "sends nothing when the server refuses the reservation",
    expectRefusedReservationSendsNothing,
  );
  it(
    "reports the refusal of the server, not the error of the transfer",
    expectRefusedBindingIsReported,
  );
  it(
    "reserves nothing without the signature of the payer",
    expectRejectedSignatureReservesNothing,
  );
  it(
    "keeps the first reason when the release fails",
    expectFailedReleaseKeepsTheReason,
  );
});
