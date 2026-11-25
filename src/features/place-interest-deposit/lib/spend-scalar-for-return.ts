import { owningSpendScalar } from "@arcanetech/privacy-sdk-blend";
import { Buffer } from "buffer";
import { contractBytes, hexBytes } from "@/entities/interest-deposit";

export async function spendScalarOwningDeposit(input: {
  spendScalarHexes: string[];
  account: string;
  blendPool: string;
  reserve: string;
  chainIndex: number;
}): Promise<string> {
  const scalar = await owningSpendScalar({
    spendScalars: input.spendScalarHexes.map((hex) => hexBytes(hex)),
    account: input.account,
    blendPoolContractId: contractBytes(input.blendPool),
    tokenContractId: contractBytes(input.reserve),
    chainIndex: input.chainIndex,
  });
  return Buffer.from(scalar).toString("hex");
}
