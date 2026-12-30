import {
  operationOutcome,
  type OperationOutcome,
} from "@/shared/lib/protocol-relay/operation-outcome";
import { createLocalPendingPrivateOperationStore } from "./persist-pending-private-operation.js";

export type OperationKey = { walletPublicKey: string; operationId: string };

export async function readOperationOutcome(
  key: OperationKey,
): Promise<OperationOutcome> {
  return operationOutcome(
    await createLocalPendingPrivateOperationStore().read(key),
  );
}
