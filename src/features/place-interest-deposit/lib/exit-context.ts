import { createAppRelayPorts } from "@/features/submit-private-operation";
import type { SavedInterestDeposit } from "@/entities/interest-deposit";
import type { AppDispatch } from "@/store";
import type { ProtocolRelayPorts, SafeDisplayMetadata } from "@/shared/lib/protocol-relay";
import { rejectDirectInterestDepositSubmission } from "./interest-deposit-relay";

export type ExitContext = {
  dispatch: AppDispatch;
  walletPublicKey: string;
  spendScalarHex: string;
  privateAddress: string;
  decimals: number;
  deposit: SavedInterestDeposit;
  marketId: string;
};

export type OpenedInterestDeposit = {
  principal: string;
  lockedRate: string;
  exitTime: string;
  amount: string;
  creditedPayout?: string;
};

export function relayPorts(context: ExitContext): ProtocolRelayPorts {
  return createAppRelayPorts({
    dispatch: context.dispatch,
    submitDirect: rejectDirectInterestDepositSubmission,
  });
}

export function rowDisplay(
  context: ExitContext,
  kind: SafeDisplayMetadata["kind"],
): SafeDisplayMetadata {
  return {
    kind,
    assetId: context.deposit.assetId,
    amountDisplay: context.deposit.underlying,
    counterparty:
      kind === "deposit" ? context.privateAddress.trim() : context.deposit.account,
    senderPrivateAddress: context.privateAddress.trim(),
  };
}
