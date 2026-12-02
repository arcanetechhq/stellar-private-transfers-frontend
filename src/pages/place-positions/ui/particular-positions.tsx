import { ChevronDown, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SavedInterestDeposit } from "@/entities/interest-deposit";
import { useLedgerCloseSeconds, xccyExitControl } from "@/features/place-interest-deposit";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/ui/collapsible";
import { lineControlId } from "../lib/control-id";
import { formatExitClock, formatLockedAnnualRate } from "../lib/format-xccy-facts";

type ParticularPositionsProperties = {
  positions: SavedInterestDeposit[];
  returning: boolean;
  activeId: string;
  onCollect: (position: SavedInterestDeposit) => void;
};

export function ParticularPositions({
  positions,
  returning,
  activeId,
  onCollect,
}: ParticularPositionsProperties) {
  const { t: translate } = useTranslation("placement");
  return (
    <Collapsible className="placement-disclosure-root" defaultOpen={false}>
      <CollapsibleTrigger
        className="placement-disclosure"
        data-testid="particular-positions"
      >
        <span>{translate("particularPositions")}</span>
        <ChevronDown className="placement-disclosure__chevron" size={16} />
      </CollapsibleTrigger>
      <CollapsibleContent className="placement-disclosure__content">
        {positions.map((position) => (
          <PositionLine
            key={position.account}
            position={position}
            returning={returning}
            pending={activeId === lineControlId(position.account)}
            collectLabel={translate("collect")}
            onCollect={onCollect}
          />
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}

function PositionLine(input: {
  position: SavedInterestDeposit;
  returning: boolean;
  pending: boolean;
  collectLabel: string;
  onCollect: (position: SavedInterestDeposit) => void;
}) {
  const { t: translate } = useTranslation("placement");
  const nowSeconds = useLedgerCloseSeconds(
    input.position.protocolId === "xccy" && input.position.underlying !== 0,
  );
  const amount = String(input.position.underlying);
  const xccy = input.position.protocolId === "xccy";
  return (
    <div
      className="placement-particular"
      data-testid="interest-deposit"
      data-underlying={amount}
      data-principal={xccy ? amount : undefined}
      data-credited-payout={creditedDisplay(input.position)}
      data-locked-rate={input.position.lockedRate}
      data-exit-time={input.position.exitTime}
      data-credited={input.position.creditedPayout}
      data-settle-tx={input.position.settleTx}
      data-deposit-tx={input.position.depositTx}
      data-account={input.position.account}
      data-tx={input.position.txId ?? ""}
      data-recipient={input.position.recipient ?? ""}
    >
      <span>
        {amount} {input.position.assetId.toUpperCase()}
      </span>
      <XccyFacts position={input.position} />
      <PositionAction
        position={input.position}
        amount={amount}
        nowSeconds={nowSeconds}
        returning={input.returning}
        pending={input.pending}
        collectLabel={input.collectLabel}
        exitLabel={translate("exit")}
        onCollect={input.onCollect}
      />
    </div>
  );
}

function XccyFacts(input: { position: SavedInterestDeposit }) {
  const { t: translate, i18n } = useTranslation("placement");
  if (input.position.protocolId !== "xccy") {
    return;
  }
  return (
    <>
      <span data-testid="locked-rate">
        {translate("lockedRate")} {formatLockedAnnualRate(input.position.lockedRate)}
      </span>
      <span data-testid="exit-time">
        {translate("exitTime")} {formatExitClock(input.position.exitTime, i18n.language)}
      </span>
    </>
  );
}

function PositionAction(input: {
  position: SavedInterestDeposit;
  amount: string;
  nowSeconds: bigint | undefined;
  returning: boolean;
  pending: boolean;
  collectLabel: string;
  exitLabel: string;
  onCollect: (position: SavedInterestDeposit) => void;
}) {
  if (input.position.protocolId === "xccy") {
    return (
      <XccyExit
        position={input.position}
        nowSeconds={input.nowSeconds}
        returning={input.returning}
        pending={input.pending}
        exitLabel={input.exitLabel}
        onCollect={input.onCollect}
      />
    );
  }
  if (input.position.underlying === 0) {
    return;
  }
  return (
    <button
      type="button"
      className="send-money-continue send-money-continue--inline"
      data-testid="return-interest-deposit"
      data-amount={input.amount}
      disabled={input.returning}
      onClick={() => {
        input.onCollect(input.position);
      }}
    >
      <ActionLoader pending={input.pending} />
      {input.collectLabel}
    </button>
  );
}

function XccyExit(input: {
  position: SavedInterestDeposit;
  nowSeconds: bigint | undefined;
  returning: boolean;
  pending: boolean;
  exitLabel: string;
  onCollect: (position: SavedInterestDeposit) => void;
}) {
  const control = xccyExitControl({
    underlying: input.position.underlying,
    exitTime: input.position.exitTime,
    ...(input.position.creditedPayout === undefined
      ? {}
      : { creditedPayout: input.position.creditedPayout }),
    nowSeconds: input.nowSeconds,
  });
  if (control === "hidden") {
    return;
  }
  return (
    <button
      type="button"
      className="send-money-continue send-money-continue--inline"
      data-testid="exit-interest-deposit"
      data-exit={control}
      disabled={control !== "ready" || input.returning}
      onClick={() => {
        input.onCollect(input.position);
      }}
    >
      <ActionLoader pending={input.pending} />
      {input.exitLabel}
    </button>
  );
}

function ActionLoader(input: { pending: boolean }) {
  if (!input.pending) {
    return;
  }
  return <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />;
}

function creditedDisplay(position: SavedInterestDeposit): string | undefined {
  if (position.creditedPayout === undefined || BigInt(position.creditedPayout) <= 0n) {
    return undefined;
  }
  return String(position.underlying);
}
