import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { InterestDepositGroup } from "@/entities/interest-deposit";
import { useLedgerCloseSeconds, xccyGroupExitControl } from "@/features/place-interest-deposit";
import { BLEND_LOGO_URL, XCCY_LOGO_URL } from "@/shared/config/placement-protocols";
import { AssetRowIcon } from "@/shared/ui/asset-row-icon";
import { ProtocolMark } from "@/shared/ui/protocol-mark";
import { StackedLogos } from "@/shared/ui/stacked-logos";
import { groupControlId } from "../lib/control-id";
import { ParticularPositions } from "./particular-positions";

type NamedGroup = InterestDepositGroup & {
  instrumentName: string;
  logoUrl?: string | null;
};

type PositionGroupProperties = {
  group: NamedGroup;
  returning: boolean;
  activeId: string;
  onCollectGroup: (group: NamedGroup) => void;
  onCollect: (position: NamedGroup["positions"][number]) => void;
};

export function PositionGroup({
  group,
  returning,
  activeId,
  onCollectGroup,
  onCollect,
}: PositionGroupProperties) {
  const { t: translate } = useTranslation("placement");
  return (
    <article
      className="placement-position send-money-card"
      data-testid="interest-deposit-group"
      data-protocol={group.protocolId}
      data-asset={group.assetId.toUpperCase()}
      data-asset-id={group.assetId}
      data-instrument={group.instrument}
      data-amount={String(group.amount)}
    >
      <div className="placement-position__main">
        <StackedLogos
          back={
            <ProtocolMark
              label={translate(`protocols.${group.protocolId}.name`)}
              logoUrl={group.protocolId === "xccy" ? XCCY_LOGO_URL : BLEND_LOGO_URL}
            />
          }
          front={
            <AssetRowIcon ticker={group.instrument} logoUrl={group.logoUrl} />
          }
        />
        <span className="placement-position__copy">
          <span className="placement-position__protocol">
            {translate(`protocols.${group.protocolId}.name`)}
          </span>
          <span className="placement-position__instrument">
            {group.instrument}
          </span>
          <span className="placement-position__amount">
            {translate("underlying", {
              amount: String(group.amount),
              asset: group.instrument,
            })}
          </span>
        </span>
        <GroupCollect
          group={group}
          returning={returning}
          pending={activeId === groupControlId(group)}
          label={translate(group.protocolId === "xccy" ? "exit" : "collect")}
          onCollectGroup={onCollectGroup}
        />
      </div>
      <ParticularPositions
        positions={group.positions}
        returning={returning}
        activeId={activeId}
        onCollect={onCollect}
      />
    </article>
  );
}

function GroupCollect(input: {
  group: NamedGroup;
  returning: boolean;
  pending: boolean;
  label: string;
  onCollectGroup: (group: NamedGroup) => void;
}) {
  const nowSeconds = useLedgerCloseSeconds(input.group.protocolId === "xccy");
  const xccy = input.group.protocolId === "xccy";
  const groupExit = xccy
    ? xccyGroupExitControl({
        positions: input.group.positions,
        nowSeconds,
      })
    : undefined;
  const open = input.group.positions.some((position) => position.underlying !== 0);
  return (
    <button
      type="button"
      className="send-money-continue send-money-continue--inline"
      data-testid="collect-interest-group"
      data-exit={groupExit}
      disabled={input.returning || (xccy ? groupExit !== "ready" : !open)}
      onClick={() => {
        input.onCollectGroup(input.group);
      }}
    >
      {input.pending ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : null}
      {input.label}
    </button>
  );
}
