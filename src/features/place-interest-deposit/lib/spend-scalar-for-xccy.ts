import {
  deriveInterestDepositSeed,
  interestDepositAccount,
} from "@arcanetech/privacy-sdk-xccy";
import { Buffer } from "buffer";
import { contractBytes, hexBytes } from "@/entities/interest-deposit";

export async function spendScalarOwningXccy(input: {
  spendScalarHexes: string[];
  account: string;
  marketId: string;
  token: string;
  chainIndex: number;
}): Promise<string> {
  for (const spendScalarHex of input.spendScalarHexes) {
    const seed = await deriveInterestDepositSeed({
      spendScalar: hexBytes(spendScalarHex),
      marketId: marketIdBytes(input.marketId),
      tokenContractId: contractBytes(input.token),
      chainIndex: input.chainIndex,
    });
    if (interestDepositAccount(seed) === input.account) {
      return spendScalarHex;
    }
  }
  throw new Error("No spend scalar owns this Interest Deposit.");
}

export function marketIdBytes(marketId: string): Uint8Array {
  return Uint8Array.from(Buffer.from(marketId.replace(/^0x/iu, ""), "hex"));
}
