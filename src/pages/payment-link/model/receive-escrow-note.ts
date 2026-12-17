export async function receiveEscrowNoteIntoPrivateBalance(input: {
  nonce: string;
  transactionId: string;
  events: readonly { outputIndex: number }[];
  sweep: (note: {
    nonce: string;
    transactionId: string;
    seq: number;
  }) => Promise<void>;
}): Promise<void> {
  if (input.events.length === 0) {
    throw new Error("The escrow note was not received.");
  }
  let lastError: unknown;
  for (const event of input.events) {
    try {
      await input.sweep({
        nonce: input.nonce,
        transactionId: input.transactionId,
        seq: event.outputIndex,
      });
      return;
    } catch (error) {
      lastError = error;
    }
  }
  if (lastError instanceof Error) {
    throw lastError;
  }
  throw new Error("The escrow note was not received.");
}
