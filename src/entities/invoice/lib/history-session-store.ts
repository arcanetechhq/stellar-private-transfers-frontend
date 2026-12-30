import type { HistoryProof } from "./history-access";

const SLOT = "arcane-invoice-history-session";
const DATABASE = "arcane-invoice-history";
const STORE = "sessions";

export type HistorySession = {
  proof: HistoryProof;
  historyKey: CryptoKey;
  expires: number;
};

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(request.error);
    };
  });
}

async function run<Result>(
  action: (store: IDBObjectStore) => IDBRequest<Result>,
): Promise<Result> {
  const database = await open();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE, "readwrite");
      const request = action(transaction.objectStore(STORE));
      transaction.oncomplete = () => {
        resolve(request.result);
      };
      transaction.onerror = () => {
        reject(transaction.error);
      };
    });
  } finally {
    database.close();
  }
}

async function dropExpired(): Promise<void> {
  const ids = await run((store) => store.getAllKeys());
  for (const id of ids) {
    const saved = await run<HistorySession | undefined>((store) =>
      store.get(id),
    );
    if (!saved || saved.expires <= Date.now()) {
      await run((store) => store.delete(id));
    }
  }
}

// NOTE: Only this tab knows the id of the record, and the key in it cannot be exported. A reload keeps the session, another tab does not.
export async function saveStoredSession(
  session: HistorySession,
): Promise<void> {
  try {
    const id = crypto.randomUUID();
    await run((store) => store.put(session, id));
    sessionStorage.setItem(SLOT, id);
    await dropExpired();
  } catch {
    return;
  }
}

export async function readStoredSession(): Promise<HistorySession | undefined> {
  try {
    const id = sessionStorage.getItem(SLOT);
    return id
      ? await run<HistorySession | undefined>((store) => store.get(id))
      : undefined;
  } catch {
    return undefined;
  }
}

export async function clearStoredSession(): Promise<void> {
  try {
    const id = sessionStorage.getItem(SLOT);
    sessionStorage.removeItem(SLOT);
    if (id) {
      await run((store) => store.delete(id));
    }
  } catch {
    return;
  }
}
