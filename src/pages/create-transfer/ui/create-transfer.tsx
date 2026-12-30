import React from "react";
import "@/shared/styles/transfer-flow.css";
import { useTranslation } from "react-i18next";
import { useAppSelector } from "@/store";
import { selectContacts } from "@/entities/contact";
import { UnsettledOperationModal } from "@/shared/ui/unsettled-operation-modal";
import { useCreateTransfer } from "../model/use-create-transfer";
import { TransferReviewModal } from "./transfer-review-modal";
import { TransferSendPanel } from "./transfer-send-panel";
import { TransferSuccessModal } from "./transfer-success-modal";

function resolveRecipientLabel(input: {
  recipient: string;
  contacts: { name: string; stellarAddress: string }[];
  manualRecipientLabel: string;
}): string {
  const recipientTrim = input.recipient.trim();
  const contact = input.contacts.find(
    (item) => item.stellarAddress.trim() === recipientTrim,
  );
  if (contact) {
    return contact.name;
  }
  if (recipientTrim) {
    return input.manualRecipientLabel;
  }
  return "—";
}

export function CreateTransfer(): React.JSX.Element {
  const transfer = useCreateTransfer();
  const contacts = useAppSelector(selectContacts);
  const { t: translate } = useTranslation("transfer");
  const linkNote = translate(
    transfer.isLinkLater ? "unsettled.linkLater" : "unsettled.noLink",
  );

  return (
    <div className="workspace__inner">
      <div className="transfer-route">
        <div className="transfer-flow">
          <h2 className="transfer-flow__title">{translate("flowTitle")}</h2>
          <TransferSendPanel
            assets={transfer.assets}
            selectedToken={transfer.selectedToken}
            amount={transfer.amount}
            recipient={transfer.recipient}
            recipientErrorKey={transfer.recipientErrorKey}
            recipientRegistryStatus={transfer.recipientRegistryStatus}
            totalAmount={transfer.totalAmount}
            canContinue={transfer.canSubmit}
            isSubmitting={transfer.isSubmitting}
            noteLimitAlert={transfer.noteLimitAlert}
            excludeStellarAddress={transfer.publicKey ?? undefined}
            linkGeneration={transfer.linkGeneration}
            onLinkGenerationChange={transfer.setLinkGeneration}
            onAmountChange={transfer.handleAmountChange}
            onRecipientChange={transfer.setRecipient}
            onTokenSelect={transfer.handleTokenSelect}
            onMaxAmount={transfer.handleMaxAmount}
            onContinue={transfer.handleOpenReview}
          />
        </div>
      </div>

      <TransferReviewModal
        open={transfer.step === "review"}
        selectedToken={transfer.selectedToken}
        amount={transfer.amount}
        recipient={transfer.recipient}
        isSubmitting={transfer.isSubmitting}
        submitError={transfer.submitError}
        retryAllowed={transfer.relayAction?.retryAllowed}
        fallbackAllowed={transfer.relayAction?.fallbackAllowed}
        onRetry={transfer.handleRetry}
        onFallback={transfer.handleFallback}
        onClose={transfer.handleCloseReview}
        onConfirm={transfer.handleConfirmSend}
      />

      <TransferSuccessModal
        open={transfer.step === "success"}
        result={transfer.successResult}
        recipientLabel={resolveRecipientLabel({
          recipient: transfer.recipient,
          contacts,
          manualRecipientLabel: translate("manualRecipient"),
        })}
        onDone={transfer.handleSuccessDone}
      />

      <UnsettledOperationModal
        open={transfer.step === "unsettled"}
        testId="transfer-unsettled"
        title={translate("unsettled.title")}
        description={translate("unsettled.description")}
        note={transfer.linkGeneration ? linkNote : undefined}
        doneLabel={translate("success.done")}
        onDone={transfer.handleSuccessDone}
      />
    </div>
  );
}
