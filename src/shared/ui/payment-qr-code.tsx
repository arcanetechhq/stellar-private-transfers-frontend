import React from "react";
import QRCode from "react-qr-code";

type PaymentQrCodeProperties = {
  value: string;
  label: string;
  testId?: string;
};

export function PaymentQrCode({
  value,
  label,
  testId,
}: PaymentQrCodeProperties): React.JSX.Element {
  return (
    <div className="payment-qr" data-testid={testId}>
      <QRCode
        value={value}
        size={200}
        bgColor="#f1f5f9"
        fgColor="#05070d"
        role="img"
        aria-label={label}
      />
    </div>
  );
}
