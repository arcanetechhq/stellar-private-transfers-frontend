import type React from "react";
import { Eye, EyeOff } from "lucide-react";
import "./balance-card.css";

export function BalanceAmount({ value }: { value: string }): React.JSX.Element {
  const [whole, cents] = value.split(".");
  if (cents === undefined) {
    return <>{value}</>;
  }
  return (
    <>
      {whole}
      <span className="balance-card__amount-cents">.{cents}</span>
    </>
  );
}

export function BalanceVisibilityButton(properties: {
  hidden: boolean;
  label: string;
  toggle: () => void;
}): React.JSX.Element {
  return (
    <span className="balance-card__visibility-actions">
      <button
        type="button"
        aria-label={properties.label}
        title={properties.label}
        className="balance-card__icon-button"
        data-active={properties.hidden}
        onClick={properties.toggle}
      >
        {properties.hidden ? <Eye /> : <EyeOff />}
      </button>
    </span>
  );
}
