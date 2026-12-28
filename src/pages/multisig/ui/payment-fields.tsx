import React from "react";
import { useTranslation } from "react-i18next";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { ValueFields } from "@/shared/ui/payment-composer";
import { useAccountAssets } from "../model/use-account-assets";
import type { PaymentState } from "../model/use-payment";
import { usePeople } from "../model/use-people";
import { ContactOptions } from "./member-fields";
import { TermField } from "./term-field";

const MAX_COMMENT_LENGTH = 200;

function CommentField({ state }: { state: PaymentState }): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { draft, edit, busy } = state;
  return (
    <div className="pl-field">
      <label htmlFor="tre-comment">{translate("comment")}</label>
      <input
        id="tre-comment"
        maxLength={MAX_COMMENT_LENGTH}
        placeholder={translate("commentHint")}
        value={draft.comment}
        disabled={busy}
        onChange={(event) => {
          edit({ comment: event.target.value });
        }}
      />
    </div>
  );
}

export function PaymentFields(properties: {
  account: SharedAccountView;
  state: PaymentState;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { list } = useAccountAssets();
  const { account, state } = properties;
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
          edit({ asset: next?.contract ?? "" });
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
      </div>
      <CommentField state={state} />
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
