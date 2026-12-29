import React from "react";
import { Eye, Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { assetMoney } from "@/features/shared-accounts";
import { shortenStellarAddress } from "@/shared/lib/shorten-stellar-address";
import { PaymentTicket } from "@/shared/ui/payment-composer";
import { formatAmount } from "../lib/format";
import { amountOf } from "../lib/payment-amount";
import type { PaymentDraft } from "../lib/payment-draft";
import { isAccountAddress } from "../lib/team-rules";
import { useAccountAssets } from "../model/use-account-assets";
import type { PaymentReview, PaymentState } from "../model/use-payment";
import { usePeople } from "../model/use-people";
import { CopyValue, Money } from "./primitives";
import { NO_STROOPS } from "@/shared/lib/stellar/stroops";

const BADGE_ICON_SIZE = 15;
const ICON_SIZE = 17;

export function PaymentTerms(properties: {
  account: SharedAccountView;
  draft: PaymentDraft;
  review: PaymentReview;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { describe } = useAccountAssets();
  const { account, draft, review } = properties;
  const people = usePeople(account);
  const asset = describe(draft.asset);
  const name = people.nameOf(draft.recipient);
  return (
    <dl className="tre-details gt-fields gt-terms">
      <div>
        <dt>{translate("amount")}</dt>
        <dd>
          <strong>
            <Money amount={review.amount} asset={asset} />
          </strong>
        </dd>
      </div>
      <div className="tre-wide">
        <dt>
          {translate("recipient")}
          {name ? ` · ${name}` : ""}
        </dt>
        <dd>
          <CopyValue value={draft.recipient} />
        </dd>
      </div>
      <div>
        <dt>{translate("fee")}</dt>
        <dd>
          <Money amount={review.fee} asset={asset} />
        </dd>
      </div>
      <div>
        <dt>{translate("totalDebit")}</dt>
        <dd>
          <Money amount={review.amount + review.fee} asset={asset} />
        </dd>
      </div>
      <div className="tre-wide">
        <dt>{translate("contract")}</dt>
        <dd>
          <CopyValue value={draft.asset} />
        </dd>
      </div>
    </dl>
  );
}

export function PaymentPreview(properties: {
  account: SharedAccountView;
  state: PaymentState;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { describe } = useAccountAssets();
  const { account, state } = properties;
  const { draft, review } = state;
  const asset = describe(draft.asset);
  const money = assetMoney(account, { asset: draft.asset });
  const total = review ? review.amount + review.fee : undefined;
  const isValid = isAccountAddress(draft.recipient);
  const show = (value: bigint | undefined) =>
    value === undefined || value < NO_STROOPS ? (
      "—"
    ) : (
      <Money amount={value} asset={asset} />
    );
  return (
    <div className="pl-customer">
      <PaymentTicket
        label={translate("proposalPreview")}
        identity={
          <bdi className="tre-source" title={account.name}>
            {account.name}
          </bdi>
        }
        badge={
          <span className="pl-preview">
            <Eye size={BADGE_ICON_SIZE} />
            {translate("proposalPreview")}
          </span>
        }
        amountLabel={translate("transferAmount")}
        assetId={asset.ticker}
        formattedAmount={formatAmount(amountOf(draft.amount) ?? NO_STROOPS)}
      >
        <span className="tre-payee">{translate("recipient")}</span>
        <bdi title={isValid ? draft.recipient : undefined}>
          {isValid ? shortenStellarAddress(draft.recipient) : "—"}
        </bdi>
      </PaymentTicket>
      <dl className="tre-details tre-available ui-card">
        <div>
          <dt>
            <Wallet size={ICON_SIZE} />
            {translate("available")}
          </dt>
          <dd>
            <strong>{show(money.available)}</strong>
          </dd>
        </div>
        <div>
          <dt>{translate("fee")}</dt>
          <dd>{show(review?.fee)}</dd>
        </div>
        <div>
          <dt>{translate("totalDebit")}</dt>
          <dd>
            <strong>{show(total)}</strong>
          </dd>
        </div>
        <div>
          <dt>{translate("after")}</dt>
          <dd>
            {show(total === undefined ? undefined : money.available - total)}
          </dd>
        </div>
      </dl>
    </div>
  );
}
