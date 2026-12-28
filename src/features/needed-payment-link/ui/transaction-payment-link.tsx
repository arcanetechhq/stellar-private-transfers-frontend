import React, { useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { neededLinkPorts } from "../lib/needed-link-ports";
import { completeNeededLink } from "../model/create-needed-links";
import {
  type NeededLink,
  neededLinksSnapshot,
  subscribeNeededLinks,
  thisClientNeededLinks,
} from "../model/needed-links";

type CreationState = "idle" | "creating" | "failed";

function CreateLink(properties: {
  link: NeededLink;
  transactionId: string;
}): React.JSX.Element {
  const { t: translate } = useTranslation("transfer");
  const [state, setState] = useState<CreationState>("idle");

  async function create(): Promise<void> {
    setState("creating");
    try {
      await completeNeededLink(neededLinkPorts(), {
        ...properties.link,
        transactionId: properties.transactionId,
      });
    } catch (error: unknown) {
      console.error("Payment link was not created:", error);
      setState("failed");
    }
  }

  return (
    <>
      <button
        type="button"
        className="pl-secondary"
        data-testid="transaction-create-link"
        disabled={state === "creating"}
        onClick={() => {
          void create();
        }}
      >
        {translate(
          state === "creating" ? "success.creatingLink" : "success.createLink",
        )}
      </button>
      {state === "failed" ? (
        <span role="status">{translate("transferLink.failed")}</span>
      ) : undefined}
    </>
  );
}

export function TransactionPaymentLink(properties: {
  transactionId: string;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("transfer");
  useSyncExternalStore(subscribeNeededLinks, neededLinksSnapshot);
  const link = thisClientNeededLinks()
    .list()
    .find((item) => item.transactionId === properties.transactionId);
  if (!link) {
    return undefined;
  }
  return (
    <div className="transaction-detail-row" data-testid="transaction-link">
      <span className="transaction-detail-row__label">
        {translate("transferLink.label")}
      </span>
      {link.paymentLinkUrl ? (
        <a
          className="payment-link-pass"
          href={link.paymentLinkUrl}
          data-testid="transaction-link-url"
        >
          {link.paymentLinkUrl}
        </a>
      ) : (
        <CreateLink link={link} transactionId={properties.transactionId} />
      )}
    </div>
  );
}
