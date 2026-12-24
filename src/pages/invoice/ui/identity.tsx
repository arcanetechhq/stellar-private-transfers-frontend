import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown } from "lucide-react";
import { shortenStellarAddress } from "@/shared/lib/shorten-stellar-address";

export function Destination(properties: {
  recipient: string;
}): React.JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <button
      type="button"
      className="pl-destination"
      title={translate(expanded ? "hideAddress" : "viewAddress")}
      aria-expanded={expanded}
      onClick={() => setExpanded(!expanded)}
    >
      <bdi>
        {expanded
          ? properties.recipient
          : shortenStellarAddress(properties.recipient)}
      </bdi>
      <ChevronDown size={15} aria-hidden="true" />
    </button>
  );
}
