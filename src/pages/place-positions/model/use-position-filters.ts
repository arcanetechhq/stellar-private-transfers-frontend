import { useState } from "react";

export function usePositionFilters() {
  const [protocolId, setProtocolId] = useState("");
  const [assetId, setAssetId] = useState("");
  const [query, setQuery] = useState("");
  return {
    protocolId,
    assetId,
    query,
    setProtocolId,
    setAssetId,
    setQuery,
  };
}
