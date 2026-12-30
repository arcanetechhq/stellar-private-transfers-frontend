import type { OperationOutcome } from "@/shared/lib/protocol-relay/operation-outcome";
import type { NeededLink, NeededLinks } from "./needed-links";

const MAX_ATTEMPTS = 5;
const DAY_MS = 86_400_000;
const FORGET_AFTER_DAYS = 7;

export type SentLink = NeededLink & { transactionId: string };

export type NeededLinkPorts = {
  links: NeededLinks;
  readOutcome: (link: NeededLink) => Promise<OperationOutcome>;
  createLink: (link: SentLink) => Promise<string>;
  isOpenInForm: (operationId: string) => boolean;
  now: () => Date;
};

function isForgotten(link: NeededLink, now: Date): boolean {
  const age = now.getTime() - new Date(link.createdAt).getTime();
  return Number.isNaN(age) || age >= FORGET_AFTER_DAYS * DAY_MS;
}

async function sentTransactionId(
  ports: NeededLinkPorts,
  link: NeededLink,
): Promise<string | undefined> {
  if (link.transactionId) {
    return link.transactionId;
  }
  const outcome = await ports.readOutcome(link);
  if (outcome.kind === "sent") {
    return outcome.txId;
  }
  if (outcome.kind === "notSent" || isForgotten(link, ports.now())) {
    ports.links.remove(link.operationId);
  }
  return undefined;
}

export async function completeNeededLink(
  ports: Pick<NeededLinkPorts, "links" | "createLink">,
  sent: SentLink,
): Promise<void> {
  ports.links.save(sent);
  const paymentLinkUrl = await ports.createLink(sent);
  ports.links.save({ ...sent, paymentLinkUrl });
}

export function neededLinkSweep(
  ports: NeededLinkPorts,
): (walletPublicKey: string) => Promise<void> {
  const attempts = new Map<string, number>();
  let isRunning = false;

  async function complete(link: NeededLink): Promise<void> {
    const made = attempts.get(link.operationId) ?? 0;
    if (made >= MAX_ATTEMPTS) {
      return;
    }
    const transactionId = await sentTransactionId(ports, link);
    if (!transactionId) {
      return;
    }
    attempts.set(link.operationId, made + 1);
    await completeNeededLink(ports, { ...link, transactionId });
  }

  return async (walletPublicKey) => {
    if (isRunning) {
      return;
    }
    isRunning = true;
    try {
      for (const link of ports.links.list()) {
        const isOurs = link.walletPublicKey === walletPublicKey;
        if (
          !isOurs ||
          link.paymentLinkUrl ||
          ports.isOpenInForm(link.operationId)
        ) {
          continue;
        }
        await complete(link).catch((error: unknown) => {
          console.error("Payment link was not created:", error);
        });
      }
    } finally {
      isRunning = false;
    }
  };
}
