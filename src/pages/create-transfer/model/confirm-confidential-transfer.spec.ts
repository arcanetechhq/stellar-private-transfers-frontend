import {
  confirmConfidentialTransfer,
  type ConfidentialTransferSubmitParameters,
} from "./confirm-confidential-transfer";

jest.mock("@/shared/lib/protocol-relay", () => ({
  ...jest.requireActual<object>(
    "@/shared/lib/protocol-relay/outcome-unknown",
  ),
  ProtocolRelayClientError: class ProtocolRelayClientError extends Error {},
  readRelayAction: jest.fn(),
}));
jest.mock("@/shared/lib/privacy-sdk/map-privacy-sdk-errors.js", () => ({
  mapPrivacySdkError: String,
}));
jest.mock("@/shared/stellar/stellar-network-environment", () => ({
  getRequiredPrivacyPoolContractId: () => "CPOOL",
}));

const neededLink = {
  start: jest.fn(),
  sent: jest.fn(),
  created: jest.fn(),
  failed: jest.fn(async () => true),
  finish: jest.fn(),
};
const trackTransferLink = jest.fn<typeof neededLink, [unknown]>(
  () => neededLink,
);
jest.mock("@/features/needed-payment-link", () => ({
  trackTransferLink: (transfer: unknown) => trackTransferLink(transfer),
}));

const ACCOUNT = "GDSTRMSY2K2P3Y6Q2Q7N2K3N4N5N6N7N8N9NABCDEFGHIJKLMNOPQRSTU";

function transferForm(
  overrides: Partial<ConfidentialTransferSubmitParameters>,
) {
  const parameters = {
    dispatch: jest.fn(),
    canSubmit: true,
    setIsSubmitting: jest.fn(),
    setIsPreparingWallet: jest.fn(),
    selectedAsset: { assetId: "xlm", clientContract: "CASSET" },
    submit: jest.fn(),
    navigate: jest.fn(),
    ensureWalletPrivateAddress: async () => "stpl1sender",
    ensureWalletScalar: async () => "scalar",
    recipientTrim: ACCOUNT,
    numericAmount: 25,
    walletPublicKey: "GSENDER",
    onSuccess: jest.fn(),
    onUnsettled: jest.fn(),
    linkGeneration: true,
    registryStatus: "registered",
    appOrigin: "https://pay.example",
    ...overrides,
  } as unknown as ConfidentialTransferSubmitParameters;
  const controls = { setSubmitError: jest.fn(), setRelayAction: jest.fn() };
  return { parameters, controls };
}

function silenceErrors(): void {
  beforeEach(() => {
    jest.spyOn(console, "error").mockImplementation(jest.fn());
  });
  afterEach(() => {
    jest.clearAllMocks();
  });
}

describe("Confirm a transfer with a payment link", () => {
  silenceErrors();

  it("shows a sent transfer, not an error, when only the link failed", async () => {
    const form = transferForm({
      submit: async () => ({ txId: "tx-sent", recipientCommitment: "33" }),
      readSealedPrivateNote: async () => {
        throw new Error("no events yet");
      },
    });
    await confirmConfidentialTransfer(form);
    expect(form.parameters.onSuccess).toHaveBeenCalledWith(
      expect.objectContaining({
        txId: "tx-sent",
        retryPaymentLink: expect.any(Function),
      }),
    );
    expect(form.controls.setSubmitError.mock.calls).toEqual([[undefined]]);
    expect(neededLink.sent).toHaveBeenCalledWith("tx-sent");
    expect(neededLink.created).not.toHaveBeenCalled();
    expect(neededLink.finish).toHaveBeenCalledTimes(1);
  });

  it("does not offer to send again while the relay outcome is unknown", async () => {
    const form = transferForm({
      submit: async () => {
        throw "outcome_unknown";
      },
    });
    await confirmConfidentialTransfer(form);
    expect(form.parameters.onUnsettled).toHaveBeenCalledWith(true);
    expect(form.parameters.onSuccess).not.toHaveBeenCalled();
    expect(form.controls.setSubmitError.mock.calls).toEqual([[undefined]]);
  });

  it("keeps the error on the form when the transfer was not sent", async () => {
    const form = transferForm({
      submit: async () => {
        throw "Transfer failed";
      },
    });
    await confirmConfidentialTransfer(form);
    expect(form.parameters.onUnsettled).not.toHaveBeenCalled();
    expect(form.controls.setSubmitError).toHaveBeenLastCalledWith(
      "Transfer failed",
    );
  });
});

describe("The needed link of a confirmed transfer", () => {
  silenceErrors();

  it("remembers the needed link before the money moves", async () => {
    const started = { operationId: "operation-1" };
    const form = transferForm({
      submit: async (payload) => {
        payload.onSubmitting?.(started as never);
        expect(neededLink.start).toHaveBeenCalledWith(started);
        return { txId: "tx-sent", recipientCommitment: "33" };
      },
      readSealedPrivateNote: async () => ({
        encryptedData: "aa",
        ephemeralX: "11",
        ephemeralY: "22",
        commitment: "33",
      }),
      createPaymentLink: async () => ({ linkId: "link-1" }),
    });
    await confirmConfidentialTransfer(form);
    expect(trackTransferLink).toHaveBeenCalledWith({
      accountAddress: ACCOUNT,
      amount: "25",
      asset: "xlm",
    });
    expect(neededLink.created).toHaveBeenCalledWith(
      "https://pay.example/payment-links/link-1",
    );
  });

  it("remembers nothing when no link was asked for", async () => {
    const form = transferForm({
      submit: async () => ({ txId: "tx-sent" }),
      linkGeneration: false,
    });
    await confirmConfidentialTransfer(form);
    expect(trackTransferLink).not.toHaveBeenCalled();
  });
});
