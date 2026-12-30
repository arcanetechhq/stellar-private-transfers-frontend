import React from "react";
import { useTranslation } from "react-i18next";

export function FrozenReveal(properties: {
  addressReveal: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <label className="pl-reveal" data-testid="invoice-address-reveal">
      <input
        type="checkbox"
        checked={properties.addressReveal}
        disabled
        readOnly
      />
      <span>{translate("addressRevealFrozen")}</span>
    </label>
  );
}
