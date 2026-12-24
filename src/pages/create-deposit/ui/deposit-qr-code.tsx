import React from "react";
import { useTranslation } from "react-i18next";
import { PaymentQrCode } from "@/shared/ui/payment-qr-code";

interface DepositQrCodeProperties {
  value: string;
}

export function DepositQrCode({
  value,
}: DepositQrCodeProperties): React.JSX.Element {
  const { t: translate } = useTranslation("deposit");
  return <PaymentQrCode value={value} label={translate("depositQrCode")} />;
}
