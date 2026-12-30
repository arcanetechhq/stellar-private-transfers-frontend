import type { AppDispatch } from "@/store";
import {
  addCoin,
  finalizeCoin,
  findCoinItemByLedgerReference,
  type CoinData,
  type CoinWithMetadata,
} from "@/entities/coin";
import type { DeadOnArrivalReason } from "@/shared/lib/dead-on-arrival-reason.js";
import { addSeenTag } from "@/entities/coin-deliveries";
import {
  addTransaction,
  buildUserTransaction,
  type Transaction,
} from "@/entities/transaction";
import {
  readOwnTransactionWithPrivacyClient,
  resolveDeliveryOrigin,
  type DeliveryOrigin,
  type OwnOperation,
  type ReadOwnTransactionPort,
} from "./resolve-delivery-origin.js";
import { resolveIncomingInvoicePayment } from "./resolve-incoming-invoice-payment.js";

export type IncomingNoteDeadReason =
  | "commitment_mismatch"
  | "nullifier_consumed";

export type IncomingNoteAssessment =
  | { kind: "dead"; reason: IncomingNoteDeadReason }
  | { kind: "pending" }
  | { kind: "spendable" };

export interface IncomingNoteFields {
  value: string;
  nullifier: string;
  secret: string;
  commitment: string;
  asset_hi: string;
  asset_lo: string;
  application_id?: string;
}

interface IncomingDeliveryRow {
  id: number;
  tag_base64: string;
  created_at: string;
}

interface DecryptedDeliveryCoin {
  commitmentHex: string;
  coin: CoinData;
  depositScalarHex?: string;
  precommitementHex?: string;
  amountDisplay: number;
  txId: string;
  noteUserData?: string;
}

export type AssessIncomingDeliveryPort = (input: {
  note: IncomingNoteFields;
  commitmentHex: string;
  privKeyScalarHex: string;
  walletPublicKey: string;
  poolContractId: string;
}) => Promise<IncomingNoteAssessment>;

export type LocalTransaction = Pick<
  Transaction,
  "id" | "invoicePayment" | "type"
> &
  Partial<Pick<Transaction, "date">>;

const INCOMING_TX_ID_FALLBACK = "incoming";

function isSelfInitiatedIncoming(input: {
  txId: string;
  localTransactionIds: string[];
  existingType?: Transaction["type"];
}): boolean {
  return (
    input.localTransactionIds.includes(input.txId) &&
    input.existingType !== "received"
  );
}

function resolveIncomingTransferId(
  txId: string,
  deliveryRowId: number,
): string {
  const trimmed = txId.trim();
  if (trimmed && trimmed !== INCOMING_TX_ID_FALLBACK) {
    return trimmed;
  }
  return `coin-delivery-${deliveryRowId}`;
}

function noteFieldsFromCoin(coin: CoinData): IncomingNoteFields {
  return {
    value: coin.value,
    nullifier: coin.nullifier,
    secret: coin.secret,
    commitment: coin.commitment,
    asset_hi: coin.asset_hi,
    asset_lo: coin.asset_lo,
  };
}

async function tryAssessWithPrivacyClient(input: {
  note: IncomingNoteFields;
  commitmentHex: string;
  privKeyScalarHex: string;
  walletPublicKey: string;
  poolContractId: string;
}): Promise<IncomingNoteAssessment> {
  const { tryGetPrivacySdkClient } =
    await import("@/shared/lib/privacy-sdk/transact-context.js");
  const privacyClient = tryGetPrivacySdkClient();
  if (!privacyClient || !("assessIncomingNote" in privacyClient)) {
    return { kind: "pending" };
  }
  const assess = privacyClient.assessIncomingNote;
  if (typeof assess !== "function") {
    return { kind: "pending" };
  }
  return assess.call(privacyClient, input) as Promise<IncomingNoteAssessment>;
}

async function markDeliveryProcessedInSdk(
  deliveryId: number,
  markDeliveryProcessed?: (deliveryId: number) => Promise<void>,
): Promise<void> {
  if (markDeliveryProcessed) {
    await markDeliveryProcessed(deliveryId);
    return;
  }
  const { tryGetPrivacySdkClient } =
    await import("@/shared/lib/privacy-sdk/transact-context.js");
  const privacyClient = tryGetPrivacySdkClient();
  if (privacyClient) {
    await privacyClient.markDeliveryProcessed(deliveryId);
  }
}

