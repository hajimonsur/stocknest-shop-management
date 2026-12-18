const DB_NAME = "stocknest-local-drafts";
const DB_VERSION = 1;
const STORE_NAME = "drafts";

let databasePromise;

// Open or create the IndexedDB database.
function openDraftDatabase() {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(
      new Error("This browser does not support local draft storage."),
    );
  }

  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const database = request.result;

        if (!database.objectStoreNames.contains(STORE_NAME)) {
          const store = database.createObjectStore(STORE_NAME, {
            keyPath: "id",
          });

          store.createIndex("ownerId", "ownerId", {
            unique: false,
          });

          store.createIndex("businessId", "businessId", {
            unique: false,
          });

          store.createIndex("updatedAt", "updatedAt", {
            unique: false,
          });

          store.createIndex("ownerBusiness", ["ownerId", "businessId"], {
            unique: false,
          });
        }
      };

      request.onsuccess = () => {
        const database = request.result;

        database.onversionchange = () => {
          database.close();
          databasePromise = null;
        };

        resolve(database);
      };

      request.onerror = () => {
        databasePromise = null;
        reject(
          request.error || new Error("Unable to open StockNest draft storage."),
        );
      };

      request.onblocked = () => {
        reject(
          new Error(
            "Draft storage is busy in another tab. Close other StockNest tabs and try again.",
          ),
        );
      };
    });
  }

  return databasePromise;
}

// Generate a unique draft ID for each user, business and form.
function makeDraftId({
  ownerId,
  businessId = "platform",
  scope,
  recordId = "new",
}) {
  if (!ownerId || !scope) {
    throw new Error("A user ID and draft scope are required.");
  }

  return [ownerId, businessId || "platform", scope, recordId]
    .map((part) => encodeURIComponent(String(part)))
    .join("::");
}

// Execute an IndexedDB transaction.
function runTransaction(mode, operation) {
  return openDraftDatabase().then(
    (database) =>
      new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, mode);

        const store = transaction.objectStore(STORE_NAME);
        let result;

        try {
          result = operation(store, transaction);
        } catch (error) {
          reject(error);
          return;
        }

        transaction.oncomplete = () => {
          resolve(result?.result);
        };

        transaction.onerror = () => {
          reject(
            transaction.error || new Error("Unable to save the local draft."),
          );
        };

        transaction.onabort = () => {
          reject(
            transaction.error ||
              new Error("The draft operation was cancelled."),
          );
        };
      }),
  );
}

// Save or update an unfinished form.
export async function saveDraft({
  ownerId,
  businessId = "platform",
  scope,
  recordId = "new",
  data,
  metadata = {},
}) {
  if (data === undefined) {
    throw new Error("Draft data is required.");
  }

  const id = makeDraftId({
    ownerId,
    businessId,
    scope,
    recordId,
  });

  const now = new Date().toISOString();

  const existing = await getDraft({
    ownerId,
    businessId,
    scope,
    recordId,
  });

  const draft = {
    id,
    ownerId,
    businessId: businessId || "platform",
    scope,
    recordId,
    data,
    metadata,
    status: "draft",
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };

  await runTransaction("readwrite", (store) => store.put(draft));

  return draft;
}

// Retrieve one unfinished form.
export async function getDraft({
  ownerId,
  businessId = "platform",
  scope,
  recordId = "new",
}) {
  const id = makeDraftId({
    ownerId,
    businessId,
    scope,
    recordId,
  });

  const database = await openDraftDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");

    const request = transaction.objectStore(STORE_NAME).get(id);

    request.onsuccess = () => {
      resolve(request.result || null);
    };

    request.onerror = () => {
      reject(request.error || new Error("Unable to retrieve the saved draft."));
    };
  });
}

// Retrieve all drafts belonging to one user and business.
export async function listDrafts({ ownerId, businessId = "platform", scope }) {
  if (!ownerId) {
    throw new Error("A user ID is required.");
  }

  const database = await openDraftDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");

    const store = transaction.objectStore(STORE_NAME);
    const index = store.index("ownerBusiness");

    const request = index.getAll([ownerId, businessId || "platform"]);

    request.onsuccess = () => {
      let drafts = request.result || [];

      if (scope) {
        drafts = drafts.filter((draft) => draft.scope === scope);
      }

      drafts.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

      resolve(drafts);
    };

    request.onerror = () => {
      reject(request.error || new Error("Unable to retrieve saved drafts."));
    };
  });
}

// Delete a draft after successful submission or explicit discard.
export async function deleteDraft({
  ownerId,
  businessId = "platform",
  scope,
  recordId = "new",
}) {
  const id = makeDraftId({
    ownerId,
    businessId,
    scope,
    recordId,
  });

  await runTransaction("readwrite", (store) => store.delete(id));
}

// Delete all drafts for one business and user.
export async function deleteBusinessDrafts({
  ownerId,
  businessId = "platform",
}) {
  if (!ownerId) {
    throw new Error("A user ID is required.");
  }

  const drafts = await listDrafts({
    ownerId,
    businessId,
  });

  await runTransaction("readwrite", (store) => {
    drafts.forEach((draft) => {
      store.delete(draft.id);
    });
  });

  return drafts.length;
}

// Check whether local draft storage is available.
export async function checkDraftStorage() {
  try {
    await openDraftDatabase();

    return {
      available: true,
      error: null,
    };
  } catch (error) {
    return {
      available: false,
      error: error?.message || "Local draft storage is unavailable.",
    };
  }
}
