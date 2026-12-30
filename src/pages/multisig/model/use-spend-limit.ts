import { useEffect, useState } from "react";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { assetMoney, quoteConfiguredFee } from "@/features/shared-accounts";
import type { PaymentKind } from "../lib/payment-draft";
import { findSpendLimit, type SpendLimit } from "../lib/spend-limit";

type Found = { key: string; limit: SpendLimit };

export function useSpendLimit(
  account: SharedAccountView,
  { asset, kind }: { asset: string; kind: PaymentKind },
): SpendLimit | undefined {
  const [found, setFound] = useState<Found>();
  const { total, spendableAtOnce } = assetMoney(account, { asset });
  const key = [asset, kind, total, spendableAtOnce].join("/");
  useEffect(() => {
    if (!asset) {
      return;
    }
    let isCurrent = true;
    findSpendLimit({ total, spendableAtOnce }, (amount) =>
      quoteConfiguredFee({ asset, amount, kind }),
    )
      .then((limit) => {
        if (isCurrent) {
          setFound({ key, limit });
        }
      })
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [asset, kind, total, spendableAtOnce, key]);
  return found?.key === key ? found.limit : undefined;
}
