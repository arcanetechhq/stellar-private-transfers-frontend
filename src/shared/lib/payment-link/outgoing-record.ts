export type OutgoingRecord = {
  linkId: string;
  accountAddress: string;
  amount: string;
  asset: string;
  noteKind: string;
  nullifier: string;
  commitment?: string;
};

export type OutgoingRecordStore = {
  remember: (record: OutgoingRecord) => void;
  read: (linkId: string) => OutgoingRecord | undefined;
};

export type OutgoingRecordStorage = {
  getItem: (key: string) => string | undefined;
  setItem: (key: string, value: string) => void;
};

const OUTGOING_RECORD_STORAGE_KEY = "stellar-payment-outgoing-records-v1";

export function createMemoryOutgoingRecordStore(): OutgoingRecordStore {
  const records = new Map<string, OutgoingRecord>();
  return {
    remember(record) {
      records.set(record.linkId, { ...record });
    },
    read(linkId) {
      const found = records.get(linkId);
      return found ? { ...found } : undefined;
    },
  };
}

export function createMemoryOutgoingStorage(): OutgoingRecordStorage {
  const items = new Map<string, string>();
  return {
    getItem(key) {
      return items.get(key);
    },
    setItem(key, value) {
      items.set(key, value);
    },
  };
}

function isOutgoingRecord(value: unknown): value is OutgoingRecord {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.linkId === "string" &&
    record.linkId.length > 0 &&
    typeof record.accountAddress === "string" &&
    typeof record.amount === "string" &&
    typeof record.asset === "string" &&
    typeof record.noteKind === "string" &&
    typeof record.nullifier === "string"
  );
}

function readOutgoingRecords(
  storage: OutgoingRecordStorage,
): Record<string, OutgoingRecord> {
  const raw = storage.getItem(OUTGOING_RECORD_STORAGE_KEY);
  if (!raw) {
    return {};
  }
  try {
    return parseOutgoingRecords(JSON.parse(raw) as unknown);
  } catch {
    return {};
  }
}

function parseOutgoingRecords(parsed: unknown): Record<string, OutgoingRecord> {
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return {};
  }
  const records: Record<string, OutgoingRecord> = {};
  for (const [linkId, value] of Object.entries(parsed)) {
    if (isOutgoingRecord(value) && value.linkId === linkId) {
      records[linkId] = value;
    }
  }
  return records;
}

export function outgoingRecords(
  storage: OutgoingRecordStorage,
): OutgoingRecordStore {
  return {
    remember(record) {
      const records = readOutgoingRecords(storage);
      records[record.linkId] = { ...record };
      storage.setItem(OUTGOING_RECORD_STORAGE_KEY, JSON.stringify(records));
    },
    read(linkId) {
      return readOutgoingRecords(storage)[linkId];
    },
  };
}

const sessionOutgoingRecords = createMemoryOutgoingRecordStore();

function browserOutgoingStorage(): OutgoingRecordStorage | undefined {
  try {
    const storage = globalThis.localStorage;
    if (!storage) {
      return undefined;
    }
    return {
      getItem(key) {
        return storage.getItem(key) ?? undefined;
      },
      setItem(key, value) {
        storage.setItem(key, value);
      },
    };
  } catch {
    return undefined;
  }
}

export function thisClientOutgoingRecords(): OutgoingRecordStore {
  const storage = browserOutgoingStorage();
  return storage ? outgoingRecords(storage) : sessionOutgoingRecords;
}
