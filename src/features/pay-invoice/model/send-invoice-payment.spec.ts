import { paymentRecords, type SentPayment } from "./payment-records";
import { sendInvoicePayment } from "./send-invoice-payment";

const LINK = "https://pay.example/payment-links/link-1";

describe("sendInvoicePayment", () => {
  it("remembers the payment before it asks for a collect link", async () => {
    const remembered: SentPayment[] = [];
    await expect(
      sendInvoicePayment({
        submit: async () => ({ txId: "tx-1", escrowNonce: "4" }),
        createCollectLink: async (note) => {
          expect(note).toEqual({ nonce: "4", transactionId: "tx-1" });
          expect(remembered).toHaveLength(1);
          return LINK;
        },
        remember: (sent) => {
          remembered.push(sent);
        },
        rememberUnsettled: jest.fn(),
        forgetUnsettled: jest.fn(),
      }),
    ).resolves.toBeUndefined();
    expect(remembered.at(-1)).toEqual({
      transactionId: "tx-1",
      escrowNonce: "4",
      paymentLinkUrl: LINK,
    });
  });

  it("does not turn a failed link into a failed payment", async () => {
    const remembered: SentPayment[] = [];
    await expect(
      sendInvoicePayment({
        submit: async () => ({ txId: "tx-1", escrowNonce: "4" }),
        createCollectLink: async () => {
          throw new Error("down");
        },
        remember: (sent) => {
          remembered.push(sent);
        },
        rememberUnsettled: jest.fn(),
        forgetUnsettled: jest.fn(),
      }),
    ).resolves.toBeUndefined();
    expect(remembered.at(-1)).toEqual({
      transactionId: "tx-1",
      escrowNonce: "4",
    });
  });

  it("remembers nothing when the payment was not sent", async () => {
    const remember = jest.fn();
    await expect(
      sendInvoicePayment({
        submit: async () => {
          throw new Error("User rejected");
        },
        createCollectLink: async () => LINK,
        remember,
        rememberUnsettled: jest.fn(),
        forgetUnsettled: jest.fn(),
      }),
    ).resolves.toBe("walletRejected");
    expect(remember).not.toHaveBeenCalled();
  });
});

describe("sendInvoicePayment with a payment that has started", () => {
  const started = { walletPublicKey: "GPAYER", operationId: "operation-1" };

  async function sendAndFail(failure: unknown) {
    const records: string[] = [];
    const result = await sendInvoicePayment({
      submit: async (onSubmitting) => {
        onSubmitting(started);
        throw failure;
      },
      createCollectLink: async () => LINK,
      remember: jest.fn(),
      rememberUnsettled: ({ operationId }) => {
        records.push(operationId);
      },
      forgetUnsettled: () => {
        records.pop();
      },
    });
    return { result, records };
  }

  it("keeps the record when the outcome is unknown", async () => {
    await expect(sendAndFail("outcome_unknown")).resolves.toEqual({
      result: undefined,
      records: ["operation-1"],
    });
  });

  it("removes the record when the payment did not go through", async () => {
    await expect(sendAndFail(new Error("rejected"))).resolves.toEqual({
      result: "notBuilt",
      records: [],
    });
  });
});

describe("paymentRecords", () => {
  it("keeps the operation and the sent payment of one invoice", () => {
    const stored = new Map<string, string>();
    const records = paymentRecords({
      getItem: (key) => stored.get(key),
      setItem: (key, value) => {
        stored.set(key, value);
      },
    });
    records.remember("invoice-1", { operationId: "ab" });
    records.remember("invoice-1", { sent: { transactionId: "tx-1" } });
    expect(records.read("invoice-1")).toEqual({
      operationId: "ab",
      sent: { transactionId: "tx-1" },
    });
    expect(records.read("invoice-2")).toEqual({});
  });

  it("forgets an unsettled payment without losing the rest", () => {
    const stored = new Map<string, string>();
    const records = paymentRecords({
      getItem: (key) => stored.get(key),
      setItem: (key, value) => {
        stored.set(key, value);
      },
    });
    const unsettled = { walletPublicKey: "GPAYER", operationId: "op-1" };
    records.remember("invoice-1", { operationId: "ab", unsettled });
    expect(records.read("invoice-1").unsettled).toEqual(unsettled);
    records.remember("invoice-1", { unsettled: undefined });
    expect(records.read("invoice-1")).toEqual({ operationId: "ab" });
  });

  it("reads broken storage as empty", () => {
    const records = paymentRecords({
      getItem: () => "{broken",
      setItem: () => {},
    });
    expect(records.read("invoice-1")).toEqual({});
  });
});
