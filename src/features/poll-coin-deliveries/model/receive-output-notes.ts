import { createPrivateDataProvider } from "@arcanetech/privacy-sdk-data-layer";
import type { AppDispatch } from "@/store";
import { replaceTransactionId } from "@/entities/transaction";
import type { CoinData, CoinWithMetadata } from "@/entities/coin";
import { decryptStellarOutputNote } from "@/shared/lib/private-data/decrypt-output-note";
import {
  STELLAR_OUTPUT_NOTE_DATA_TYPE,
  stellarOutputNoteRecordSchema,
  type StellarOutputNoteRecord,
} from "@/shared/lib/private-data/stellar-private-data";
import { stroopsToDisplayAmount } from "@/shared/lib/stellar/stroops";
import {
  processIncomingDeliveryRows,
  type AssessIncomingDeliveryPort,
  type LocalTransaction,
} from "./process-incoming-delivery-rows.js";
import type { ReadOwnTransactionPort } from "./resolve-delivery-origin.js";

type DecryptedOutputNote = {
  value: string;
  assetHi: string;
  assetLo: string;
  nullifier: string;
  secret: string;
  applicationId: string;
  commitmentHex: string;
};

export type DecryptOutputNote = (input: {
  recipientScalarHex: string;
  encryptedData: string;
  ephemeralX: string;
  ephemeralY: string;
}) => Promise<DecryptedOutputNote>;

type OutputNoteRow = {
  id: number;
  tag_base64: string;
  created_at: string;
  record: StellarOutputNoteRecord;
};

function repairIncomingTransactionIds(
  records: readonly StellarOutputNoteRecord[],
  dispatch: AppDispatch,
): void {
  for (const record of records) {
    const txId = record.txId?.trim();
    const commitmentHex = deliveredCommitmentHex(record);
    if (!txId || !commitmentHex) {
      continue;
    }
    dispatch(
      replaceTransactionId({
        from: `output-note-${commitmentHex.slice(0, COMMITMENT_TAG_LENGTH)}`,
        to: txId,
      }),
    );
  }
}

function deliveredCommitmentHex(record: StellarOutputNoteRecord): string | undefined {
  const commitment = record.commitment?.trim().toLowerCase();
  return commitment || undefined;
}

const COMMITMENT_TAG_LENGTH = 12;

function createOutputNoteProvider(origin: string) {
  return createPrivateDataProvider({
    origin,
    dataType: STELLAR_OUTPUT_NOTE_DATA_TYPE,
    recordSchema: stellarOutputNoteRecordSchema,
  });
}

function commitmentDecimalFromHex(commitmentHex: string): string {
  const hex = commitmentHex.trim().replace(/^0x/iu, "");
  return BigInt(`0x${hex}`).toString();
}

function coinFromNote(note: DecryptedOutputNote): CoinData {
  return {
    value: note.value,
    nullifier: note.nullifier,
    secret: note.secret,
    commitment: commitmentDecimalFromHex(note.commitmentHex),
    asset_hi: note.assetHi,
    asset_lo: note.assetLo,
    application_id: note.applicationId,
  };
}

async function decryptRow(input: {
  row: OutputNoteRow;
  recipientScalarHex: string;
  decryptNote: DecryptOutputNote;
}) {
  try {
    const note = await input.decryptNote({
      recipientScalarHex: input.recipientScalarHex,
      encryptedData: input.row.record.encryptedData,
      ephemeralX: input.row.record.ephemeralX,
      ephemeralY: input.row.record.ephemeralY,
    });
    const commitmentHex =
      deliveredCommitmentHex(input.row.record) ??
      note.commitmentHex.trim().toLowerCase();
    return {
      commitmentHex,
      coin: coinFromNote({ ...note, commitmentHex }),
      amountDisplay: stroopsToDisplayAmount(BigInt(note.value)),
      txId:
        input.row.record.txId?.trim() ||
        `output-note-${commitmentHex.slice(0, COMMITMENT_TAG_LENGTH)}`,
    };
  } catch {
    return;
  }
}

export async function receiveOutputNotes(input: {
  origin: string;
  privateAddress: string;
  lookupAsset: string;
  recipientScalarHex: string;
  assetId: string;
  poolContract: string;
  publicKey: string;
  seenTags: string[];
  coinItems: Parameters<typeof processIncomingDeliveryRows>[0]["coinItems"];
  localTransactionIds: string[];
  localTransactions?: readonly LocalTransaction[];
  dispatch: AppDispatch;
  loadRecords?: () => Promise<readonly StellarOutputNoteRecord[]>;
  decryptNote?: DecryptOutputNote;
  assessIncomingNote?: AssessIncomingDeliveryPort;
  readOwnTransaction?: ReadOwnTransactionPort;
  persistSpendableCoinToSdk?: (
    coin: CoinWithMetadata,
    publicKey: string,
  ) => Promise<void>;
}): Promise<void> {
  const loadRecords =
    input.loadRecords ??
    (async () => {
      const provider = createOutputNoteProvider(input.origin);
      return provider.find({
        privateAddress: input.privateAddress,
        asset: input.lookupAsset,
      });
    });
  const records = await loadRecords();
  const createdAt = new Date().toISOString();
  const rows: OutputNoteRow[] = records.map((record, index) => ({
    id: index,
    tag_base64: record.encryptedData,
    created_at: createdAt,
    record,
  }));
  repairIncomingTransactionIds(records, input.dispatch);
  const decryptNote = input.decryptNote ?? decryptStellarOutputNote;
  await processIncomingDeliveryRows({
    rows,
    seenTags: input.seenTags,
    coinItems: input.coinItems,
    recipientScalarHex: input.recipientScalarHex,
    privateAddress: input.privateAddress,
    assetId: input.assetId,
    poolContract: input.poolContract,
    publicKey: input.publicKey,
    localTransactionIds: input.localTransactionIds,
    ...(input.localTransactions
      ? { localTransactions: input.localTransactions }
      : {}),
    dispatch: input.dispatch,
    decryptDeliveryRow: (row, recipientScalarHex) =>
      decryptRow({
        row: row as OutputNoteRow,
        recipientScalarHex,
        decryptNote,
      }),
    ...(input.assessIncomingNote
      ? { assessIncomingNote: input.assessIncomingNote }
      : {}),
    ...(input.readOwnTransaction
      ? { readOwnTransaction: input.readOwnTransaction }
      : {}),
    markDeliveryProcessed: async () => {
      return;
    },
    ...(input.persistSpendableCoinToSdk
      ? { persistSpendableCoinToSdk: input.persistSpendableCoinToSdk }
      : {}),
  });
}
