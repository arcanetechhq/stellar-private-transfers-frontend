import { readRelayClock } from "@arcanetech/privacy-sdk-blend";
import { blendRelayAccount } from "@/shared/config/blend-placement";

export function rejectDirectInterestDepositSubmission(): Promise<{ txId: string }> {
  return Promise.reject(
    new Error("Interest Deposit is submitted by the relay."),
  );
}

export function readInterestDepositRelayClock(
  sorobanRpcUrl: string,
): Promise<{ ledger: number; sourceSequence: string }> {
  return readRelayClock({
    sorobanRpcUrl,
    sourceAccount: blendRelayAccount(),
  });
}
