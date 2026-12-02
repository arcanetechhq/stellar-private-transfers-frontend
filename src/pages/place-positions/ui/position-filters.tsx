import { useTranslation } from "react-i18next";
import type { InterestDepositGroup } from "@/entities/interest-deposit";
import { placementProtocols } from "@/shared/config/placement-protocols";

type PositionFiltersProperties = {
  groups: InterestDepositGroup[];
  protocolId: string;
  assetId: string;
  query: string;
  onProtocol: (protocolId: string) => void;
  onAsset: (assetId: string) => void;
  onQuery: (query: string) => void;
};

export function PositionFilters({
  groups,
  protocolId,
  assetId,
  query,
  onProtocol,
  onAsset,
  onQuery,
}: PositionFiltersProperties) {
  const { t: translate } = useTranslation("placement");
  const assets = [...new Set(groups.map((group) => group.assetId))];
  const selectedAsset = assets.includes(assetId) ? assetId : "";

  return (
    <div className="placement-filters">
      <label>
        {translate("filterProtocol")}
        <select
          data-testid="position-protocol-filter"
          value={protocolId}
          onChange={(event) => {
            onProtocol(event.target.value);
          }}
        >
          <option value="">{translate("filterAll")}</option>
          {placementProtocols().map((protocol) => (
            <option key={protocol.id} value={protocol.id}>
              {translate(`protocols.${protocol.id}.name`)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {translate("filterAsset")}
        <select
          data-testid="position-asset-filter"
          value={selectedAsset}
          onChange={(event) => {
            onAsset(event.target.value);
          }}
        >
          <option value="">{translate("filterAll")}</option>
          {assets.map((id) => (
            <option key={id} value={id}>
              {id.toUpperCase()}
            </option>
          ))}
        </select>
      </label>
      <label>
        {translate("searchInstrument")}
        <input
          data-testid="position-search"
          value={query}
          placeholder={translate("searchInstrument")}
          onChange={(event) => {
            onQuery(event.target.value);
          }}
        />
      </label>
    </div>
  );
}
