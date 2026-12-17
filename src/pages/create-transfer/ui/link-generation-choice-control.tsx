import React from "react";
import { useTranslation } from "react-i18next";
import { linkGenerationChoice } from "../model/link-generation-choice";

export function LinkGenerationChoiceControl(properties: {
  on: boolean;
  onChange: (on: boolean) => void;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("transfer");
  if (!linkGenerationChoice("transfer").shown) {
    return undefined;
  }
  return (
    <label className="generate-link-choice">
      <span>{translate("generateLink")}</span>
      <input
        type="checkbox"
        data-testid="generate-link"
        checked={properties.on}
        onChange={(event) => {
          properties.onChange(event.target.checked);
        }}
      />
    </label>
  );
}
