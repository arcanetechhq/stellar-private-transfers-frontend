import {
  deriveInterestDepositSeed,
  interestDepositAccount,
} from "@arcanetech/privacy-sdk-blend";
import { StrKey } from "@stellar/stellar-sdk";
import { Buffer } from "buffer";
import { normalizeSorobanContractId } from "@/shared/stellar/normalize-soroban-contract-id";

const CHAIN_INDEX_0 = 0;

export async function derivePlacementAccount(input: {
  spendScalarHex: string;
  blendPool: string;
  reserve: string;
}): Promise<string> {
  const seed = await deriveInterestDepositSeed({
    spendScalar: hexBytes(input.spendScalarHex),
    blendPoolContractId: contractBytes(input.blendPool),
    tokenContractId: contractBytes(input.reserve),
    chainIndex: CHAIN_INDEX_0,
  });
  return interestDepositAccount(seed);
}

export function contractBytes(contractId: string): Uint8Array {
  return Uint8Array.from(
    StrKey.decodeContract(normalizeSorobanContractId(contractId)),
  );
}

export function hexBytes(hex: string): Uint8Array {
  return Uint8Array.from(Buffer.from(hex.replace(/^0x/iu, ""), "hex"));
}
