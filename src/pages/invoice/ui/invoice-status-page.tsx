import { Clock3, Link2Off, LockKeyhole, XCircle } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";

const STATUS_TEXT = {
  "Unknown invoice": { Icon: Link2Off, title: "missing", text: "missingHint" },
  "Expired invoice": {
    Icon: Clock3,
    title: "expiredTitle",
    text: "expiredNotice",
  },
  "Cancelled invoice": {
    Icon: XCircle,
    title: "cancelled.title",
    text: "cancelled.notice",
  },
  "Locked invoice": {
    Icon: LockKeyhole,
    title: "locked.title",
    text: "locked.notice",
  },
} as const;

export function InvoiceStatusPage(properties: {
  heading: keyof typeof STATUS_TEXT;
  testId: string;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { Icon, title, text } = STATUS_TEXT[properties.heading];
  return (
    <div
      className="pl-confirmed pl-inactive"
      role="alert"
      data-testid={properties.testId}
    >
      <span>
        <Icon size={22} />
      </span>
      <h1>{translate(title)}</h1>
      <p>{translate(text)}</p>
    </div>
  );
}
