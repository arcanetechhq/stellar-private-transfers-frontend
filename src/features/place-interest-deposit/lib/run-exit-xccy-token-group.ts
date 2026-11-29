import {
  readInterestDeposit,
  runExitClick,
  settleBatchTransaction,
  type ExitBatchLeg,
  type ExitRecord,
} from "@arcanetech/privacy-sdk-xccy";
import {
  addInterestDeposit,
  contractBytes,
  hexBytes,
  type SavedInterestDeposit,
} from "@/entities/interest-deposit";
import type { AppDispatch } from "@/store";
import { routeSignedEnvelope } from "@/shared/lib/protocol-relay";
import {
  getDefaultStellarNetworkConfig,
  getRequiredPrivacyPoolContractId,
} from "@/shared/stellar/stellar-network-environment";
import { xccyAdapterContractId, xccyRelayAccount } from "@/shared/config/xccy-placement";
import { depositCreditedBatch } from "./exit-pool-deposit";
import {
  relayPorts,
  type ExitContext,
  type OpenedInterestDeposit,
} from "./exit-context";
import { readInterestDepositRelayClock } from "./interest-deposit-relay";
import { readLedgerCloseSeconds } from "./ledger-close";
import { marketIdBytes } from "./spend-scalar-for-xccy";
import { displayFromBaseUnits } from "./token-base-units";

const SIGNATURE_LEDGER_WINDOW = 100_000;

export async function runExitXccyTokenGroup(input: {
  dispatch: AppDispatch;
  walletPublicKey: string;
  spendScalarHex: string;
  privateAddress: string;
  decimals: number;
  deposits: SavedInterestDeposit[];
}): Promise<void> {
  if (input.walletPublicKey.trim().length === 0) {
    throw new Error("Connect a wallet before exiting.");
  }
  const ledgerTime = await readLedgerCloseSeconds(
    getDefaultStellarNetworkConfig().sorobanRpcUrl,
  );
  await runExitClick({
    read: () => readGroup(input),
    ledgerTime,
    settle: (records) => settleGroup(input, records),
    deposit: (records, amount) => depositGroup({ group: input, records, amount }),
  });
}

async function readGroup(input: {
  deposits: SavedInterestDeposit[];
}): Promise<ExitRecord[]> {
  const records: ExitRecord[] = [];
  for (const deposit of input.deposits) {
    const opened = await readOpened(deposit);
    records.push({
      chainIndex: deposit.chainIndex,
      exitTime: BigInt(opened.exitTime),
      marketId: marketOf(deposit),
      ...(opened.creditedPayout === undefined
        ? {}
        : { creditedPayout: BigInt(opened.creditedPayout) }),
    });
  }
  return records;
}

async function settleGroup(
  input: GroupExit,
  records: readonly ExitRecord[],
): Promise<void> {
  const deposits = chosen(input.deposits, records);
  const settleTx = await submitSettlement(input, deposits);
  for (const deposit of deposits) {
    const opened = await readOpened(deposit);
    remember({ input, deposit, opened, settleTx });
    if (opened.amount === "0") {
      continue;
    }
    if (!opened.creditedPayout || BigInt(opened.creditedPayout) <= 0n) {
      throw new Error("Settlement did not credit the payout.");
    }
  }
}

async function depositGroup(input: {
  group: GroupExit;
  records: readonly ExitRecord[];
  amount: bigint;
}): Promise<void> {
  const deposits = chosen(input.group.deposits, input.records);
  const anchor = anchorOf(deposits);
  const txId = await depositCreditedBatch({
    context: contextFor(input.group, anchor),
    deposits,
    amount: input.amount,
  });
  for (const deposit of deposits) {
    const opened = await readOpened(deposit);
    remember({
      input: input.group,
      deposit,
      opened,
      ...(opened.amount === "0"
        ? { depositTx: txId, recipient: input.group.privateAddress.trim() }
        : {}),
    });
    if (opened.amount !== "0") {
      throw new Error("The private-pool deposit did not close the Interest Deposit.");
    }
  }
}

