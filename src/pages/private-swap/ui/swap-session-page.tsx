import React from "react";
import { Check, Loader2, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useParams } from "react-router";
import "@/shared/styles/transfer-flow.css";
import type { SwapView } from "@/features/private-swap";
import { stroopsToAmountInputString } from "@/shared/lib/stellar/stroops";
import { TokenIcon } from "@/shared/ui/token-icon";
import type { SwapAssetOption } from "../model/use-swap-party";
import { useSwapPage, type SwapStep } from "../model/use-swap-page";
import { SwapShareLink } from "./swap-share-link";
import "./private-swap.css";

const EXPLORER_TX = "https://stellar.expert/explorer/testnet/tx";
const WAITING_STEPS = new Set<SwapStep>([
  "waitingAcceptance",
  "waitingTakerProof",
  "waitingMaker",
  "proving",
  "settling",
  "cancelling",
]);
const CANCELLABLE_STEPS = new Set<SwapStep>([
  "waitingAcceptance",
  "waitingTakerProof",
  "confirm",
  "waitingMaker",
]);
const ACTIONS: Partial<Record<SwapStep, string>> = {
  review: "accept",
  confirm: "confirm",
};

function StepIcon({ step }: { step: SwapStep }): React.JSX.Element | undefined {
  if (WAITING_STEPS.has(step)) {
    return <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />;
  }
  if (step === "settled") {
    return <Check className="h-5 w-5" aria-hidden="true" />;
  }
  if (step === "cancelled" || step === "failed" || step === "taken") {
    return <X className="h-5 w-5" aria-hidden="true" />;
  }
  return undefined;
}

function SwapAmount({
  title,
  amount,
  asset,
}: {
  title: string;
  amount: string;
  asset: SwapAssetOption | undefined;
}): React.JSX.Element {
  return (
    <div className="send-money-amount-row send-money-amount-row--output">
      <div className="send-money-amount-row__meta">
        <span>{title}</span>
      </div>
      <div className="swap-amount">
        <TokenIcon
          ticker={asset?.assetId ?? "?"}
          logoUrl={asset?.logoUrl}
          size={32}
        />
        <span>
          {stroopsToAmountInputString(BigInt(amount))} {asset?.assetId ?? "?"}
        </span>
      </div>
    </div>
  );
}

function SwapTermsCard({
  view,
  assets,
}: {
  view: SwapView;
  assets: SwapAssetOption[];
}): React.JSX.Element {
  const { t: translate } = useTranslation("swap");
  const { offer, record } = view;
  const find = (contract: string) =>
    assets.find((asset) => asset.contract === contract);
  const sold = { amount: offer.sellAmount, asset: find(offer.sellAsset) };
  const bought = { amount: offer.buyAmount, asset: find(offer.buyAsset) };
  const isMaker = record?.role === "maker";
  return (
    <>
      <div className="send-money-amount-panel">
        <SwapAmount
          title={translate("youGive")}
          {...(isMaker ? sold : bought)}
        />
        <SwapAmount
          title={translate("youReceive")}
          {...(isMaker ? bought : sold)}
        />
      </div>
      <div className="send-money-summary-row">
        <span>{translate("fee")}</span>
        <span className="send-money-summary-row__value">
          {translate("noFee")}
        </span>
      </div>
    </>
  );
}

function SwapActions({
  page,
  step,
}: {
  page: ReturnType<typeof useSwapPage>;
  step: SwapStep;
}): React.JSX.Element {
  const { t: translate } = useTranslation("swap");
  const action = ACTIONS[step];
  const hash = page.view?.session.transactionHash;
  return (
    <>
      {action ? (
        <button
          type="button"
          className="send-money-continue"
          data-testid="swap-proceed"
          disabled={page.busy}
          onClick={() => void page.proceed()}
        >
          {translate(action)}
        </button>
      ) : undefined}
      {step === "settled" && hash ? (
        <a
          className="send-money-continue"
          data-testid="swap-transaction"
          href={`${EXPLORER_TX}/${hash}`}
          target="_blank"
          rel="noreferrer"
        >
          {translate("viewTransaction")}
        </a>
      ) : undefined}
      {CANCELLABLE_STEPS.has(step) ? (
        <button
          type="button"
          className="swap-cancel"
          data-testid="swap-cancel"
          disabled={page.busy}
          onClick={() => void page.cancel()}
        >
          {translate("cancel")}
        </button>
      ) : undefined}
      {step === "cancelled" || step === "failed" ? (
        <Link className="send-money-continue" to="/swap">
          {translate("newSwap")}
        </Link>
      ) : undefined}
    </>
  );
}

function useFailureReason(
  page: ReturnType<typeof useSwapPage>,
): string | undefined {
  const { t: translate } = useTranslation("swap");
  const reason = page.view?.session.reason;
  return page.step === "failed" && reason
    ? translate(`errors.${reason}`, reason)
    : undefined;
}

export function SwapSessionPage(): React.JSX.Element {
  const { t: translate } = useTranslation("swap");
  const { swapId = "" } = useParams();
  const { hash } = useLocation();
  const keyHex = hash.slice(1);
  const page = useSwapPage({ id: swapId, keyHex });
  const { view, step } = page;
  const reason = useFailureReason(page);
  const error = page.error ?? reason;
  return (
    <div className="workspace__inner">
      <div className="transfer-route">
        <div className="transfer-flow" data-testid="swap-session">
          {step ? (
            <h2
              className="swap-status"
              data-testid="swap-status"
              data-step={step}
              aria-live="polite"
            >
              <StepIcon step={step} />
              {translate(`status.${step}`)}
            </h2>
          ) : undefined}
          <div className="send-money-card">
            {view ? <SwapTermsCard view={view} assets={page.assets} /> : undefined}
            {step === "waitingAcceptance" ? (
              <SwapShareLink link={globalThis.location.href} />
            ) : undefined}
            {error ? (
              <div className="send-money-error" role="alert">
                {error}
              </div>
            ) : undefined}
          </div>
          {step ? <SwapActions page={page} step={step} /> : undefined}
        </div>
      </div>
    </div>
  );
}
