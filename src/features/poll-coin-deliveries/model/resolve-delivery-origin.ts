import type { CoinData } from "@/entities/coin";
import type { BuildUserTransactionInput } from "@/entities/transaction";
import {
  NO_STROOPS,
  stroopsToDisplayAmount,
} from "@/shared/lib/stellar/stroops";

const STELLAR_TX_ID = /^[\da-f]{64}$/iu;
const COMMITMENT_HEX_LENGTH = 64;

export type OwnNote = {
  commitmentHex: string;
  coin: Pick<CoinData, "commitment" | "value">;
};

export type OwnTransactionDetails = {
  createdAt?: string;
  commitments?: string[];
  spentCommitments: string[];
  publicWithdrawal?: { amount: string; recipient: string };
};

export type ReadOwnTransactionPort = (input: {
  txHash: string;
  poolContractId: string;
  walletPublicKey: string;
  privKeyScalarHex: string;
  commitments: string[];
}) => Promise<OwnTransactionDetails | undefined>;

export type OwnOperation = Pick<
  BuildUserTransactionInput,
  "type" | "amount" | "counterparty"
>;

export type DeliveryOrigin = {
  date?: string;
  ownOperation?: OwnOperation;
};

export const readOwnTransactionWithPrivacyClient: ReadOwnTransactionPort =
  async (input) => {
    const { tryGetPrivacySdkClient } =
      await import("@/shared/lib/privacy-sdk/transact-context.js");
    const privacyClient = tryGetPrivacySdkClient();
    if (!privacyClient || !("getOwnTransactionDetails" in privacyClient)) {
      return;
    }
    const read = privacyClient.getOwnTransactionDetails;
    if (typeof read !== "function") {
      return;
    }
    return read.call(privacyClient, input) as Promise<OwnTransactionDetails>;
  };

function commitmentKey(hex: string): string {
  return hex
    .trim()
    .toLowerCase()
    .replace(/^0x/u, "")
    .padStart(COMMITMENT_HEX_LENGTH, "0");
}

function totalValue(notes: readonly OwnNote[]): bigint {
  let total = NO_STROOPS;
  for (const note of notes) {
    total += BigInt(note.coin.value);
  }
  return total;
}

function describeOwnOperation(
  details: OwnTransactionDetails,
  notes: readonly OwnNote[],
): OwnOperation | undefined {
  const spentCommitments = new Set(details.spentCommitments);
  const spent = notes.filter((note) =>
    spentCommitments.has(note.coin.commitment),
  );
  if (spent.length === 0) {
    return;
  }
  if (details.publicWithdrawal) {
    return {
      type: "withdrawal",
      amount: stroopsToDisplayAmount(BigInt(details.publicWithdrawal.amount)),
      counterparty: details.publicWithdrawal.recipient,
    };
  }
  const outputs = new Set(
    details.commitments?.map((commitment) => commitmentKey(commitment)),
  );
  const returned = notes.filter((note) =>
    outputs.has(commitmentKey(note.commitmentHex)),
  );
  const sent = totalValue(spent) - totalValue(returned);
  return sent > NO_STROOPS
    ? { type: "sent", amount: stroopsToDisplayAmount(sent), counterparty: "" }
    : {
        type: "merge",
        amount: stroopsToDisplayAmount(totalValue(returned)),
        counterparty: "",
      };
}

export async function resolveDeliveryOrigin(input: {
  txId: string;
  notes: readonly OwnNote[];
  poolContract: string;
  publicKey: string;
  recipientScalarHex: string;
  readOwnTransaction: ReadOwnTransactionPort;
}): Promise<DeliveryOrigin> {
  if (!STELLAR_TX_ID.test(input.txId.trim())) {
    return {};
  }
  try {
    const details = await input.readOwnTransaction({
      txHash: input.txId.trim(),
      poolContractId: input.poolContract,
      walletPublicKey: input.publicKey,
      privKeyScalarHex: input.recipientScalarHex,
      commitments: input.notes.map((note) => note.coin.commitment),
    });
    if (!details) {
      return {};
    }
    const ownOperation = describeOwnOperation(details, input.notes);
    return {
      ...(details.createdAt ? { date: details.createdAt } : {}),
      ...(ownOperation ? { ownOperation } : {}),
    };
  } catch {
    return {};
  }
}