async function submitSettlement(
  input: GroupExit,
  deposits: SavedInterestDeposit[],
): Promise<string> {
  const anchor = anchorOf(deposits);
  const network = getDefaultStellarNetworkConfig();
  const clock = await readInterestDepositRelayClock(network.sorobanRpcUrl);
  const settled = await settleBatchTransaction({
    legs: deposits.map((deposit) => leg(input, deposit)),
    adapterContractId: xccyAdapterContractId(),
    relayAccount: xccyRelayAccount(),
    networkPassphrase: network.networkPassphrase,
    sourceSequence: clock.sourceSequence,
    signatureExpirationLedger: clock.ledger + SIGNATURE_LEDGER_WINDOW,
  });
  const submitted = await routeSignedEnvelope({
    ports: relayPorts(contextFor(input, anchor)),
    walletPublicKey: input.walletPublicKey,
    envelope: settled.envelope,
    poolContractId: getRequiredPrivacyPoolContractId(),
    display: {
      kind: "withdraw",
      assetId: anchor.assetId,
      amountDisplay: anchor.underlying,
      counterparty: anchor.account,
      senderPrivateAddress: input.privateAddress.trim(),
    },
  });
  return submitted.txId;
}

function chosen(
  deposits: SavedInterestDeposit[],
  records: readonly ExitRecord[],
): SavedInterestDeposit[] {
  return records.map((record) => {
    const found = deposits.find(
      (deposit) =>
        deposit.chainIndex === record.chainIndex && marketOf(deposit) === record.marketId,
    );
    if (!found) {
      throw new Error("The exit batch does not match the token group.");
    }
    return found;
  });
}

function leg(input: GroupExit, deposit: SavedInterestDeposit): ExitBatchLeg {
  return {
    spendScalar: hexBytes(input.spendScalarHex),
    marketId: marketIdBytes(marketOf(deposit)),
    tokenContractId: contractBytes(deposit.reserve),
    chainIndex: deposit.chainIndex,
  };
}

function contextFor(input: GroupExit, deposit: SavedInterestDeposit): ExitContext {
  return {
    dispatch: input.dispatch,
    walletPublicKey: input.walletPublicKey,
    spendScalarHex: input.spendScalarHex,
    privateAddress: input.privateAddress,
    decimals: input.decimals,
    deposit,
    marketId: marketOf(deposit),
  };
}

function remember(input: {
  input: GroupExit;
  deposit: SavedInterestDeposit;
  opened: OpenedInterestDeposit;
  settleTx?: string;
  depositTx?: string;
  recipient?: string;
}): void {
  const display = displayFromBaseUnits({
    baseUnits: BigInt(input.opened.amount),
    decimals: input.input.decimals,
  });
  input.input.dispatch(
    addInterestDeposit({
      assetId: input.deposit.assetId,
      chainIndex: input.deposit.chainIndex,
      account: input.deposit.account,
      reserve: input.deposit.reserve,
      underlying: Number(display),
      protocolId: "xccy",
      marketId: marketOf(input.deposit),
      lockedRate: input.opened.lockedRate,
      exitTime: input.opened.exitTime,
      ...(input.opened.creditedPayout === undefined
        ? {}
        : { creditedPayout: input.opened.creditedPayout }),
      ...(input.settleTx ? { settleTx: input.settleTx } : {}),
      ...(input.depositTx ? { depositTx: input.depositTx } : {}),
      ...(input.recipient ? { recipient: input.recipient } : {}),
    }),
  );
}

function readOpened(deposit: SavedInterestDeposit): Promise<OpenedInterestDeposit> {
  const network = getDefaultStellarNetworkConfig();
  return readInterestDeposit({
    sorobanRpcUrl: network.sorobanRpcUrl,
    networkPassphrase: network.networkPassphrase,
    sourceAccount: xccyRelayAccount(),
    adapterContractId: xccyAdapterContractId(),
    position: deposit.account,
    marketId: marketIdBytes(marketOf(deposit)),
  });
}

function marketOf(deposit: SavedInterestDeposit): string {
  const marketId = deposit.marketId ?? deposit.blendPool;
  if (!marketId) {
    throw new Error("Interest Deposit market is missing.");
  }
  return marketId;
}

function anchorOf(deposits: SavedInterestDeposit[]): SavedInterestDeposit {
  const anchor = deposits.at(0);
  if (!anchor) {
    throw new Error("The exit batch does not match the token group.");
  }
  return anchor;
}

type GroupExit = {
  dispatch: AppDispatch;
  walletPublicKey: string;
  spendScalarHex: string;
  privateAddress: string;
  decimals: number;
  deposits: SavedInterestDeposit[];
};
