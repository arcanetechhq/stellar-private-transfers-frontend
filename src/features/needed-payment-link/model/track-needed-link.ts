import type { OperationOutcome } from "@/shared/lib/protocol-relay/operation-outcome";
import { isOutcomeUnknown } from "@/shared/lib/protocol-relay/outcome-unknown";
import type { NeededLink, NeededLinks } from "./needed-links";

type StartedTransfer = Pick<
  NeededLink,
  | "walletPublicKey"
  | "operationId"
  | "recipientCommitment"
  | "recipientNullifier"
  | "escrowNonce"
>;

type TrackPorts = {
  links: NeededLinks;
  readOutcome: (link: NeededLink) => Promise<OperationOutcome>;
  now: () => Date;
};

export type NeededLinkTracker = {
  start: (transfer: StartedTransfer) => void;
  sent: (transactionId: string) => void;
  created: (paymentLinkUrl: string) => void;
  failed: (error: unknown) => Promise<boolean>;
  finish: () => void;
};

const openInForm = new Set<string>();

// NOTE: While the form is open it creates the link itself. The background must not create the same link at the same time.
export function isOpenInForm(operationId: string): boolean {
  return openInForm.has(operationId);
}

export function trackNeededLink(
  transfer: Pick<NeededLink, "accountAddress" | "amount" | "asset">,
  ports: TrackPorts,
): NeededLinkTracker {
  let link: NeededLink | undefined;
  const update = (change: Partial<NeededLink>) => {
    if (link) {
      link = { ...link, ...change };
      ports.links.save(link);
    }
  };
  return {
    start: (started) => {
      link = { ...transfer, ...started, createdAt: ports.now().toISOString() };
      openInForm.add(link.operationId);
      ports.links.save(link);
    },
    sent: (transactionId) => {
      update({ transactionId });
    },
    created: (paymentLinkUrl) => {
      update({ paymentLinkUrl });
    },
    failed: async (error) => {
      if (!link || link.transactionId) {
        return false;
      }
      const outcome = isOutcomeUnknown(error)
        ? await ports.readOutcome(link)
        : undefined;
      if (outcome?.kind === "waiting" || outcome?.kind === "sent") {
        return true;
      }
      ports.links.remove(link.operationId);
      return false;
    },
    finish: () => {
      if (link) {
        openInForm.delete(link.operationId);
      }
    },
  };
}
