import React from "react";
import { useTranslation } from "react-i18next";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { ValueFields } from "@/shared/ui/payment-composer";
import { useAccountAssets } from "../model/use-account-assets";
import type { PaymentKind } from "../lib/payment-draft";
import type { PaymentState } from "../model/use-payment";
import { usePeople } from "../model/use-people";
import { ContactOptions } from "./member-fields";
import { TermField } from "./term-field";

export function PaymentFields(properties: {
  account: SharedAccountView;
  kind: PaymentKind;
  state: PaymentState;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { list } = useAccountAssets();
  const { account, kind, state } = properties;
  const { draft, edit, issue, busy } = state;
  const people = usePeople(account);
  const recipientName = people.nameOf(draft.recipient);
  const options = list.map(({ contract, ticker, name, logoUrl }) => ({
    assetId: ticker,
    name,
    logoUrl,
    contract,
  }));
  const selected = options.find(({ contract }) => contract === draft.asset);
  return (
    <div className="gt-fields">
      <ValueFields
        amountId="tre-amount"
        amountLabel={translate("amount")}
        placeholder={translate("amountHint")}
        amount={draft.amount}
        keepsCommas
        onAmount={(amount) => {
          edit({ amount });
        }}
        disabled={busy}
        error={issue === "invalidAmount" ? translate(issue) : undefined}
        assetFieldId="tre-asset"
        assetLabel={translate("asset")}
        asset={selected?.assetId ?? ""}
        onAsset={(ticker) => {
          const next = options.find(({ assetId }) => assetId === ticker);
          if (next) {
            edit({ asset: next.contract });
          }
        }}
        options={options}
      />
      <div className="pl-field">
        <label htmlFor="tre-recipient">{translate("recipient")}</label>
        <ContactOptions />
        <input
          className="tre-address"
          id="tre-recipient"
          dir="ltr"
          autoComplete="off"
          spellCheck={false}
          autoCapitalize="none"
          list="group-contacts"
          placeholder={translate("recipientHint")}
          value={draft.recipient}
          disabled={busy}
          onChange={(event) => {
            edit({ recipient: event.target.value.trim() });
          }}
          aria-invalid={issue === "invalidAddress"}
          aria-describedby="gt-message"
        />
        {recipientName ? (
          <p className="tre-muted">{recipientName}</p>
        ) : undefined}
        {kind === "withdrawal" ? (
          <p className="tre-muted">{translate("noMemo")}</p>
        ) : undefined}
      </div>
      <TermField
        days={draft.days}
        disabled={busy}
        change={(days) => {
          edit({ days });
        }}
      />
    </div>
  );
}