async function defaultPersistSpendableCoinToSdk(
  coin: CoinWithMetadata,
  publicKey: string,
): Promise<void> {
  const { upsertCoinWithMetadataToSdk } =
    await import("@/shared/lib/privacy-sdk/upsert-private-record.js");
  await upsertCoinWithMetadataToSdk(coin, publicKey);
}

async function persistReceivedCoin(
  decrypted: DecryptedDeliveryCoin,
  parameters: {
    isSpent: boolean;
    privateAddress: string;
    assetId: string;
    poolContract: string;
    publicKey: string;
    dispatch: AppDispatch;
    persistSpendableCoinToSdk: (
      coin: CoinWithMetadata,
      publicKey: string,
    ) => Promise<void>;
  },
): Promise<void> {
  const coinFields: CoinWithMetadata = {
    commitmentHex: decrypted.commitmentHex,
    coin: decrypted.coin,
    depositScalarHex: decrypted.depositScalarHex,
    precommitementHex: decrypted.precommitementHex,
    privateAddress: parameters.privateAddress,
    assetId: parameters.assetId,
    poolContract: parameters.poolContract,
    amountDisplay: decrypted.amountDisplay,
    status: parameters.isSpent ? "spent" : "pending",
  };
  parameters.dispatch(addCoin(coinFields));
  await parameters.persistSpendableCoinToSdk(coinFields, parameters.publicKey);
  parameters.dispatch(finalizeCoin(decrypted.commitmentHex));
}

async function persistDeadOnArrivalCoin(
  decrypted: DecryptedDeliveryCoin,
  reason: DeadOnArrivalReason,
  parameters: {
    privateAddress: string;
    assetId: string;
    poolContract: string;
    dispatch: AppDispatch;
  },
): Promise<void> {
  parameters.dispatch(
    addCoin({
      commitmentHex: decrypted.commitmentHex,
      coin: decrypted.coin,
      depositScalarHex: decrypted.depositScalarHex,
      precommitementHex: decrypted.precommitementHex,
      privateAddress: parameters.privateAddress,
      assetId: parameters.assetId,
      poolContract: parameters.poolContract,
      amountDisplay: decrypted.amountDisplay,
      status: "dead",
      deadReason: reason,
    }),
  );
}

function transactionFromOwnOperation(input: {
  operation: OwnOperation;
  txId: string;
  assetId: string;
  privateAddress: string;
  date: string;
}): Transaction {
  return {
    ...buildUserTransaction({
      ...input.operation,
      txId: input.txId,
      assetId: input.assetId,
      senderPrivateAddress: input.privateAddress,
    }),
    date: input.date,
  };
}

async function recordIncomingTransferTransaction(parameters: {
  decrypted: DecryptedDeliveryCoin;
  row: IncomingDeliveryRow;
  assetId: string;
  localTransactionIds: string[];
  localTransactions?: readonly LocalTransaction[];
  publicKey: string;
  privateAddress: string;
  dispatch: AppDispatch;
  status: "completed" | "failed" | "pending";
  invalidIncomingReason?: DeadOnArrivalReason;
  origin?: DeliveryOrigin;
}): Promise<boolean> {
  const { decrypted, row } = parameters;
  const recordedId = resolveIncomingTransferId(decrypted.txId, row.id);
  const existing = parameters.localTransactions?.find(
    (transaction) => transaction.id === recordedId,
  );
  if (
    isSelfInitiatedIncoming({
      txId: decrypted.txId,
      localTransactionIds: parameters.localTransactionIds,
      existingType: existing?.type,
    })
  ) {
    return true;
  }
  const date = parameters.origin?.date ?? existing?.date ?? row.created_at;
  if (parameters.origin?.ownOperation) {
    parameters.dispatch(
      addTransaction(
        transactionFromOwnOperation({
          operation: parameters.origin.ownOperation,
          txId: recordedId,
          assetId: parameters.assetId,
          privateAddress: parameters.privateAddress,
          date,
        }),
      ),
    );
    return true;
  }
  const recorded = {
    id: recordedId,
    date,
    type: "received" as const,
    assetId: parameters.assetId,
    amount: decrypted.amountDisplay,
    counterparty: decrypted.txId,
    status: parameters.status,
    confirmationStatus: "none" as const,
    disclosureStatus: "none" as const,
    ...(parameters.invalidIncomingReason
      ? { invalidIncomingReason: parameters.invalidIncomingReason }
      : {}),
  };
  const existingPayment = existing?.invoicePayment;
  parameters.dispatch(
    addTransaction(
      existingPayment
        ? { ...recorded, invoicePayment: existingPayment }
        : recorded,
    ),
  );
  if (existingPayment) {
    return true;
  }
  const lookup = await resolveIncomingInvoicePayment({
    commitmentHex: decrypted.commitmentHex,
    noteUserData: decrypted.noteUserData,
    publicKey: parameters.publicKey,
    privateAddress: parameters.privateAddress,
  });
  if (lookup.kind === "retry") {
    return false;
  }
  if (lookup.kind === "links") {
    parameters.dispatch(
      addTransaction({ ...recorded, invoicePayment: lookup.links }),
    );
  }
  return true;
}

