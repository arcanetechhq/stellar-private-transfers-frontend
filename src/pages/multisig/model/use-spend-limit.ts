import { useEffect, useState } from "react";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { assetMoney, quoteConfiguredFee } from "@/features/shared-accounts";
import { NO_STROOPS } from "@/shared/lib/stellar/stroops";
import type { PaymentKind } from "../lib/payment-draft";
import { spendLimit, type SpendLimit } from "../lib/spend-limit";

type Quoted = {
  asset: string;
  kind: PaymentKind;
  total: bigint;
  fee: bigint;
};

export function useSpendLimit(
  account: SharedAccountView,
  { asset, kind }: { asset: string; kind: PaymentKind },
): SpendLimit | undefined {
  const [quoted, setQuoted] = useState<Quoted>();
  const money = assetMoney(account, { asset });
  const { total } = money;
  useEffect(() => {
    if (!asset || total === NO_STROOPS) {
      return;
    }
    let isCurrent = true;
    quoteConfiguredFee({ asset, amount: total, kind })
      .then((fee) => {
        if (isCurrent) {
          setQuoted({ asset, kind, total, fee });
        }
      })
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [asset, kind, total]);
  const isFresh =
    quoted?.asset === asset && quoted.kind === kind && quoted.total === total;
  return isFresh ? spendLimit(money, quoted.fee) : undefined;
}
