import { Link, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import {
  placementProtocolPath,
  placementProtocols,
} from "@/shared/config/placement-protocols";
import { ProtocolMark } from "@/shared/ui/protocol-mark";
import "@/shared/styles/placement.css";
import "@/shared/styles/transfer-flow.css";

export function PlaceProtocols() {
  const { t: translate } = useTranslation("placement");
  const [parameters] = useSearchParams();
  const assetId = parameters.get("assetId") ?? "";

  return (
    <div className="workspace__inner">
      <section className="transfer-route" data-testid="place-protocols">
        <div className="transfer-flow">
          <h2 className="transfer-flow__title">{translate("title")}</h2>
          <p className="placement-page__subtitle">{translate("subtitle")}</p>
          <div className="send-money-card">
            <ul className="placement-protocol-list">
              {placementProtocols().map((protocol) => (
                <li
                  key={protocol.id}
                  className="placement-protocol"
                  data-testid="placement-protocol"
                  data-protocol={protocol.id}
                >
                  <ProtocolMark
                    label={translate(`protocols.${protocol.id}.name`)}
                    logoUrl={protocol.logoUrl}
                  />
                  <span className="placement-protocol__copy">
                    <span
                      className="placement-protocol__name"
                      data-testid="placement-protocol-name"
                    >
                      {translate(`protocols.${protocol.id}.name`)}
                    </span>
                    <span className="placement-protocol__description">
                      {translate(`protocols.${protocol.id}.description`)}
                    </span>
                  </span>
                  <Link
                    className="placement-action"
                    data-testid={`place-protocol-${protocol.id}`}
                    to={placementProtocolPath(protocol.id, assetId)}
                  >
                    {translate("place")}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <Link className="placement-page__link" to="/place/positions">
            {translate("positionsLink")}
          </Link>
        </div>
      </section>
    </div>
  );
}