async function markDeliverySeen(parameters: {
  assetId: string;
  tagB64: string;
  deliveryId: number;
  dispatch: AppDispatch;
  markDeliveryProcessed?: (deliveryId: number) => Promise<void>;
}): Promise<void> {
  parameters.dispatch(
    addSeenTag({ assetId: parameters.assetId, tagBase64: parameters.tagB64 }),
  );
  await markDeliveryProcessedInSdk(
    parameters.deliveryId,
    parameters.markDeliveryProcessed,
  );
}

async function decryptNewDeliveries(parameters: {
  rows: IncomingDeliveryRow[];
  seenTags: string[];
  recipientScalarHex: string;
  decryptDeliveryRow: (
    row: IncomingDeliveryRow,
    recipientScalarHex: string,
  ) => Promise<DecryptedDeliveryCoin | undefined>;
}) {
  const deliveries: {
    row: IncomingDeliveryRow;
    tagB64: string;
    decrypted: DecryptedDeliveryCoin;
  }[] = [];
  for (const row of parameters.rows) {
    const tagB64 = row.tag_base64.trim();
    if (parameters.seenTags.includes(tagB64)) {
      continue;
    }
    const decrypted = await parameters.decryptDeliveryRow(
      row,
      parameters.recipientScalarHex,
    );
    if (decrypted) {
      deliveries.push({ row, tagB64, decrypted });
    }
  }
  return deliveries;
}

