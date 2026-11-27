import { useTranslation } from "react-i18next";
import { useGetAssetsQuery, type AssetDto } from "@/entities/asset";
import {
  filterInterestDepositGroups,
  groupInterestDeposits,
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
  const filters = usePositionFilters();
  const named = namedGroups(groupInterestDeposits(saved), assets ?? []);
  const visible = filterInterestDepositGroups({
    groups: named,
    protocolId: filters.protocolId,
    assetId: filters.assetId,
    query: filters.query,
  });

  return (
    <div className="workspace__inner">
      <section
        className="transfer-route"
        data-testid="place-positions"
        data-main={collecting.mainAddress}
        data-return-address={collecting.mainAddress}
      >
        <div className="transfer-flow placement-positions">
          <h2 className="transfer-flow__title">
            {translate("positionsTitle")}
          </h2>
          <p className="placement-page__subtitle">
            {translate("positionsSubtitle")}
          </p>
          <div className="send-money-card">
            <PositionFilters
              groups={named}
              protocolId={filters.protocolId}
              assetId={filters.assetId}
              query={filters.query}
              onProtocol={filters.setProtocolId}
              onAsset={filters.setAssetId}
              onQuery={filters.setQuery}
            />
          </div>
          <span
            data-testid="placement-balance"
            data-live={balance.liveBalance}
            hidden
          />
          <PositionList
            groups={visible}
            emptyLabel={translate("emptyPositions")}
            returning={collecting.returning || exiting.exiting}
            onCollectGroup={(group) => {
              if (group.protocolId === "xccy") {
                exiting.exitGroup(group.positions);
                return;
              }
              void collecting.sendAll(group.positions);
            }}
            onCollect={(position) => {
              if (position.protocolId === "xccy") {
                exiting.exit(position);
                return;
              }
              void collecting.send(position);
            }}
          />
          {collecting.failure ? (
            <p className="placement-error" data-testid="return-error">
              {collecting.failure}
            </p>
          ) : undefined}
          {exiting.failure ? (
            <p className="placement-error" data-testid="exit-error">
              {exiting.failure}
            </p>
          ) : undefined}
        </div>
      </section>
    </div>
  );
}

function PositionList(input: {
  groups: Array<
    InterestDepositGroup & { instrumentName: string; logoUrl?: string | null }
  >;
  emptyLabel: string;
  returning: boolean;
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
          onCollectGroup={input.onCollectGroup}
          onCollect={input.onCollect}
        />
      ))}
    </div>
  );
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
