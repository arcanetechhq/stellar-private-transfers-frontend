import React from "react";
import { useTranslation } from "react-i18next";

export function SwapShareLink({ link }: { link: string }): React.JSX.Element {
  const { t: translate } = useTranslation("swap");
  const [copied, setCopied] = React.useState(false);
  return (
    <div className="swap-share">
      <p className="swap-share__title">{translate("shareTitle")}</p>
      <div className="swap-share__row">
        <input
          readOnly
          aria-label={translate("shareTitle")}
          data-testid="swap-link"
          value={link}
          onFocus={(event) => event.target.select()}
        />
        <button
          type="button"
          className="send-money-max"
          onClick={() => {
            void navigator.clipboard
              .writeText(link)
              .then(() => setCopied(true));
          }}
        >
          {translate(copied ? "copied" : "copy")}
        </button>
      </div>
      <p className="swap-share__text">{translate("shareText")}</p>
    </div>
  );
}
