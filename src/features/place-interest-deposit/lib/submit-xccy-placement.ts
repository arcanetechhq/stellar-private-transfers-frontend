import type { StellarPreparedOperation } from "@arcanetech/privacy-sdk-stellar";
import type { AppDispatch } from "@/store";
import {
  createAppRelayPorts,
  routePreparedTransact,
} from "@/shared/lib/protocol-relay";
import { rejectDirectInterestDepositSubmission } from "./interest-deposit-relay";

export function submitXccyPlacement(input: {
  dispatch: AppDispatch;
  walletPublicKey: string;
  senderPrivateAddress: string;
  assetId: string;
  amountDisplay: string;
  account: string;
  prepared: StellarPreparedOperation;
  envelope: string;
  setup: string;
}): Promise<{ txId: string }> {
  return routePreparedTransact({
    placementEnvelope: input.envelope,
    placementSetup: input.setup,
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
