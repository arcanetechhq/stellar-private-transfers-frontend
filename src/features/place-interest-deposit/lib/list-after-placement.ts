import {
  fromMinor,
  readRecordedUnderlying,
  type ListedInterestDeposit,
} from "@/entities/interest-deposit";
import { blendRelayAccount } from "@/shared/config/blend-placement";

export async function listAfterPlacement(input: {
  existing: ListedInterestDeposit[];
  placed: { account: string; chainIndex: number; underlying: bigint; txId: string };
  blendPool: string;
  reserve: string;
}): Promise<ListedInterestDeposit[]> {
  const earlier = await Promise.all(
    input.existing.map((deposit) =>
      refreshUnderlying({
        deposit,
        blendPool: input.blendPool,
        reserve: input.reserve,
      }),
    ),
  );
  return [
    ...earlier,
    {
      account: input.placed.account,
      chainIndex: input.placed.chainIndex,
      underlying: fromMinor(input.placed.underlying),
      txId: input.placed.txId,
      blendPool: input.blendPool,
    },
  ];
}

async function refreshUnderlying(input: {
  deposit: ListedInterestDeposit;
  blendPool: string;
  reserve: string;
}): Promise<ListedInterestDeposit> {
  const underlying = await readRecordedUnderlying({
    sourceAccount: blendRelayAccount(),
    position: input.deposit.account,
    blendPool: input.blendPool,
    reserve: input.reserve,
  });
  return { ...input.deposit, underlying: fromMinor(underlying) };
}
