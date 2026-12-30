import {
  confirmPrivateWithdrawal,
  type PrivateWithdrawalSubmitParameters,
} from "./confirm-private-withdrawal";

jest.mock("@/shared/lib/protocol-relay", () => ({
  ...jest.requireActual<object>("@/shared/lib/protocol-relay/outcome-unknown"),
  ProtocolRelayClientError: class ProtocolRelayClientError extends Error {},
  readRelayAction: jest.fn(),
}));
jest.mock("@/shared/lib/privacy-sdk/map-privacy-sdk-errors.js", () => ({
  mapPrivacySdkError: String,
}));
jest.mock("@/shared/stellar/stellar-network-environment", () => ({
  getRequiredPrivacyPoolContractId: () => "CPOOL",
}));
jest.mock("../lib/withdrawal-destination-trustline", () => ({
  ensureWithdrawalDestinationCanReceiveAsset: jest.fn(),
}));

function withdrawalForm(submit: PrivateWithdrawalSubmitParameters["submit"]) {
  const parameters = {
    dispatch: jest.fn(),
    canSubmit: true,
    setIsSubmitting: jest.fn(),
    selectedAsset: { assetId: "xlm", clientContract: "CASSET" },
    submit,
    navigate: jest.fn(),
    senderPrivateAddress: "stpl1sender",
    destinationTrim: "GDESTINATION",
    connectedPublicKey: "GSENDER",
    numericAmount: 25,
    onSuccess: jest.fn(),
    onUnsettled: jest.fn(),
  } as unknown as PrivateWithdrawalSubmitParameters;
  const controls = { setSubmitError: jest.fn(), setRelayAction: jest.fn() };
  return { parameters, controls };
}

describe("confirmPrivateWithdrawal", () => {
  beforeEach(() => {
    jest.spyOn(console, "error").mockImplementation(jest.fn());
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("does not offer to withdraw again while the outcome is unknown", async () => {
    const form = withdrawalForm(async () => {
      throw "outcome_unknown";
    });
    await confirmPrivateWithdrawal(form);
    expect(form.parameters.onUnsettled).toHaveBeenCalledTimes(1);
    expect(form.parameters.onSuccess).not.toHaveBeenCalled();
    expect(form.controls.setSubmitError.mock.calls).toEqual([[undefined]]);
  });

  it("keeps the error on the form when nothing was withdrawn", async () => {
    const form = withdrawalForm(async () => {
      throw "Withdrawal failed";
    });
    await confirmPrivateWithdrawal(form);
    expect(form.parameters.onUnsettled).not.toHaveBeenCalled();
    expect(form.controls.setSubmitError).toHaveBeenLastCalledWith(
      "Withdrawal failed",
    );
  });
});
