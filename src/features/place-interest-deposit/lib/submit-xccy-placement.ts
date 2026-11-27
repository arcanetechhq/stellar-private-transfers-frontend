import type { StellarPreparedOperation } from "@arcanetech/privacy-sdk-stellar";
import { createAppRelayPorts } from "@/features/submit-private-operation";
import type { AppDispatch } from "@/store";
import { routePreparedTransact } from "@/shared/lib/protocol-relay";
import { rejectDirectInterestDepositSubmission } from "./interest-deposit-relay";
import { openXccyInterestDepositTrustline } from "./open-xccy-interest-deposit-trustline";

export async function submitXccyPlacement(input: {
  dispatch: AppDispatch;
  walletPublicKey: string;
  senderPrivateAddress: string;
  spendScalarHex: string;
  assetId: string;
  issuer: string;
  amountDisplay: string;
  account: string;
  chainIndex: number;
  token: string;
  marketId: string;
  prepared: StellarPreparedOperation;
  envelope: string;
}): Promise<{ txId: string }> {
  try {
    return await submitPlacement(input);
  } catch (error) {
    if (!isSimulationFailure(error)) {
      throw error;
    }
    await openXccyInterestDepositTrustline({
      spendScalarHex: input.spendScalarHex,
      marketId: input.marketId,
      token: input.token,
      chainIndex: input.chainIndex,
      assetCode: input.assetId,
      issuer: input.issuer,
    });
    return submitPlacement(input);
  }
}

function isSimulationFailure(error: unknown): boolean {
  return error instanceof Error && error.message.includes("simulation_failed");
}

function submitPlacement(input: {
  dispatch: AppDispatch;
  walletPublicKey: string;
  senderPrivateAddress: string;
  assetId: string;
  amountDisplay: string;
  account: string;
  prepared: StellarPreparedOperation;
  envelope: string;
}): Promise<{ txId: string }> {
  return routePreparedTransact({
    placementEnvelope: input.envelope,
    ports: createAppRelayPorts({
      dispatch: input.dispatch,
      submitDirect: rejectDirectInterestDepositSubmission,
    }),
    walletPublicKey: input.walletPublicKey,
    prepared: input.prepared,
    display: {
      kind: "withdraw",
      assetId: input.assetId,
      amountDisplay: Number(input.amountDisplay),
      counterparty: input.account,
      senderPrivateAddress: input.senderPrivateAddress.trim(),
    },
  });
}
