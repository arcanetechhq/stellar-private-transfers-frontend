import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { SavedInterestDeposit } from "@/entities/interest-deposit";
import { xccyExitControl } from "@/features/place-interest-deposit";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/ui/collapsible";

const EXIT_CLOCK_MS = 1000;

type ParticularPositionsProperties = {
  positions: SavedInterestDeposit[];
  returning: boolean;
  onCollect: (position: SavedInterestDeposit) => void;
};

export function ParticularPositions({
  positions,
  returning,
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
  collectLabel: string;
  onCollect: (position: SavedInterestDeposit) => void;
}) {
  const { t: translate } = useTranslation("placement");
  const nowSeconds = useExitSeconds(input.position);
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
        collectLabel={input.collectLabel}
        exitLabel={translate("exit")}
        onCollect={input.onCollect}
      />
    </div>
  );
}

function XccyFacts(input: { position: SavedInterestDeposit }) {
  const { t: translate } = useTranslation("placement");
  if (input.position.protocolId !== "xccy") {
    return;
  }
  return (
    <>
      <span data-testid="locked-rate">
        {translate("lockedRate")} {input.position.lockedRate}
      </span>
      <span data-testid="exit-time">
        {translate("exitTime")} {input.position.exitTime}
      </span>
    </>
  );
}

function PositionAction(input: {
  position: SavedInterestDeposit;
  amount: string;
  nowSeconds: bigint;
  returning: boolean;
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
      className="placement-action"
      data-testid="return-interest-deposit"
      data-amount={input.amount}
      disabled={input.returning}
      onClick={() => {
        input.onCollect(input.position);
      }}
    >
      {input.collectLabel}
    </button>
  );
}

function XccyExit(input: {
  position: SavedInterestDeposit;
  nowSeconds: bigint;
  returning: boolean;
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
      className="placement-action"
      data-testid="exit-interest-deposit"
      data-exit={control}
      disabled={control !== "ready" || input.returning}
      onClick={() => {
        input.onCollect(input.position);
      }}
    >
      {input.exitLabel}
    </button>
  );
}

function useExitSeconds(position: SavedInterestDeposit): bigint {
  const [now, setNow] = useState(currentSeconds);
  const open = position.protocolId === "xccy" && position.underlying !== 0;
  useEffect(() => {
    if (!open) {
      return;
    }
    const timer = setInterval(() => {
      setNow(currentSeconds());
    }, EXIT_CLOCK_MS);
    return () => {
      clearInterval(timer);
    };
  }, [open]);
  return now;
}

function currentSeconds(): bigint {
  return BigInt(Math.floor(Date.now() / 1000));
}

function creditedDisplay(position: SavedInterestDeposit): string | undefined {
  if (position.creditedPayout === undefined || BigInt(position.creditedPayout) <= 0n) {
    return undefined;
  }
  return String(position.underlying);
}
