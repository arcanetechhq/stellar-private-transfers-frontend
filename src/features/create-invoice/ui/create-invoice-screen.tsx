import React from "react";
import { useTranslation } from "react-i18next";
import type { AssetWithTrustline } from "@/entities/asset";
import { useCreateInvoiceForm } from "../lib/use-create-invoice-form";
import { CreateInvoiceAssetSelect } from "./create-invoice-asset-select";

type FormValues = {
  asset: string;
  amount: string;
  description: string;
  addressReveal: boolean;
};

type FieldsProperties = {
  form: FormValues;
  assets: AssetWithTrustline[];
  selectedAsset: AssetWithTrustline | undefined;
  setAsset: (asset: string) => void;
  setAmount: (amount: string) => void;
  setDescription: (description: string) => void;
};

function InvoiceFields(properties: FieldsProperties): React.JSX.Element {
  const { t: translate } = useTranslation("invoice");
  const { form, assets, selectedAsset, setAsset, setAmount, setDescription } =
    properties;
  return (
    <div className="invoice-fields">
      <div className="invoice-field invoice-asset-field">
        <span className="invoice-field__label">{translate("asset")}</span>
        <CreateInvoiceAssetSelect
          assets={assets}
          selectedAsset={selectedAsset}
          onSelect={(asset) => setAsset(asset.clientContract ?? "")}
        />
      </div>
      <label className="invoice-field">
        <span className="invoice-field__label">{translate("amount")}</span>
        <input
          className="invoice-field__input"
          data-testid="create-invoice-amount-input"
          value={form.amount}
          onChange={(event) => setAmount(event.target.value)}
          placeholder={translate("amountPlaceholder")}
          inputMode="decimal"
          spellCheck={false}
        />
      </label>
      <label className="invoice-field invoice-description-field">
        <span className="invoice-field__label">{translate("description")}</span>
        <textarea
          className="invoice-field__input invoice-field__textarea"
          data-testid="create-invoice-description-input"
          value={form.description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder={translate("optional")}
          rows={3}
        />
      </label>
    </div>
  );
}

type FormProperties = FieldsProperties & {
  connected: boolean;
  submit: () => Promise<void>;
  submitting: boolean;
  canSubmit: boolean;
  error: string | undefined;
  setAddressReveal: (addressReveal: boolean) => void;
};

function InvoiceDraftForm(properties: FormProperties): React.JSX.Element {
  const { connected, submit, submitting, canSubmit, error } = properties;
  const { t: translate } = useTranslation("invoice");
  return (
    <section className="invoice-flow" data-testid="create-invoice-screen">
      <div className="send-money-card invoice-card">
        <div>
          <h1 className="transfer-flow__title">
            {translate("newInvoiceTitle")}
          </h1>
          <p className="invoice-share-card__hint">
            {translate("newInvoiceDescription")}
          </p>
        </div>
        <InvoiceFields
          form={properties.form}
          assets={properties.assets}
          selectedAsset={properties.selectedAsset}
          setAsset={properties.setAsset}
          setAmount={properties.setAmount}
          setDescription={properties.setDescription}
        />
        {error === undefined ? undefined : (
          <p className="send-money-error" role="alert">
            {error}
          </p>
        )}
        {connected ? undefined : (
          <p className="send-money-error" role="status">
            {translate("connectToCreate")}
          </p>
        )}
        <label
          className="invoice-reveal-check"
          data-testid="create-invoice-address-reveal"
        >
          <input
            type="checkbox"
            checked={properties.form.addressReveal}
            onChange={(event) =>
              properties.setAddressReveal(event.target.checked)
            }
          />
          <span>{translate("addressReveal")}</span>
        </label>
        <button
          type="button"
          className="send-money-continue"
          data-testid="create-invoice-submit"
          disabled={!canSubmit}
          onClick={() => {
            void submit();
          }}
        >
          {submitting ? translate("creating") : translate("createInvoice")}
        </button>
      </div>
    </section>
  );
}

export function CreateInvoiceScreen(): React.JSX.Element {
  const state = useCreateInvoiceForm();
  return (
    <InvoiceDraftForm
      connected={state.connected}
      form={state.form}
      assets={state.assets}
      selectedAsset={state.selectedAsset}
      setAsset={state.setAsset}
      setAmount={state.setAmount}
      setDescription={state.setDescription}
      setAddressReveal={state.setAddressReveal}
      submit={state.submit}
      submitting={state.submitting}
      canSubmit={state.canSubmit}
      error={state.error}
    />
  );
}
