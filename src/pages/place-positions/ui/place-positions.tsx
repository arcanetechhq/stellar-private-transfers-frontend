import { useTranslation } from "react-i18next";
import { useGetAssetsQuery, type AssetDto } from "@/entities/asset";
import {
  filterInterestDepositGroups,
  groupInterestDeposits,
  openInterestDeposits,
  selectSavedInterestDeposits,
  type InterestDepositGroup,
} from "@/entities/interest-deposit";
import {
  useExitInterestDeposit,
  useInterestDepositScan,
  usePlacementBalance,
  useReturnInterestDeposit,
} from "@/features/place-interest-deposit";
import { useWalletPrivateAddress } from "@/features/register-private-address";
import { useAppSelector } from "@/store";
import "@/shared/styles/placement.css";
import "@/shared/styles/transfer-flow.css";
import { groupControlId, lineControlId } from "../lib/control-id";
import { useControlActivity } from "../model/use-control-activity";
import { usePositionFilters } from "../model/use-position-filters";
import { PositionFilters } from "./position-filters";
import { PositionGroup } from "./position-group";

export function PlacePositions() {
  const { t: translate } = useTranslation("placement");
  const saved = useAppSelector(selectSavedInterestDeposits);
  const { data: assets } = useGetAssetsQuery();
  const balance = usePlacementBalance(saved[0]?.assetId ?? "");
  const { ensureWalletScalar } = useWalletPrivateAddress();
  useInterestDepositScan({
    privateAddress: balance.privateAddress,
    ensureWalletScalar,
  });
  const collecting = useReturnInterestDeposit({
    privateAddress: balance.privateAddress,
  });
  const exiting = useExitInterestDeposit({
    privateAddress: balance.privateAddress,
  });
  const busy = collecting.returning || exiting.exiting;
  const activity = useControlActivity(busy);
  const filters = usePositionFilters();
  const named = namedGroups(
    groupInterestDeposits(openInterestDeposits(saved)),
    assets ?? [],
  );
  const assetId = selectedAssetId(named, filters.assetId);
  const visible = filterInterestDepositGroups({
    groups: named,
    protocolId: filters.protocolId,
    assetId,
    query: filters.query,
  });

  return (
    <PositionsFrame
      title={translate("positionsTitle")}
      subtitle={translate("positionsSubtitle")}
      emptyLabel={translate("emptyPositions")}
      named={named}
      visible={visible}
      assetId={assetId}
      protocolId={filters.protocolId}
      query={filters.query}
      liveBalance={balance.liveBalance}
      mainAddress={collecting.mainAddress}
      returning={busy}
      activeId={activity.shownId}
      returnError={collecting.failure}
      exitError={exiting.failure}
      onProtocol={filters.setProtocolId}
      onAsset={filters.setAssetId}
      onQuery={filters.setQuery}
      onCollectGroup={(group) => {
        activity.mark(groupControlId(group));
        if (group.protocolId === "xccy") {
          exiting.exitGroup(group.positions);
          return;
        }
        void collecting.sendAll(group.positions);
      }}
      onCollect={(position) => {
        activity.mark(lineControlId(position.account));
        if (position.protocolId === "xccy") {
          exiting.exit(position);
          return;
        }
        void collecting.send(position);
      }}
    />
  );
}

function PositionsFrame(input: {
  title: string;
  subtitle: string;
  emptyLabel: string;
  named: Array<
    InterestDepositGroup & { instrumentName: string; logoUrl?: string | null }
  >;
  visible: Array<
    InterestDepositGroup & { instrumentName: string; logoUrl?: string | null }
  >;
  assetId: string;
  protocolId: string;
  query: string;
  liveBalance: string;
  mainAddress: string;
  returning: boolean;
  activeId: string;
  returnError: string | undefined;
  exitError: string | undefined;
  onProtocol: (protocolId: string) => void;
  onAsset: (assetId: string) => void;
  onQuery: (query: string) => void;
  onCollectGroup: (group: InterestDepositGroup) => void;
  onCollect: (position: InterestDepositGroup["positions"][number]) => void;
}) {
  return (
    <div className="workspace__inner">
      <section
        className="transfer-route"
        data-testid="place-positions"
        data-main={input.mainAddress}
        data-return-address={input.mainAddress}
      >
        <div className="transfer-flow placement-positions">
          <h2 className="transfer-flow__title">{input.title}</h2>
          <p className="placement-page__subtitle">{input.subtitle}</p>
          <div className="send-money-card">
            <PositionFilters
              groups={input.named}
              protocolId={input.protocolId}
              assetId={input.assetId}
              query={input.query}
              onProtocol={input.onProtocol}
              onAsset={input.onAsset}
              onQuery={input.onQuery}
            />
          </div>
          <span
            data-testid="placement-balance"
            data-live={input.liveBalance}
            hidden
          />
          <PositionList
            groups={input.visible}
            emptyLabel={input.emptyLabel}
            returning={input.returning}
            activeId={input.activeId}
            onCollectGroup={input.onCollectGroup}
            onCollect={input.onCollect}
          />
          <ActionError testId="return-error" message={input.returnError} />
          <ActionError testId="exit-error" message={input.exitError} />
        </div>
      </section>
    </div>
  );
}

function ActionError(input: { testId: string; message: string | undefined }) {
  if (!input.message) {
    return;
  }
  return (
    <p className="placement-error" data-testid={input.testId}>
      {input.message}
    </p>
  );
}

function PositionList(input: {
  groups: Array<
    InterestDepositGroup & { instrumentName: string; logoUrl?: string | null }
  >;
  emptyLabel: string;
  returning: boolean;
  activeId: string;
  onCollectGroup: (group: InterestDepositGroup) => void;
  onCollect: (position: InterestDepositGroup["positions"][number]) => void;
}) {
  if (input.groups.length === 0) {
    return <p className="placement-empty">{input.emptyLabel}</p>;
  }
  return (
    <div className="placement-position-list">
      {input.groups.map((group) => (
        <PositionGroup
          key={`${group.protocolId}:${group.assetId}`}
          group={group}
          returning={input.returning}
          activeId={input.activeId}
          onCollectGroup={input.onCollectGroup}
          onCollect={input.onCollect}
        />
      ))}
    </div>
  );
}

function selectedAssetId(
  groups: InterestDepositGroup[],
  assetId: string,
): string {
  return groups.some((group) => group.assetId === assetId) ? assetId : "";
}

function namedGroups(groups: InterestDepositGroup[], assets: AssetDto[]) {
  return groups.map((group) => {
    const asset = assets.find((item) => item.assetId === group.assetId);
    return {
      ...group,
      instrumentName: asset?.name ?? group.instrument,
      logoUrl: asset?.logoUrl,
    };
  });
}
