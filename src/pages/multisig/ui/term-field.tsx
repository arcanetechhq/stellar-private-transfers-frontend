import React from "react";
import { useTranslation } from "react-i18next";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { DEFAULT_TERM_DAYS, TERM_DAYS } from "../lib/request-term";

const MENU_OFFSET = 6;
const MENU_PADDING = 12;

export function TermField(properties: {
  days: number;
  change: (days: number) => void;
  disabled?: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { days, change, disabled } = properties;
  return (
    <details>
      <summary className="tre-muted">
        {translate("advanced")}
        {days === DEFAULT_TERM_DAYS
          ? undefined
          : ` · ${translate("approvalWindow")}: ${translate("days", { count: days })}`}
      </summary>
      <div className="tre-field groups-term">
        <label htmlFor="group-term">{translate("approvalWindow")}</label>
        <Select
          value={String(days)}
          disabled={disabled}
          onValueChange={(value) => {
            change(Number(value));
          }}
        >
          <SelectTrigger id="group-term" className="tre-field-trigger">
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            className="tre-menu"
            position="popper"
            sideOffset={MENU_OFFSET}
            collisionPadding={MENU_PADDING}
          >
            {TERM_DAYS.map((option) => (
              <SelectItem key={option} value={String(option)}>
                {translate("days", { count: option })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </details>
  );
}
