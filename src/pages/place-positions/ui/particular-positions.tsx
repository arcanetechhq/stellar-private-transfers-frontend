import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SavedInterestDeposit } from "@/entities/interest-deposit";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/ui/collapsible";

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
  const amount = String(input.position.underlying);
  const xccy = input.position.protocolId === "xccy";
  return (
    <div
      className="placement-particular"
      data-testid="interest-deposit"
      data-underlying={amount}
      data-principal={xccy ? amount : undefined}
      data-locked-rate={input.position.lockedRate}
      data-exit-time={input.position.exitTime}
      data-credited={input.position.creditedPayout}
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
  returning: boolean;
  collectLabel: string;
  exitLabel: string;
  onCollect: (position: SavedInterestDeposit) => void;
}) {
  if (input.position.protocolId === "xccy") {
    return (
      <button
        type="button"
        className="placement-action"
        data-testid="exit-interest-deposit"
        data-exit="inactive"
        disabled
      >
        {input.exitLabel}
      </button>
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
