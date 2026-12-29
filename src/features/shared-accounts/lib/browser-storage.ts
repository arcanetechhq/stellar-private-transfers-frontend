const DB_NAME = "arcane-shared-accounts-v1";
const STORE_NAME = "sealed";
const DB_VERSION = 1;

function requestToPromise<Value>(request: IDBRequest<Value>): Promise<Value> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.addEventListener("error", () => {
      reject(request.error ?? new Error("IndexedDB request failed"));
    });
  });
}

function openDatabase(): Promise<IDBDatabase> {
  const request = globalThis.indexedDB.open(DB_NAME, DB_VERSION);
  request.onupgradeneeded = () => {
    request.result.createObjectStore(STORE_NAME);
  };
  return requestToPromise(request);
}

function finished(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => {
      resolve();
    };
    transaction.addEventListener("abort", () => {
      reject(transaction.error ?? new Error("IndexedDB write was aborted"));
    });
  });
}

export const sharedAccountsStorage = {
  async read(key: string): Promise<string | undefined> {
    const database = await openDatabase();
    try {
      const store = database
        .transaction(STORE_NAME, "readonly")
        .objectStore(STORE_NAME);
      const value: unknown = await requestToPromise(store.get(key));
      return typeof value === "string" ? value : undefined;
    } finally {
      database.close();
    }
  },
  async write(key: string, value: string): Promise<void> {
    const database = await openDatabase();
    try {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      const done = finished(transaction);
      transaction.objectStore(STORE_NAME).put(value, key);
      await done;
    } finally {
      database.close();
    }
  },
};
