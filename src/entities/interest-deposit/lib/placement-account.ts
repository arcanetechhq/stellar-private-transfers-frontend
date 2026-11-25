import { nextInterestDeposit } from "@arcanetech/privacy-sdk-blend";
import { StrKey } from "@stellar/stellar-sdk";
import { Buffer } from "buffer";
import { blendRelayAccount } from "@/shared/config/blend-placement";
import { normalizeSorobanContractId } from "@/shared/stellar/normalize-soroban-contract-id";
import { readPositionRecorded } from "./read-recorded-underlying";

export async function nextPlacementAccount(input: {
  spendScalarHex: string;
  blendPool: string;
  reserve: string;
}): Promise<{ chainIndex: number; account: string }> {
  return nextInterestDeposit({
    spendScalar: hexBytes(input.spendScalarHex),
    blendPoolContractId: contractBytes(input.blendPool),
    tokenContractId: contractBytes(input.reserve),
    recorded: (account) =>
      readPositionRecorded({
        sourceAccount: blendRelayAccount(),
        position: account,
        blendPool: input.blendPool,
        reserve: input.reserve,
      }),
  });
}

export function contractBytes(contractId: string): Uint8Array {
  return Uint8Array.from(
    StrKey.decodeContract(normalizeSorobanContractId(contractId)),
  );
}

export function hexBytes(hex: string): Uint8Array {
  return Uint8Array.from(Buffer.from(hex.replace(/^0x/iu, ""), "hex"));
}