export async function processIncomingDeliveryRows(parameters: {
  rows: IncomingDeliveryRow[];
  seenTags: string[];
  coinItems: Parameters<typeof findCoinItemByLedgerReference>[0];
  recipientScalarHex: string;
  privateAddress: string;
  assetId: string;
  poolContract: string;
  publicKey: string;
  localTransactionIds: string[];
  localTransactions?: readonly LocalTransaction[];
  dispatch: AppDispatch;
  decryptDeliveryRow: (
    row: IncomingDeliveryRow,
    recipientScalarHex: string,
  ) => Promise<DecryptedDeliveryCoin | undefined>;
  assessIncomingNote?: AssessIncomingDeliveryPort;
  readOwnTransaction?: ReadOwnTransactionPort;
  markDeliveryProcessed?: (deliveryId: number) => Promise<void>;
  persistSpendableCoinToSdk?: (
    coin: CoinWithMetadata,
    publicKey: string,
  ) => Promise<void>;
}): Promise<void> {
  const assess = parameters.assessIncomingNote ?? tryAssessWithPrivacyClient;
  const persistSpendableCoinToSdk =
    parameters.persistSpendableCoinToSdk ?? defaultPersistSpendableCoinToSdk;

  const readOwnTransaction =
    parameters.readOwnTransaction ?? readOwnTransactionWithPrivacyClient;
  const deliveries = await decryptNewDeliveries(parameters);
  const ownNotes = [
    ...parameters.coinItems,
    ...deliveries.map((delivery) => delivery.decrypted),
  ];
  const processedCommitments = new Set<string>();

  for (const { row, tagB64, decrypted } of deliveries) {
    if (
      processedCommitments.has(decrypted.commitmentHex) ||
      findCoinItemByLedgerReference(
        parameters.coinItems,
        decrypted.commitmentHex,
      ) !== undefined ||
      findCoinItemByLedgerReference(
        parameters.coinItems,
        decrypted.coin.commitment,
      ) !== undefined
    ) {
      const recordedId = resolveIncomingTransferId(decrypted.txId, row.id);
      const existing = parameters.localTransactions?.find(
        (transaction) => transaction.id === recordedId,
      );
      let settled = true;
      if (existing && !existing.invoicePayment) {
        settled = await recordIncomingTransferTransaction({
          decrypted,
          row,
          assetId: parameters.assetId,
          localTransactionIds: parameters.localTransactionIds,
          localTransactions: parameters.localTransactions,
          publicKey: parameters.publicKey,
          privateAddress: parameters.privateAddress,
          dispatch: parameters.dispatch,
          status: "completed",
        });
      }
      if (settled) {
        await markDeliverySeen({
          assetId: parameters.assetId,
          tagB64,
          deliveryId: row.id,
          dispatch: parameters.dispatch,
          markDeliveryProcessed: parameters.markDeliveryProcessed,
        });
      }
      continue;
    }

    const assessment = await assess({
      note: noteFieldsFromCoin(decrypted.coin),
      commitmentHex: decrypted.commitmentHex,
      privKeyScalarHex: parameters.recipientScalarHex,
      walletPublicKey: parameters.publicKey,
      poolContractId: parameters.poolContract,
    });

    if (assessment.kind === "pending") {
      await recordIncomingTransferTransaction({
        decrypted,
        row,
        assetId: parameters.assetId,
        localTransactionIds: parameters.localTransactionIds,
        localTransactions: parameters.localTransactions,
        publicKey: parameters.publicKey,
        privateAddress: parameters.privateAddress,
        dispatch: parameters.dispatch,
        status: "pending",
      });
      continue;
    }

    processedCommitments.add(decrypted.commitmentHex);
    if (
      assessment.kind === "dead" &&
      assessment.reason === "commitment_mismatch"
    ) {
      await persistDeadOnArrivalCoin(decrypted, assessment.reason, {
        privateAddress: parameters.privateAddress,
        assetId: parameters.assetId,
        poolContract: parameters.poolContract,
        dispatch: parameters.dispatch,
      });
      const settled = await recordIncomingTransferTransaction({
        decrypted,
        row,
        assetId: parameters.assetId,
        localTransactionIds: parameters.localTransactionIds,
        localTransactions: parameters.localTransactions,
        publicKey: parameters.publicKey,
        privateAddress: parameters.privateAddress,
        dispatch: parameters.dispatch,
        status: "failed",
        invalidIncomingReason: assessment.reason,
      });
      if (settled) {
        await markDeliverySeen({
          assetId: parameters.assetId,
          tagB64,
          deliveryId: row.id,
          dispatch: parameters.dispatch,
          markDeliveryProcessed: parameters.markDeliveryProcessed,
        });
      }
      continue;
    }

    const isOwnLocalTransaction = isSelfInitiatedIncoming({
      txId: decrypted.txId,
      localTransactionIds: parameters.localTransactionIds,
      existingType: parameters.localTransactions?.find(
        (transaction) => transaction.id === decrypted.txId,
      )?.type,
    });
    const origin = isOwnLocalTransaction
      ? {}
      : await resolveDeliveryOrigin({
          txId: decrypted.txId,
          notes: ownNotes,
          poolContract: parameters.poolContract,
          publicKey: parameters.publicKey,
          recipientScalarHex: parameters.recipientScalarHex,
          readOwnTransaction,
        });
    await persistReceivedCoin(decrypted, {
      isSpent: assessment.kind === "dead",
      privateAddress: parameters.privateAddress,
      assetId: parameters.assetId,
      poolContract: parameters.poolContract,
      publicKey: parameters.publicKey,
      dispatch: parameters.dispatch,
      persistSpendableCoinToSdk,
    });
    const settled = await recordIncomingTransferTransaction({
      decrypted,
      row,
      assetId: parameters.assetId,
      localTransactionIds: parameters.localTransactionIds,
      localTransactions: parameters.localTransactions,
      publicKey: parameters.publicKey,
      privateAddress: parameters.privateAddress,
      dispatch: parameters.dispatch,
      status: "completed",
      origin,
    });
    if (settled) {
      await markDeliverySeen({
        assetId: parameters.assetId,
        tagB64,
        deliveryId: row.id,
        dispatch: parameters.dispatch,
        markDeliveryProcessed: parameters.markDeliveryProcessed,
      });
    }
  }
}
