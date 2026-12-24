import React from "react";
import "./asset-identity.css";
import { AssetRowIcon } from "./asset-row-icon";

type AssetIdentityProperties = {
  ticker: string;
  name: string;
  logoUrl?: string | null;
};

export function AssetIdentity({
  ticker,
  name,
  logoUrl,
}: AssetIdentityProperties) {
  const iconTicker = ticker || name;
  if (!name && !ticker) {
    return <></>;
  }
  return (
    <span className="asset-identity">
      <AssetRowIcon ticker={iconTicker} logoUrl={logoUrl} />
      {name ? <span className="asset-identity__name">{name}</span> : undefined}
    </span>
  );
}
