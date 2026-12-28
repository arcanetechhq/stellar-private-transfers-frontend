export type NeededLink = {
  operationId: string;
  walletPublicKey: string;
  accountAddress: string;
  amount: string;
  asset: string;
  createdAt: string;
  recipientCommitment: string;
  recipientNullifier?: string;
  escrowNonce?: string;
  transactionId?: string;
  paymentLinkUrl?: string;
};

export type NeededLinks = {
  list: () => NeededLink[];
  save: (link: NeededLink) => void;
  remove: (operationId: string) => void;
};

export type NeededLinkStorage = {
  getItem: (key: string) => string | null | undefined;
  setItem: (key: string, value: string) => void;
};

const STORAGE_KEY = "stellar-payment-needed-links-v1";
const REQUIRED_FIELDS = [
  "operationId",
  "walletPublicKey",
  "accountAddress",
  "amount",
  "asset",
  "createdAt",
  "recipientCommitment",
];

const listeners = new Set<() => void>();
const memory = new Map<string, string>();
const memoryStorage: NeededLinkStorage = {
  getItem: (key) => memory.get(key),
  setItem: (key, value) => {
    memory.set(key, value);
  },
};

function isNeededLink(value: unknown): value is NeededLink {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return REQUIRED_FIELDS.every((field) => typeof record[field] === "string");
}

function readLinks(storage: NeededLinkStorage): NeededLink[] {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((item: unknown) => isNeededLink(item))
      : [];
  } catch {
    return [];
  }
}

// NOTE: A link that cannot be remembered must not stop the transfer itself.
function writeLinks(storage: NeededLinkStorage, links: NeededLink[]): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(links));
  } catch (error: unknown) {
    console.error("The needed payment link was not stored:", error);
  }
  for (const listener of listeners) {
    listener();
  }
}

export function neededLinks(storage: NeededLinkStorage): NeededLinks {
  const others = (operationId: string) =>
    readLinks(storage).filter((link) => link.operationId !== operationId);
  return {
    list: () => readLinks(storage),
    save: (link) => {
      writeLinks(storage, [...others(link.operationId), link]);
    },
    remove: (operationId) => {
      writeLinks(storage, others(operationId));
    },
  };
}

function browserStorage(): NeededLinkStorage {
  try {
    return globalThis.localStorage ?? memoryStorage;
  } catch {
    return memoryStorage;
  }
}

export function thisClientNeededLinks(): NeededLinks {
  return neededLinks(browserStorage());
}

export function neededLinksSnapshot(): string {
  try {
    return browserStorage().getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function subscribeNeededLinks(listener: () => void): () => void {
  listeners.add(listener);
  globalThis.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    globalThis.removeEventListener("storage", listener);
  };
}
