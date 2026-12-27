import { Clock3, Link2Off } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";

export function InvoiceStatusPage(properties: {
  heading: "Unknown invoice" | "Expired invoice";
  testId: string;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const expired = properties.heading === "Expired invoice";
  return (
    <div
      className="pl-confirmed pl-inactive"
      role="alert"
      data-testid={properties.testId}
    >
      <span>{expired ? <Clock3 size={22} /> : <Link2Off size={22} />}</span>
      <h1>{translate(expired ? "expiredTitle" : "missing")}</h1>
      <p>{translate(expired ? "expiredNotice" : "missingHint")}</p>
    </div>
  );
}
