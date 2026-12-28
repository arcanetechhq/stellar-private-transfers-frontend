import { readOperationOutcome } from "@/entities/pending-private-operation";
import { thisClientNeededLinks } from "../model/needed-links";
import {
  type NeededLinkTracker,
  trackNeededLink,
} from "../model/track-needed-link";

export function trackTransferLink(transfer: {
  accountAddress: string;
  amount: string;
  asset: string;
}): NeededLinkTracker {
  return trackNeededLink(transfer, {
    links: thisClientNeededLinks(),
    readOutcome: readOperationOutcome,
    now: () => new Date(),
  });
}
