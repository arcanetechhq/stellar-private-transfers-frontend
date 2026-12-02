import { ChevronDown } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { type XccyMarketOffer } from "@/features/place-interest-deposit";
import {
  ALULA_LOGO_URL,
  BLEND_LOGO_URL,
  XOXNO_LOGO_URL,
} from "@/shared/config/placement-protocols";
import { useDismissOnOutsideClick } from "@/shared/hooks";
import {
  marketTerm,
  type MarketTerm,
} from "@/shared/lib/xccy-market/format-fixed-rate";
import { formatTickPercent } from "@/shared/lib/xccy-market/format-tick-percent";
import { ProtocolMark } from "@/shared/ui/protocol-mark";

type MarketFacts = {
  venue: string;
  term: string;
  rate: string;
};

type Translate = (key: string, options?: { count: number }) => string;

export function MarketPicker(input: {
  markets: XccyMarketOffer[];
  selected: XccyMarketOffer | undefined;
  onChoose: (marketId: string) => void;
}) {
  const { t: translate } = useTranslation("placement");
  const menu = useDismissOnOutsideClick<HTMLDivElement>();
  const selected = input.selected;
  const label = translate("selectMarket");
  return (
    <React.Fragment>
      <div ref={menu.ref} className="xccy-market-select">
        <MarketControl
          selected={selected}
          facts={marketFacts(selected, translate)}
          open={menu.isOpen}
          label={label}
          onToggle={() => {
            toggleWhenListed(input.markets.length, menu.toggle);
          }}
        />
        <MarketList
          open={menu.isOpen}
          markets={input.markets}
          selectedId={chosenMarketId(selected)}
          label={label}
          onChoose={(marketId) => {
            input.onChoose(marketId);
            menu.close();
          }}
        />
      </div>
    </React.Fragment>
  );
}

function marketFacts(
  selected: XccyMarketOffer | undefined,
  translate: Translate,
): MarketFacts | undefined {
  if (selected === undefined) {
    return;
  }
  return describeMarket(selected, translate);
}

function chosenMarketId(selected: XccyMarketOffer | undefined): string {
  return selected?.marketId ?? "";
}

function toggleWhenListed(count: number, toggle: () => void): void {
  if (count > 0) {
    toggle();
  }
}

function MarketList(input: {
  open: boolean;
  markets: XccyMarketOffer[];
  selectedId: string;
  label: string;
  onChoose: (marketId: string) => void;
}) {
  if (!input.open) {
    return;
  }
  return (
    <MarketMenu
      markets={input.markets}
      selectedId={input.selectedId}
      label={input.label}
      onChoose={input.onChoose}
    />
  );
}

function MarketControl(input: {
  selected: XccyMarketOffer | undefined;
  facts: MarketFacts | undefined;
  open: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="xccy-market-select__button"
      data-testid="xccy-market"
      {...controlDataset({
        selected: input.selected,
        facts: input.facts,
        open: input.open,
      })}
      aria-haspopup="menu"
      aria-expanded={input.open}
      aria-label={input.label}
      onClick={input.onToggle}
    >
      {input.selected && input.facts ? (
        <MarketCard market={input.selected} facts={input.facts} />
      ) : (
        <span className="xccy-market-card__name">{input.label}</span>
      )}
      <ChevronDown size={18} strokeWidth={1.6} />
    </button>
  );
}

function controlDataset(input: {
  selected: XccyMarketOffer | undefined;
  facts: MarketFacts | undefined;
  open: boolean;
}) {
  return {
    "data-open": input.open ? "true" : undefined,
    "data-market": textOrEmpty(input.selected?.marketId),
    "data-venue": textOrEmpty(input.selected?.venue),
    "data-name": textOrEmpty(input.selected?.name),
    "data-term": textOrEmpty(input.facts?.term),
    "data-rate": textOrEmpty(input.facts?.rate),
    "data-selected": input.selected === undefined ? "false" : "true",
  };
}

function textOrEmpty(value: string | undefined): string {
  return value ?? "";
}

function MarketMenu(input: {
  markets: XccyMarketOffer[];
  selectedId: string;
  label: string;
  onChoose: (marketId: string) => void;
}) {
  const { t: translate } = useTranslation("placement");
  return (
    <span className="xccy-market-menu" role="menu" aria-label={input.label}>
      {input.markets.map((market) => (
        <button
          type="button"
          key={market.marketId}
          className="xccy-market-option"
          data-testid="xccy-market-option"
          data-market={market.marketId}
          role="menuitemradio"
          aria-checked={market.marketId === input.selectedId}
          onClick={() => {
            input.onChoose(market.marketId);
          }}
        >
          <MarketCard
            market={market}
            facts={describeMarket(market, translate)}
          />
        </button>
      ))}
    </span>
  );
}

function MarketCard(input: { market: XccyMarketOffer; facts: MarketFacts }) {
  return (
    <span className="xccy-market-card">
      <span className="xccy-market-card__line">
        <span className="xccy-market-card__venue">
          <ProtocolMark
            label={input.facts.venue}
            logoUrl={venueLogo(input.market.venue)}
          />
          <span className="xccy-market-card__venue-name">
            {input.facts.venue}
          </span>
        </span>
        <span className="xccy-market-card__name">{input.market.name}</span>
      </span>
      <span className="xccy-market-card__line">
        <span className="xccy-market-card__term">{input.facts.term}</span>
        <span className="xccy-market-card__rate">{input.facts.rate}</span>
      </span>
    </span>
  );
}

function venueLogo(venue: XccyMarketOffer["venue"]): string {
  if (venue === "blend") {
    return BLEND_LOGO_URL;
  }
  if (venue === "xoxno") {
    return XOXNO_LOGO_URL;
  }
  return ALULA_LOGO_URL;
}

function describeMarket(
  market: XccyMarketOffer,
  translate: Translate,
): MarketFacts {
  const term = marketTerm(market.termStart, market.closingStart);
  return {
    venue: translate(`venues.${market.venue}`),
    term: termLabel(term, translate),
    rate: formatTickPercent(Number(market.tick)),
  };
}

function termLabel(term: MarketTerm | undefined, translate: Translate): string {
  if (term === undefined) {
    return "";
  }
  const key = term.unit === "days" ? "termDays" : "termHours";
  return translate(key, { count: term.count });
}
