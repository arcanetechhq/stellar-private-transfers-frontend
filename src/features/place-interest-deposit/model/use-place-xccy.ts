import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router";
import { useGetAssetsQuery } from "@/entities/asset";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useWalletPrivateAddress } from "@/entities/private-address";
import { useAppDispatch, useAppSelector } from "@/store";
import { useRequiredFeeDisplay } from "@/shared/lib/protocol-fee/use-required-fee-display";
import { type XccyMarketOffer } from "../lib/offered-markets";
import { runPlaceXccyInterestDeposit } from "../lib/run-place-xccy-interest-deposit";
import { belowDustFloor, tokenBaseUnits } from "../lib/token-base-units";
import { usePlacementBalance } from "./use-placement-balance";
import { useXccyMarketOffers } from "./use-xccy-books";

const DEFAULT_DECIMALS = 7;

type XccyForm = {
  assetId: string;
  amount: string;
  decimals: number;
  privateAddress: string;
  issuer: string;
  selected: XccyMarketOffer | undefined;
  dust: boolean;
  placing: boolean;
  setPlacing: (placing: boolean) => void;
  setFailure: (failure: string | undefined) => void;
};

export function usePlaceXccyInterestDeposit() {
  const form = useXccyForm();
  const submit = useXccySubmit();
  return {
    ...form.view,
    place: () => {
      void submit(form.place);
    },
  };
}

function useXccyForm() {
  const [parameters, setParameters] = useSearchParams();
  const assetId = parameters.get("assetId") ?? "";
  const { data: assets } = useGetAssetsQuery();
  const asset = assets?.find((item) => item.assetId === assetId);
  const quote = usePlacementBalance(assetId);
  const [amount, setAmount] = useState("");
  const [chosenMarket, setChosenMarket] = useState("");
  const [placing, setPlacing] = useState(false);
  const [failure, setFailure] = useState<string | undefined>();
  const decimals = asset?.decimals ?? DEFAULT_DECIMALS;
  const markets = useXccyMarketOffers({ assetId, amount, decimals });
  const selected = selectedMarket(markets, chosenMarket);
  const units = tokenBaseUnits({ amount, decimals });
  const dust = isDust(units);
  const fee = usePlacementFee({ amount, asset, assetId });

  return {
    view: {
      assetId,
      assets: assets ?? [],
      setAssetId: (nextAssetId: string) => {
        setAsset({ parameters, setParameters, nextAssetId });
        setChosenMarket("");
      },
      markets,
      selected,
      chooseMarket: setChosenMarket,
      amount,
      setAmount,
      fee,
      balance: quote.balance,
      dust,
      placing,
      failure,
    },
    place: {
      assetId,
      amount,
      decimals,
      privateAddress: quote.privateAddress,
      issuer: asset?.issuerAddress ?? "",
      selected,
      dust,
      placing,
      setPlacing,
      setFailure,
    },
  };
}

function selectedMarket(
  markets: XccyMarketOffer[],
  chosenMarket: string,
): XccyMarketOffer | undefined {
  return markets.find((market) => market.marketId === chosenMarket) ?? markets[0];
}

function usePlacementFee(input: {
  amount: string;
  asset: { clientContract?: string; decimals?: number } | undefined;
  assetId: string;
}) {
  return useRequiredFeeDisplay({
    kind: "withdraw",
    amount: input.amount.trim().length > 0 ? input.amount : "1",
    feeAsset: input.asset?.clientContract,
    decimals: input.asset?.decimals,
    ticker: input.assetId.toUpperCase(),
  });
}

function useXccySubmit() {
  const { t: translate } = useTranslation("placement");
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const walletPublicKey = useAppSelector(selectWalletPublicKey);
  const { ensureWalletScalar } = useWalletPrivateAddress();
  return (form: XccyForm) =>
    submitXccy({
      form,
      navigate,
      dispatch,
      walletPublicKey: walletPublicKey ?? "",
      ensureWalletScalar,
      failedMessage: translate("placeFailed"),
    });
}

async function submitXccy(input: {
  form: XccyForm;
  navigate: (path: string) => void;
  dispatch: ReturnType<typeof useAppDispatch>;
  walletPublicKey: string;
  ensureWalletScalar: () => Promise<string>;
  failedMessage: string;
}): Promise<void> {
  const { form } = input;
  if (!form.selected || form.placing || form.dust) {
    return;
  }
  form.setPlacing(true);
  form.setFailure(undefined);
  try {
    await runPlaceXccyInterestDeposit({
      dispatch: input.dispatch,
      walletPublicKey: input.walletPublicKey,
      senderPrivateAddress: form.privateAddress,
      spendScalarHex: await input.ensureWalletScalar(),
      assetId: form.assetId,
      issuer: form.issuer,
      amountDisplay: form.amount,
      decimals: form.decimals,
      token: form.selected.token,
      marketId: form.selected.marketId,
      sqrtPriceLimit: form.selected.quote,
    });
    input.navigate("/place/positions");
  } catch {
    form.setFailure(input.failedMessage);
  } finally {
    form.setPlacing(false);
  }
}

function isDust(units: bigint | undefined): boolean {
  return units !== undefined && belowDustFloor(units);
}

function setAsset(input: {
  parameters: URLSearchParams;
  setParameters: (next: URLSearchParams) => void;
  nextAssetId: string;
}) {
  const next = new URLSearchParams(input.parameters);
  next.set("assetId", input.nextAssetId);
  input.setParameters(next);
}
