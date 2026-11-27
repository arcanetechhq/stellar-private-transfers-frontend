import {
  readInterestDeposit,
  runExitClick,
  settleTransaction,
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
import { depositCreditedPayout } from "./exit-pool-deposit";
import {
  relayPorts,
  rowDisplay,
  type ExitContext,
  type OpenedInterestDeposit,
} from "./exit-context";
import { readInterestDepositRelayClock } from "./interest-deposit-relay";
import { marketIdBytes } from "./spend-scalar-for-xccy";
import { displayFromBaseUnits } from "./token-base-units";

const SIGNATURE_LEDGER_WINDOW = 100_000;

export async function runExitXccyInterestDeposit(input: {
  dispatch: AppDispatch;
  walletPublicKey: string;
  spendScalarHex: string;
  privateAddress: string;
  decimals: number;
  deposit: SavedInterestDeposit;
}): Promise<void> {
  if (input.walletPublicKey.trim().length === 0) {
    throw new Error("Connect a wallet before exiting.");
  }
  const context: ExitContext = {
    ...input,
    marketId: input.deposit.marketId ?? input.deposit.blendPool,
  };
  await runExitClick({
    read: () => readExitRecord(context),
    ledgerTime: BigInt(Math.floor(Date.now() / 1000)),
    settle: (chainIndexes) => settleOne(context, chainIndexes),
    deposit: (chainIndexes, amount) =>
      depositOne({ context, chainIndexes, amount }),
  });
}

async function readExitRecord(context: ExitContext): Promise<ExitRecord[]> {
  const opened = await readOpened(context);
  return [
    {
      chainIndex: context.deposit.chainIndex,
      exitTime: BigInt(opened.exitTime),
      ...(opened.creditedPayout === undefined
        ? {}
        : { creditedPayout: BigInt(opened.creditedPayout) }),
    },
  ];
}

async function settleOne(
  context: ExitContext,
  chainIndexes: readonly number[],
): Promise<void> {
  requireOneRecord(context, chainIndexes);
  const submitted = await submitSettlement(context);
  const opened = await readOpened(context);
  rememberExit({ context, opened, settleTx: submitted });
  if (opened.amount === "0") {
    return;
  }
  if (!opened.creditedPayout || BigInt(opened.creditedPayout) <= 0n) {
    throw new Error("Settlement did not credit the payout.");
  }
}

async function depositOne(input: {
  context: ExitContext;
  chainIndexes: readonly number[];
  amount: bigint;
}): Promise<void> {
  requireOneRecord(input.context, input.chainIndexes);
  const txId = await depositCreditedPayout({
    context: input.context,
    amount: input.amount,
  });
  const opened = await readOpened(input.context);
  rememberExit({
    context: input.context,
    opened,
    ...(opened.amount === "0"
      ? { depositTx: txId, recipient: input.context.privateAddress.trim() }
      : {}),
  });
  if (opened.amount !== "0") {
    throw new Error("The private-pool deposit did not close the Interest Deposit.");
  }
}

async function submitSettlement(context: ExitContext): Promise<string> {
  const network = getDefaultStellarNetworkConfig();
  const clock = await readInterestDepositRelayClock(network.sorobanRpcUrl);
  const settled = await settleTransaction({
    spendScalar: hexBytes(context.spendScalarHex),
    marketId: marketIdBytes(context.marketId),
    tokenContractId: contractBytes(context.deposit.reserve),
    chainIndex: context.deposit.chainIndex,
    adapterContractId: xccyAdapterContractId(),
    relayAccount: xccyRelayAccount(),
    networkPassphrase: network.networkPassphrase,
    sourceSequence: clock.sourceSequence,
    signatureExpirationLedger: clock.ledger + SIGNATURE_LEDGER_WINDOW,
  });
  const submitted = await routeSignedEnvelope({
    ports: relayPorts(context),
    walletPublicKey: context.walletPublicKey,
    envelope: settled.envelope,
    poolContractId: getRequiredPrivacyPoolContractId(),
    display: rowDisplay(context, "withdraw"),
  });
  return submitted.txId;
}

function readOpened(context: ExitContext): Promise<OpenedInterestDeposit> {
  const network = getDefaultStellarNetworkConfig();
  return readInterestDeposit({
    sorobanRpcUrl: network.sorobanRpcUrl,
    networkPassphrase: network.networkPassphrase,
    sourceAccount: xccyRelayAccount(),
    adapterContractId: xccyAdapterContractId(),
    position: context.deposit.account,
    marketId: marketIdBytes(context.marketId),
  });
}

function rememberExit(input: {
  context: ExitContext;
  opened: OpenedInterestDeposit;
  settleTx?: string;
  depositTx?: string;
  recipient?: string;
}): void {
  const display = displayFromBaseUnits({
    baseUnits: BigInt(input.opened.amount),
    decimals: input.context.decimals,
  });
  input.context.dispatch(
    addInterestDeposit({
      assetId: input.context.deposit.assetId,
      chainIndex: input.context.deposit.chainIndex,
      account: input.context.deposit.account,
      blendPool: input.context.deposit.blendPool,
      reserve: input.context.deposit.reserve,
      underlying: Number(display),
      protocolId: "xccy",
      marketId: input.context.marketId,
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

function requireOneRecord(context: ExitContext, chainIndexes: readonly number[]): void {
  const chainIndex = chainIndexes[0];
  if (chainIndexes.length !== 1 || chainIndex !== context.deposit.chainIndex) {
    throw new Error("The exit is for one Interest Deposit.");
  }
}
