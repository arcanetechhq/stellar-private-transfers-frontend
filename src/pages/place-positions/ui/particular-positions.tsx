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
  const amount = String(input.position.underlying);
  return (
    <div
      className="placement-particular"
      data-testid="interest-deposit"
      data-underlying={amount}
      data-account={input.position.account}
      data-tx={input.position.txId ?? ""}
      data-recipient={input.position.recipient ?? ""}
    >
      <span>
        {amount} {input.position.assetId.toUpperCase()}
      </span>
      {input.position.underlying === 0 ? undefined : (
        <button
          type="button"
          className="placement-action"
          data-testid="return-interest-deposit"
          data-amount={amount}
          disabled={input.returning}
          onClick={() => {
            input.onCollect(input.position);
          }}
        >
          {input.collectLabel}
        </button>
      )}
    </div>
  );
}
