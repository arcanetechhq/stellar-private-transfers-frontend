import React from "react";
import { List, Plus, Vault } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import {
  sharedAccountPaths,
  useSharedAccounts,
} from "@/features/shared-accounts";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
} from "@/shared/ui/select";
import { nameMarkers } from "../lib/similar-names";

const ICON_SIZE = 18;
const MENU_OFFSET = 6;
const MENU_PADDING = 12;
const ALL = "all";
const CREATE = "create";

function AccountOption(properties: {
  account: SharedAccountView;
  marker: string | undefined;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, marker } = properties;
  return (
    <SelectItem
      value={account.id}
      textValue={account.name}
      className="groups-account-option"
    >
      <span className="tre-option-icon">
        <Vault size={ICON_SIZE} aria-hidden="true" />
      </span>
      <span className="groups-account-name">
        <bdi>{account.name}</bdi>
        {marker ? (
          <span className="groups-name-marker">{marker}</span>
        ) : undefined}
      </span>
      {account.team ? (
        <span className="groups-account-status" data-active={!account.isClosed}>
          {account.isClosed
            ? translate("closedLabel")
            : translate("policy", {
                required: account.team.threshold,
                total: account.team.members.length,
              })}
        </span>
      ) : undefined}
    </SelectItem>
  );
}

export function AccountSelect({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const navigate = useNavigate();
  const { accounts } = useSharedAccounts();
  const listed = accounts.filter(
    ({ id, status }) => status === "added" || id === account.id,
  );
  const markers = nameMarkers(listed);
  const marker = markers.get(account.id);
  const select = (value: string) => {
    if (value === ALL) {
      void navigate(sharedAccountPaths.all);
      return;
    }
    if (value === CREATE) {
      void navigate(sharedAccountPaths.create, { state: { from: account.id } });
      return;
    }
    void navigate(sharedAccountPaths.account(value));
  };
  return (
    <h2 className="tre-name">
      <Select value={account.id} onValueChange={select}>
        <SelectTrigger
          className="tre-switch"
          aria-label={translate("switch")}
          title={account.name}
        >
          <bdi>{account.name}</bdi>
          {marker ? (
            <span className="groups-name-marker">{marker}</span>
          ) : undefined}
        </SelectTrigger>
        <SelectContent
          className="tre-menu tre-switch-menu"
          position="popper"
          align="start"
          sideOffset={MENU_OFFSET}
          collisionPadding={MENU_PADDING}
        >
          {listed.map((item) => (
            <AccountOption
              key={item.id}
              account={item}
              marker={markers.get(item.id)}
            />
          ))}
          <SelectSeparator className="groups-menu-divider" />
          <SelectItem value={ALL}>
            <span className="tre-option-icon">
              <List size={ICON_SIZE} aria-hidden="true" />
            </span>
            <span>{translate("allAccounts")}</span>
          </SelectItem>
          <SelectItem value={CREATE} className="groups-create-option">
            <span className="tre-option-icon">
              <Plus size={ICON_SIZE} aria-hidden="true" />
            </span>
            <span>{translate("create")}</span>
          </SelectItem>
        </SelectContent>
      </Select>
    </h2>
  );
}
