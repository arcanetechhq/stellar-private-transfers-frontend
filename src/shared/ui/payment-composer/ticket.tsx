import React, { useId } from "react";
import { ArcnMark } from "@/shared/assets/logo-arcn";
import { AssetRowIcon } from "@/shared/ui/asset-row-icon";
import "./composer.css";

const LINE_COUNT = 32;
const STEP = 4;
const OFFSET = 114;
const SLOPE = 2;
const CURVE = 130;
const LONG_AMOUNT_LENGTH = 7;
const LOCAL_TICKERS = new Set(["usdc", "usdt", "xlm"]);

function wavePath(index: number): string {
  const shift = index * STEP;
  return (
    "M-10 " +
    (OFFSET + shift) +
    " C 118 " +
    (CURVE + shift * SLOPE) +
    ", 232 " +
    (CURVE - shift) +
    ", 351 " +
    (OFFSET - index) +
    " S 460 " +
    (CURVE + index) +
    ", 560 " +
    (shift - OFFSET / SLOPE)
  );
}

function ArcaneWaves(): React.JSX.Element {
  const gradient = useId();
  return (
    <svg
      className="pl-waves"
      viewBox="0 0 540 300"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="1" x2="1" y2="0">
          <stop stopColor="#74a9ff" stopOpacity=".05" />
          <stop offset=".5" stopColor="#9de4ff" stopOpacity=".75" />
          <stop offset="1" stopColor="#a1c9ff" stopOpacity=".25" />
        </linearGradient>
      </defs>
      <g stroke={"url(#" + gradient + ")"} strokeWidth=".8">
        {Array.from({ length: LINE_COUNT }, (_unused, index) => {
          const path = wavePath(index);
          return <path key={path} d={path} />;
        })}
      </g>
    </svg>
  );
}

export function CurrencyIcon(properties: { code: string }): React.JSX.Element {
  const asset = properties.code.toLowerCase();
  const local = LOCAL_TICKERS.has(asset);
  return (
    <span className="pl-token" aria-hidden="true">
      <AssetRowIcon
        key={asset}
        ticker={properties.code.toUpperCase()}
        logoUrl={local ? "/assets/tokens/" + asset + ".svg" : undefined}
      />
    </span>
  );
}

function AmountLabel(properties: {
  amount: string;
  assetId: string;
  amountTestId?: string;
}): React.JSX.Element {
  const [whole, fraction = "00"] = properties.amount.split(".");
  return (
    <div
      className="pl-total"
      data-long={properties.amount.length > LONG_AMOUNT_LENGTH}
      {...(properties.amountTestId
        ? { "data-testid": properties.amountTestId }
        : {})}
    >
      <span
        className="pl-digits"
        style={
          {
            "--amount-width": whole.length + fraction.length + 1,
          } as React.CSSProperties
        }
      >
        {whole}
        <span className="pl-fraction">.{fraction}</span>
      </span>
      <span className="pl-total-token">
        <CurrencyIcon code={properties.assetId} />
        {properties.assetId.toUpperCase()}
      </span>
    </div>
  );
}

type TicketProperties = {
  label: string;
  identity: React.ReactNode;
  badge?: React.ReactNode;
  amountLabel: string;
  formattedAmount: string;
  assetId: string;
  amountTestId?: string;
  children: React.ReactNode;
};

export function PaymentTicket(
  properties: TicketProperties,
): React.JSX.Element {
  return (
    <section className="pl-ticket" aria-label={properties.label}>
      <ArcaneWaves />
      <div className="pl-ticket-top">
        <div className="pl-seller">
          <ArcnMark />
          {properties.identity}
        </div>
        {properties.badge}
      </div>
      <div className="pl-ticket-main">
        <p>{properties.amountLabel}</p>
        <AmountLabel
          amount={properties.formattedAmount}
          assetId={properties.assetId}
          amountTestId={properties.amountTestId}
        />
      </div>
      <div className="pl-ticket-bottom">{properties.children}</div>
    </section>
  );
}
