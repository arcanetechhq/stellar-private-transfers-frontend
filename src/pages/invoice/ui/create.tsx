import React from "react";
import { CalendarDays, Link2, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ValueFields } from "@/shared/ui/payment-composer";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useCreateInvoiceForm } from "@/features/create-invoice";
import { useCatalogAssetIdentity } from "@/entities/asset";
import { PaymentSummary } from "./summary";

const MAX_NOTE_LENGTH = 500;
const EXPIRY_PERIODS = ["1", "7", "30", "0"] as const;

function InvoiceExpiry(properties: {
  days: number;
  change: (days: number) => void;
  disabled: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const value = String(properties.days);
  return (
    <div className="pl-expiry-row">
      <label htmlFor="pl-expiry">
        <CalendarDays size={16} aria-hidden="true" />
        {translate("expires")}
      </label>
      <Select
        value={value}
        onValueChange={(next) => {
          properties.change(Number(next));
        }}
        disabled={properties.disabled}
      >
        <SelectTrigger
          id="pl-expiry"
          className="pl-expiration"
          aria-label={translate("expires")}
          data-testid="create-invoice-expiry-select"
        >
          <SelectValue>{translate("period." + value)}</SelectValue>
        </SelectTrigger>
        <SelectContent
          className="pl-menu pl-expiry-menu"
          align="end"
          sideOffset={6}
          collisionPadding={12}
        >
          {EXPIRY_PERIODS.map((period) => (
            <SelectItem
              key={period}
              value={period}
              data-testid="create-invoice-expiry-option"
              data-days={period}
            >
              {translate("period." + period)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function selectedTicker(
  assets: ReturnType<typeof useCreateInvoiceForm>["assets"],
  contract: string,
): string {
  const selected = assets.find(
    (asset) => (asset.clientContract ?? "") === contract,
  );
  return selected?.assetId ?? "";
}

function ComposerFields(properties: {
  state: ReturnType<typeof useCreateInvoiceForm>;
  ticker: string;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { state } = properties;
  const options = state.assets.map((asset) => ({
    assetId: asset.assetId,
    name: asset.name,
    logoUrl: asset.logoUrl,
  }));
  return (
    <>
      <ValueFields
        amountId="pl-amount"
        amountLabel={translate("amount")}
        placeholder={translate("amountHint")}
        amount={state.form.amount}
        onAmount={state.setAmount}
        assetFieldId="pl-currency"
        assetLabel={translate("asset")}
        asset={properties.ticker}
        onAsset={(nextTicker) => {
          const match = state.assets.find(
            (asset) => asset.assetId === nextTicker,
          );
          state.setAsset(match?.clientContract ?? "");
        }}
        options={options}
        disabled={state.submitting}
        amountTestId="create-invoice-amount-input"
        assetTestId="create-invoice-asset-select"
      />
      <div className="pl-field">
        <label htmlFor="pl-note">
          {translate("note")} <span>{translate("optional")}</span>
        </label>
        <input
          id="pl-note"
          data-testid="create-invoice-description-input"
          placeholder={translate("noteHint")}
          maxLength={MAX_NOTE_LENGTH}
          value={state.form.description}
          disabled={state.submitting}
          onChange={(event) => state.setDescription(event.target.value)}
        />
      </div>
      <label className="pl-reveal" data-testid="create-invoice-address-reveal">
        <input
          type="checkbox"
          checked={state.form.addressReveal}
          onChange={(event) => state.setAddressReveal(event.target.checked)}
        />
        <span>{translate("addressReveal")}</span>
      </label>
      <InvoiceExpiry
        days={state.form.expiresInDays}
        change={state.setExpiresInDays}
        disabled={state.submitting}
      />
    </>
  );
}

function InvoiceComposerForm(): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const state = useCreateInvoiceForm();
  const ticker = selectedTicker(state.assets, state.form.asset);
  const identity = useCatalogAssetIdentity(state.form.asset);
  const previewTicker = identity.ticker || ticker;
  return (
    <section className="pl-create" data-testid="create-invoice-screen">
      <form
        className="pl-form ui-card"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void state.submit();
        }}
      >
        <h2>{translate("title")}</h2>
        <ComposerFields state={state} ticker={ticker} />
        <small>{translate("invoiceSharing")}</small>
        {state.error ? <p role="alert">{state.error}</p> : undefined}
        {state.connected ? undefined : (
          <p className="pl-muted">{translate("connectToCreate")}</p>
        )}
        <button
          type="submit"
          className="pl-primary"
          data-testid="create-invoice-submit"
          disabled={!state.canSubmit}
        >
          {state.submitting ? (
            <Loader2 className="animate-spin" size={18} />
          ) : (
            <Link2 size={19} />
          )}
          {translate(state.submitting ? "creating" : "create")}
        </button>
      </form>
      <div className="pl-customer">
        <PaymentSummary
          preview
          amount={state.form.amount || "0"}
          assetId={previewTicker || "usdc"}
          note={state.form.description}
          recipient={state.accountAddress ?? ""}
          expiry={translate("period." + String(state.form.expiresInDays))}
        />
      </div>
    </section>
  );
}

export function Composer(): React.JSX.Element {
  return <InvoiceComposerForm />;
}
