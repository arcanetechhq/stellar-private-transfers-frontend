import { withWalletSignature } from "@/shared/lib/privacy-sdk/wallet-signature";
import { submitWithKnownOutcome } from "./submit-with-known-outcome";
import type {
  NewPrivateOperation,
  PendingPrivateOperation,
  ProtocolRelayPorts,
  SubmitPrivateOperationResult,
} from "./types.js";

type Submit = Parameters<typeof submitWithKnownOutcome>[0]["submit"];

const OPERATION = { id: "operation-1" } as NewPrivateOperation;
const LOST_CONNECTION = new TypeError("Failed to fetch");
const UNKNOWN = new Error("unknown");

function ports(submitDirect: ProtocolRelayPorts["submitDirect"]) {
  return {
    submitDirect,
    relayApi: { createRequest: async () => ({ relayRequestId: "request-1" }) },
  } as unknown as ProtocolRelayPorts;
}

function result(
  operation: Partial<PendingPrivateOperation>,
): SubmitPrivateOperationResult {
  return { operation } as SubmitPrivateOperationResult;
}

function submitting(
  submit: Submit,
  submitDirect: ProtocolRelayPorts["submitDirect"] = jest.fn(),
) {
  return submitWithKnownOutcome({
    ports: ports(submitDirect),
    operation: OPERATION,
    submit,
    unknownOutcome: () => UNKNOWN,
  });
}

const directly: Submit = async (submission) => {
  const { txId } = await submission.ports.submitDirect(
    submission.operation as unknown as PendingPrivateOperation,
  );
  return result({ phase: "succeeded", transactionHash: txId });
};

function walletSends(failure: Error) {
  return async () => {
    await withWalletSignature(async () => "signed");
    throw failure;
  };
}

describe("submitWithKnownOutcome", () => {
  beforeEach(() => {
    jest.spyOn(console, "error").mockImplementation(jest.fn());
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns a finished operation", async () => {
    const sent = result({ phase: "succeeded", transactionHash: "tx-1" });
    await expect(submitting(async () => sent)).resolves.toBe(sent);
    const refused = result({ phase: "rejected" });
    await expect(submitting(async () => refused)).resolves.toBe(refused);
  });

  it("does not call a lost or late answer a failure", async () => {
    for (const operation of [
      { phase: "admission_failed", publicReason: "infrastructure_failed" },
      { phase: "settlement_timed_out", relayRequestId: "request-1" },
    ] as const) {
      await expect(submitting(async () => result(operation))).rejects.toBe(
        UNKNOWN,
      );
    }
  });

  it("does not call a break after the relay took the package a failure", async () => {
    await expect(
      submitting(async (submission) => {
        await submission.ports.relayApi?.createRequest(
          {} as PendingPrivateOperation["relayPackage"],
        );
        throw LOST_CONNECTION;
      }),
    ).rejects.toBe(UNKNOWN);
  });

  it("keeps the error when nothing was sent", async () => {
    await expect(
      submitting(async () => {
        throw LOST_CONNECTION;
      }),
    ).rejects.toBe(LOST_CONNECTION);
  });
});

describe("submitWithKnownOutcome without the relay", () => {
  beforeEach(() => {
    jest.spyOn(console, "error").mockImplementation(jest.fn());
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("does not know the outcome after the wallet signed", async () => {
    await expect(
      submitting(directly, walletSends(LOST_CONNECTION)),
    ).rejects.toBe(UNKNOWN);
  });

  it("keeps the error when the wallet or the network refused", async () => {
    const refusedByNetwork = new Error(
      'Sending the transaction to the network failed!\n{"status": "ERROR"}',
    );
    await expect(
      submitting(directly, walletSends(refusedByNetwork)),
    ).rejects.toBe(refusedByNetwork);
    const refusedByWallet = new Error("User rejected");
    await expect(
      submitting(directly, () =>
        withWalletSignature(async () => {
          throw refusedByWallet;
        }),
      ),
    ).rejects.toBe(refusedByWallet);
  });

  it("does not know the outcome when the network already has it", async () => {
    await expect(
      submitting(
        directly,
        walletSends(
          new Error(
            'Sending the transaction to the network failed!\n{"status": "DUPLICATE"}',
          ),
        ),
      ),
    ).rejects.toBe(UNKNOWN);
  });
});
