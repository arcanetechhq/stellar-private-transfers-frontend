import React from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useCreateInvoiceForm } from "../lib/use-create-invoice-form";
import type { CreateInvoiceResult } from "../lib/create-invoice-flow";

type FormValues = { asset: string; amount: string; description: string };

type FieldsProperties = {
  form: FormValues;
  setAsset: (asset: string) => void;
  setAmount: (amount: string) => void;
  setDescription: (description: string) => void;
};

function InvoiceFields(properties: FieldsProperties): React.JSX.Element {
  const { form, setAsset, setAmount, setDescription } = properties;
  return (
    <div className="add-contact-fields">
      <label className="add-contact-identifier">
        <span className="add-contact-identifier__copy">
          <span>Asset</span>
          <input
            data-testid="create-invoice-asset-input"
            value={form.asset}
            onChange={(event) => setAsset(event.target.value)}
            placeholder="Asset contract C-address"
            spellCheck={false}
          />
        </span>
      </label>
      <label className="add-contact-identifier">
        <span className="add-contact-identifier__copy">
          <span>Amount</span>
          <input
            data-testid="create-invoice-amount-input"
            value={form.amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="0"
            inputMode="decimal"
            spellCheck={false}
          />
        </span>
      </label>
      <label className="add-contact-identifier">
        <span className="add-contact-identifier__copy">
          <span>Description</span>
          <input
            data-testid="create-invoice-description-input"
            value={form.description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Optional"
          />
        </span>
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
};

function InvoiceDraftForm(properties: FormProperties): React.JSX.Element {
  const { connected, submit, submitting, canSubmit, error } = properties;
  const { t: translate } = useTranslation("invoice");
  return (
    <section className="add-contact-route" data-testid="create-invoice-screen">
      <div className="add-contact-flow">
        <div className="add-contact-copy">
          <h1 className="add-contact-copy__title">
            {translate("newInvoiceTitle")}
          </h1>
          <p className="add-contact-copy__description">
            {translate("newInvoiceDescription")}
          </p>
        </div>
        <div className="add-contact-form">
          <InvoiceFields
            form={properties.form}
            setAsset={properties.setAsset}
            setAmount={properties.setAmount}
            setDescription={properties.setDescription}
          />
          {error === undefined ? undefined : (
            <p className="add-contact-error" role="alert">
              {error}
            </p>
          )}
          {connected ? undefined : (
            <p className="add-contact-error" role="status">
              {translate("connectToCreate")}
            </p>
          )}
          <button
            type="button"
            className="add-contact-submit"
            data-testid="create-invoice-submit"
            disabled={!canSubmit}
            onClick={() => {
              void submit();
            }}
          >
            {submitting ? "Creating…" : "Create invoice"}
          </button>
        </div>
      </div>
    </section>
  );
}

function CreatedInvoiceLink(properties: {
  result: CreateInvoiceResult;
}): React.JSX.Element {
  return (
    <section
      className="add-contact-route"
      data-testid="create-invoice-success"
    >
      <div className="add-contact-flow">
        <div className="add-contact-copy">
          <h1 className="add-contact-copy__title">Invoice created</h1>
          <p className="add-contact-copy__description">
            Anyone with the link below can see the asset, the amount, and the
            description.
          </p>
        </div>
        <div className="add-contact-form">
          <div className="add-contact-fields">
            <label className="add-contact-identifier">
              <span className="add-contact-identifier__copy">
                <span>Shared link</span>
                <input
                  data-testid="create-invoice-share-url"
                  readOnly
                  value={properties.result.shareUrl}
                  spellCheck={false}
                />
              </span>
            </label>
          </div>
          <Link
            className="add-contact-submit"
            data-testid="open-invoice-link"
            to={`/invoices/${properties.result.invoiceId}`}
          >
            Open the invoice
          </Link>
        </div>
      </div>
    </section>
  );
}

export function CreateInvoiceScreen(): React.JSX.Element {
  const state = useCreateInvoiceForm();
  if (state.result) {
    return <CreatedInvoiceLink result={state.result} />;
  }
  return (
    <InvoiceDraftForm
      connected={state.connected}
      form={state.form}
      setAsset={state.setAsset}
      setAmount={state.setAmount}
      setDescription={state.setDescription}
      submit={state.submit}
      submitting={state.submitting}
      canSubmit={state.canSubmit}
      error={state.error}
    />
  );
}
