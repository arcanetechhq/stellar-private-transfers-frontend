import React from "react";
import { useTranslation } from "react-i18next";

function MissingPaymentLink(properties: {
  createLink: () => Promise<string>;
  onCreated: (paymentLink: string) => void;
}): React.JSX.Element {
  const { t: translate } = useTranslation("transfer");
  const [isCreating, setIsCreating] = React.useState(false);

  async function handleCreate(): Promise<void> {
    setIsCreating(true);
    try {
      properties.onCreated(await properties.createLink());
    } catch (error: unknown) {
      console.error("Payment link was not created:", error);
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <div className="send-success-missing-link" data-testid="payment-link-missing">
      <p role="alert" className="send-success-warning">
        {translate("success.linkNotCreated")}
      </p>
      <button
        type="button"
        className="send-review-action send-review-action--cancel"
        data-testid="payment-link-retry"
        disabled={isCreating}
        onClick={() => void handleCreate()}
      >
        {translate(isCreating ? "success.creatingLink" : "success.createLink")}
      </button>
    </div>
  );
}

export function TransferPaymentLink(properties: {
  paymentLink: string | undefined;
  retryPaymentLink: (() => Promise<string>) | undefined;
}): React.JSX.Element | undefined {
  const [createdLink, setCreatedLink] = React.useState<string>();
  const paymentLink = properties.paymentLink ?? createdLink;
  if (paymentLink) {
    return (
      <a
        className="payment-link-pass"
        href={paymentLink}
        data-testid="payment-link"
      >
        {paymentLink}
      </a>
    );
  }
  if (!properties.retryPaymentLink) {
    return undefined;
  }
  return (
    <MissingPaymentLink
      createLink={properties.retryPaymentLink}
      onCreated={setCreatedLink}
    />
  );
}
