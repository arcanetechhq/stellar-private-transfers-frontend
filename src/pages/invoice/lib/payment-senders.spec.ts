import { FeeChangedError } from "@/features/pay-invoice";
import { paymentSenders } from "./payment-senders";

const AMOUNT = 400_000_000n;
const FEE = 4_040_405n;
const LESS = 399_999_999n;
const MORE = 400_000_001n;
const DEPOSIT_DISPLAY = 40.404_040_5;
const prepareSdkDeposit = jest.fn();
const routePreparedTransact = jest.fn();

jest.mock("@/features/pay-invoice", () => ({
  FeeChangedError: class extends Error {},
}));
jest.mock("@/features/deposit", () => ({ bindDepositRelayPorts: () => ({}) }));
jest.mock("@/features/submit-confidential-transfer", () => ({}));
jest.mock("@/shared/lib/privacy-sdk/execute-sdk-deposit.js", () => ({
  prepareSdkDeposit: (input: unknown) => prepareSdkDeposit(input),
}));
jest.mock("@/shared/lib/protocol-relay", () => ({
  routePreparedTransact: (input: unknown) => routePreparedTransact(input),
}));

function pay(onSubmitting: () => void) {
  return paymentSenders(jest.fn()).deposit({
    payeePrivateAddress: "stpl1payee",
    payerAccountAddress: "GPAYER",
    assetId: "USDC",
    amountStroops: AMOUNT,
    feeStroops: FEE,
    onSubmitting,
  });
}

describe("public invoice payment", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    routePreparedTransact.mockResolvedValue({ txId: "tx-1" });
  });

  it("deposits the fee on top, so the payee gets the invoice amount", async () => {
    prepareSdkDeposit.mockResolvedValue({
      prepared: { outputRecords: [{ amount: AMOUNT }] },
    });
    await expect(pay(jest.fn())).resolves.toEqual({ txId: "tx-1" });
    expect(prepareSdkDeposit).toHaveBeenCalledWith(
      expect.objectContaining({ amountStroops: AMOUNT + FEE }),
    );
    expect(routePreparedTransact).toHaveBeenCalledWith(
      expect.objectContaining({
        display: expect.objectContaining({ amountDisplay: DEPOSIT_DISPLAY }),
      }),
    );
  });

  it.each([LESS, MORE])(
    "sends nothing when the payee would get %s instead of the amount",
    async (amount) => {
      const onSubmitting = jest.fn();
      prepareSdkDeposit.mockResolvedValue({
        prepared: { outputRecords: [{ amount }] },
      });
      await expect(pay(onSubmitting)).rejects.toBeInstanceOf(FeeChangedError);
      expect(onSubmitting).not.toHaveBeenCalled();
      expect(routePreparedTransact).not.toHaveBeenCalled();
    },
  );
});
