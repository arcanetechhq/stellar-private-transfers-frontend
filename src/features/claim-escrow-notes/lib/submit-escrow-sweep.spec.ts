import type { StellarPreparedOperation } from "@arcanetech/privacy-sdk-stellar";
import { submitSorobanConfidentialTransfer } from "@arcanetech/privacy-sdk-stellar/transact";
import { submitEscrowSweep } from "./submit-escrow-sweep";

jest.mock("@arcanetech/privacy-sdk-stellar/transact", () => ({
  submitSorobanConfidentialTransfer: jest.fn(async () => "tx-claim"),
}));

jest.mock("./bind-escrow-sweep-ports", () => ({
  bindEscrowSweepRelayPorts: (input: {
    execute: () => Promise<{ operationId: string }>;
  }) => ({
    submitDirect: () => input.execute(),
  }),
}));

jest.mock("@/shared/lib/protocol-relay", () => ({
  routePreparedTransact: async (input: {
    ports: { submitDirect: () => Promise<{ txId: string }> };
  }) => input.ports.submitDirect(),
}));

jest.mock("@/shared/lib/privacy-sdk/transact-context.js", () => ({
  getPrivacyTransactEnvironment: () => ({
    network: {
      poolContract: "CPOOL",
      networkPassphrase: "Test SDF Network ; September 2015",
      rpcUrl: "http://rpc.test",
    },
  }),
}));

const OWNER = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
const EVIDENCE = "abababababababab";
const CLAIM_NONCE = 7n;

function preparedClaim(): StellarPreparedOperation {
  return {
    kind: "transfer",
    intent: {
      from: OWNER,
      to: OWNER,
      asset: "USDT",
      amount: 400_000_000n,
      disclosure: {
        senderAddress: "private",
        recipientAddress: "private",
        assetAddress: "private",
        amount: "private",
      },
    },
    consumedRecords: [],
    outputRecords: [],
    submissionPayload: { operationId: "sweep", signed: false },
    transactArtifacts: {
      proofHex: "aa",
      publicHex: "bb",
      walletPublicKey: OWNER,
      spendSource: "escrow",
      zkConfigNonce: CLAIM_NONCE,
      spendBindingEvidence: EVIDENCE,
    },
  };
}

describe("escrow claim direct inspect", () => {
  it("sends the sealed spend evidence for an enrolled escrow claim", async () => {
    await submitEscrowSweep({
      dispatch: (() => ({})) as never,
      walletPublicKey: OWNER,
      prepared: preparedClaim(),
      catalog: [],
    });

    expect(submitSorobanConfidentialTransfer).toHaveBeenCalledWith(
      expect.objectContaining({
        spendBindingEvidence: EVIDENCE,
        zkConfigNonce: CLAIM_NONCE,
      }),
    );
  });
});
