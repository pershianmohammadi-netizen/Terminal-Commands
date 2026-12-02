/* =====================================================
   TERMINAL COMMANDS V5
   INDEXEDDB DATABASE ENGINE
   File: assets/js/database/db.js
   Version: 5.0.0
===================================================== */


/* =====================================================
   1. DATABASE CONFIGURATION
===================================================== */

const DB_CONFIG = {

    name: "TerminalCommandsDB",

    version: 1,

    description: "Terminal Commands V5 Database",

    autoIncrement: false,

    debug: false

};


/* =====================================================
   2. DATABASE STATE
===================================================== */

const DatabaseState = {

    db: null,

    initialized: false,

    connecting: false,

    connectionPromise: null,

    error: null

};


/* =====================================================
   3. OBJECT STORES
===================================================== */

const STORE_NAMES = [

    "commands",

    "environments",

    "categories",

    "tags",

    "lists",

    "projects",

    "projectSteps",

    "media",

    "settings",

    "metadata"

];


/* =====================================================
   4. LOGGER
===================================================== */

const DBLogger = {

    log(...args) {

        if (DB_CONFIG.debug) {

            console.log("[TCV5 DB]", ...args);

        }

    },

    warn(...args) {

        console.warn("[TCV5 DB WARNING]", ...args);

    },

    error(...args) {

        console.error("[TCV5 DB ERROR]", ...args);

    }

};


/* =====================================================
   5. ERROR HANDLER
===================================================== */

class DatabaseError extends Error {

    constructor(message, code = "DATABASE_ERROR", originalError = null) {

        super(message);

        this.name = "DatabaseError";

        this.code = code;

        this.originalError = originalError;

    }

}


/* =====================================================
   6. INDEX DEFINITIONS
===================================================== */

const STORE_INDEXES = {

    commands: [

        {
            name: "title",
            keyPath: "title",
            options: { unique: false }
        },

        {
            name: "environmentId",
            keyPath: "environmentId",
            options: { unique: false }
        },

        {
            name: "categoryId",
            keyPath: "categoryId",
            options: { unique: false }
        },

        {
            name: "createdAt",
            keyPath: "createdAt",
            options: { unique: false }
        },

        {
            name: "updatedAt",
            keyPath: "updatedAt",
            options: { unique: false }
        }

    ],

    projects: [

        {
            name: "title",
            keyPath: "title",
            options: { unique: false }
        },

        {
            name: "categoryId",
            keyPath: "categoryId",
            options: { unique: false }
        },

        {
            name: "status",
            keyPath: "status",
            options: { unique: false }
        },

        {
            name: "createdAt",
            keyPath: "createdAt",
            options: { unique: false }
        }

    ],

    projectSteps: [

        {
            name: "projectId",
            keyPath: "projectId",
            options: { unique: false }
        },

        {
            name: "order",
            keyPath: ["projectId", "order"],
            options: { unique: false }
        }

    ],

    media: [

        {
            name: "projectId",
            keyPath: "projectId",
            options: { unique: false }
        },

        {
            name: "type",
            keyPath: "type",
            options: { unique: false }
        }

    ],

    categories: [

        {
            name: "type",
            keyPath: "type",
            options: { unique: false }
        }

    ],

    tags: [

        {
            name: "name",
            keyPath: "name",
            options: { unique: true }
        }

    ],

    lists: [

        {
            name: "name",
            keyPath: "name",
            options: { unique: false }
        }

    ],

    environments: [

        {
            name: "name",
            keyPath: "name",
            options: { unique: true }
        }

    ],

    settings: [],

    metadata: []

};


/* =====================================================
   7. DATABASE SUPPORT CHECK
===================================================== */

function isSupported() {

    return typeof indexedDB !== "undefined";

}


/* =====================================================
   8. CREATE OBJECT STORES
===================================================== */

function createObjectStores(db, transaction) {

    STORE_NAMES.forEach(storeName => {

        let store;

        if (!db.objectStoreNames.contains(storeName)) {

            store = db.createObjectStore(storeName, {

                keyPath: "id",

                autoIncrement: DB_CONFIG.autoIncrement

            });

        } else {

            store = transaction.objectStore(storeName);

        }

        const indexes = STORE_INDEXES[storeName] || [];

        indexes.forEach(index => {

            if (!store.indexNames.contains(index.name)) {

                store.createIndex(

                    index.name,

                    index.keyPath,

                    index.options

                );

            }

        });

    });

}


/* =====================================================
   9. OPEN DATABASE
===================================================== */

function openDatabase() {

    return new Promise((resolve, reject) => {

        if (!isSupported()) {

            reject(

                new DatabaseError(

                    "IndexedDB is not supported.",

                    "UNSUPPORTED"

                )

            );

            return;

        }

        const request = indexedDB.open(

            DB_CONFIG.name,

            DB_CONFIG.version

        );

        request.onupgradeneeded = event => {

            const db = event.target.result;

            const transaction = event.target.transaction;

            try {

                createObjectStores(db, transaction);

                DBLogger.log("Database structure created.");

            } catch (error) {

                transaction.abort();

                reject(

                    new DatabaseError(

                        "Database schema creation failed.",

                        "SCHEMA_ERROR",

                        error

                    )

                );

            }

        };

        request.onsuccess = event => {

            const db = event.target.result;

            db.onversionchange = () => {

                db.close();

                if (DatabaseState.db === db) {

                    DatabaseState.db = null;

                    DatabaseState.initialized = false;

                }

            };

            DatabaseState.db = db;

            DatabaseState.initialized = true;

            DatabaseState.error = null;

            DBLogger.log("Database connected.");

            resolve(db);

        };

        request.onerror = () => {

            DatabaseState.error = request.error;

            reject(

                new DatabaseError(

                    "Unable to open database.",

                    "OPEN_ERROR",

                    request.error

                )

            );

        };

        request.onblocked = () => {

            DBLogger.warn(

                "Database upgrade blocked by another connection."

            );

        };

    });

}


/* =====================================================
   10. INITIALIZE DATABASE
===================================================== */

async function initDatabase() {

    if (DatabaseState.initialized && DatabaseState.db) {

        return DatabaseState.db;

    }

    if (DatabaseState.connectionPromise) {

        return DatabaseState.connectionPromise;

    }

    if (DatabaseState.connecting) {

        return DatabaseState.connectionPromise;

    }

    DatabaseState.connecting = true;

    DatabaseState.connectionPromise = openDatabase();

    try {

        const db = await DatabaseState.connectionPromise;

        return db;

    } catch (error) {

        DatabaseState.error = error;

        throw error;

    } finally {

        DatabaseState.connecting = false;

        DatabaseState.connectionPromise = null;

    }

}


/* =====================================================
   11. GET DATABASE CONNECTION
===================================================== */

async function getDatabase() {

    if (DatabaseState.db && DatabaseState.initialized) {

        return DatabaseState.db;

    }

    return await initDatabase();

}


/* =====================================================
   12. CHECK STORE
===================================================== */

async function hasStore(storeName) {

    const db = await getDatabase();

    return db.objectStoreNames.contains(storeName);

}


/* =====================================================
   13. VALIDATE STORE NAME
===================================================== */

function validateStoreName(storeName) {

    if (!STORE_NAMES.includes(storeName)) {

        throw new DatabaseError(

            `Invalid object store: ${storeName}`,

            "INVALID_STORE"

        );

    }

}


/* =====================================================
   14. TRANSACTION MANAGER
===================================================== */

async function createTransaction(

    storeNames,

    mode = "readonly"

) {

    const db = await getDatabase();

    const names = Array.isArray(storeNames)

        ? storeNames

        : [storeNames];

    names.forEach(validateStoreName);

    return db.transaction(names, mode);

}


/* =====================================================
   15. TRANSACTION PROMISE
===================================================== */

function transactionComplete(transaction) {

    return new Promise((resolve, reject) => {

        transaction.oncomplete = () => resolve(true);

        transaction.onerror = () => {

            reject(

                new DatabaseError(

                    "Transaction failed.",

                    "TRANSACTION_ERROR",

                    transaction.error

                )

            );

        };

        transaction.onabort = () => {

            reject(

                new DatabaseError(

                    "Transaction aborted.",

                    "TRANSACTION_ABORTED",

                    transaction.error

                )

            );

        };

    });

}


/* =====================================================
   16. REQUEST PROMISE
===================================================== */

function requestPromise(request) {

    return new Promise((resolve, reject) => {

        request.onsuccess = () => {

            resolve(request.result);

        };

        request.onerror = () => {

            reject(

                new DatabaseError(

                    "Database request failed.",

                    "REQUEST_ERROR",

                    request.error

                )

            );

        };

    });

}


/* =====================================================
   17. ADD RECORD
===================================================== */

async function add(storeName, data) {

    validateStoreName(storeName);

    if (!data || typeof data !== "object") {

        throw new DatabaseError(

            "Invalid record data.",

            "INVALID_DATA"

        );

    }

    const db = await getDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(

            [storeName],

            "readwrite"

        );

        const store = transaction.objectStore(storeName);

        const request = store.add(data);

        let result;

        request.onsuccess = () => {

            result = request.result;

        };

        transaction.oncomplete = () => {

            DBLogger.log("Record added:", storeName);

            resolve(result);

        };

        transaction.onerror = () => {

            reject(

                new DatabaseError(

                    "Failed to add record.",

                    "ADD_ERROR",

                    transaction.error

                )

            );

        };

        transaction.onabort = () => {

            reject(

                new DatabaseError(

                    "Add transaction aborted.",

                    "ADD_ABORTED",

                    transaction.error

                )

            );

        };

    });

}


/* =====================================================
   18. GET RECORD
===================================================== */

async function get(storeName, id) {

    validateStoreName(storeName);

    const db = await getDatabase();

    const transaction = db.transaction(

        [storeName],

        "readonly"

    );

    const store = transaction.objectStore(storeName);

    const request = store.get(id);

    return await requestPromise(request);

}


/* =====================================================
   19. GET ALL RECORDS
===================================================== */

async function getAll(storeName) {

    validateStoreName(storeName);

    const db = await getDatabase();

    const transaction = db.transaction(

        [storeName],

        "readonly"

    );

    const store = transaction.objectStore(storeName);

    const request = store.getAll();

    return await requestPromise(request);

}


/* =====================================================
   20. UPDATE RECORD
===================================================== */

async function update(storeName, data) {

    validateStoreName(storeName);

    if (!data || typeof data !== "object" || data.id == null) {

        throw new DatabaseError(

            "Record must contain an id.",

            "INVALID_UPDATE_DATA"

        );

    }

    const db = await getDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(

            [storeName],

            "readwrite"

        );

        const store = transaction.objectStore(storeName);

        const request = store.put(data);

        let result;

        request.onsuccess = () => {

            result = request.result;

        };

        transaction.oncomplete = () => {

            resolve(result);

        };

        transaction.onerror = () => {

            reject(

                new DatabaseError(

                    "Failed to update record.",

                    "UPDATE_ERROR",

                    transaction.error

                )

            );

        };

        transaction.onabort = () => {

            reject(

                new DatabaseError(

                    "Update transaction aborted.",

                    "UPDATE_ABORTED",

                    transaction.error

                )

            );

        };

    });

}


/* =====================================================
   21. DELETE RECORD
===================================================== */

async function remove(storeName, id) {

    validateStoreName(storeName);

    const db = await getDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(

            [storeName],

            "readwrite"

        );

        const store = transaction.objectStore(storeName);

        const request = store.delete(id);

        request.onsuccess = () => {

            DBLogger.log("Record deleted:", storeName);

        };

        transaction.oncomplete = () => {

            resolve(true);

        };

        transaction.onerror = () => {

            reject(

                new DatabaseError(

                    "Failed to delete record.",

                    "DELETE_ERROR",

                    transaction.error

                )

            );

        };

    });

}


/* =====================================================
   22. CLEAR OBJECT STORE
===================================================== */

async function clear(storeName) {

    validateStoreName(storeName);

    const db = await getDatabase();

    const transaction = db.transaction(

        [storeName],

        "readwrite"

    );

    const store = transaction.objectStore(storeName);

    await requestPromise(store.clear());

    await transactionComplete(transaction);

    return true;

}


/* =====================================================
   23. COUNT RECORDS
===================================================== */

async function count(storeName) {

    validateStoreName(storeName);

    const db = await getDatabase();

    const transaction = db.transaction(

        [storeName],

        "readonly"

    );

    const store = transaction.objectStore(storeName);

    return await requestPromise(store.count());

}


/* =====================================================
   24. QUERY BY INDEX
===================================================== */

async function getByIndex(

    storeName,

    indexName,

    value

) {

    validateStoreName(storeName);

    const db = await getDatabase();

    const transaction = db.transaction(

        [storeName],

        "readonly"

    );

    const store = transaction.objectStore(storeName);

    if (!store.indexNames.contains(indexName)) {

        throw new DatabaseError(

            `Index not found: ${indexName}`,

            "INDEX_NOT_FOUND"

        );

    }

    const index = store.index(indexName);

    return await requestPromise(

        index.getAll(value)

    );

}


/* =====================================================
   25. GET FIRST RECORD
===================================================== */

async function getFirst(storeName) {

    validateStoreName(storeName);

    const db = await getDatabase();

    const transaction = db.transaction(

        [storeName],

        "readonly"

    );

    const store = transaction.objectStore(storeName);

    return await requestPromise(

        store.getAll(null, 1)

    ).then(records => records[0] || null);

}


/* =====================================================
   26. BULK ADD
===================================================== */

async function bulkAdd(storeName, records) {

    validateStoreName(storeName);

    if (!Array.isArray(records)) {

        throw new DatabaseError(

            "Records must be an array.",

            "INVALID_BULK_DATA"

        );

    }

    const db = await getDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(

            [storeName],

            "readwrite"

        );

        const store = transaction.objectStore(storeName);

        const results = [];

        records.forEach(record => {

            const request = store.add(record);

            request.onsuccess = () => {

                results.push(request.result);

            };

        });

        transaction.oncomplete = () => {

            resolve(results);

        };

        transaction.onerror = () => {

            reject(

                new DatabaseError(

                    "Bulk insert failed.",

                    "BULK_ADD_ERROR",

                    transaction.error

                )

            );

        };

    });

}


/* =====================================================
   27. BULK UPDATE
===================================================== */

async function bulkUpdate(storeName, records) {

    validateStoreName(storeName);

    if (!Array.isArray(records)) {

        throw new DatabaseError(

            "Records must be an array.",

            "INVALID_BULK_DATA"

        );

    }

    const db = await getDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(

            [storeName],

            "readwrite"

        );

        const store = transaction.objectStore(storeName);

        const results = [];

        records.forEach(record => {

            const request = store.put(record);

            request.onsuccess = () => {

                results.push(request.result);

            };

        });

        transaction.oncomplete = () => {

            resolve(results);

        };

        transaction.onerror = () => {

            reject(

                new DatabaseError(

                    "Bulk update failed.",

                    "BULK_UPDATE_ERROR",

                    transaction.error

                )

            );

        };

    });

}


/* =====================================================
   28. BULK DELETE
===================================================== */

async function bulkDelete(storeName, ids) {

    validateStoreName(storeName);

    if (!Array.isArray(ids)) {

        throw new DatabaseError(

            "IDs must be an array.",

            "INVALID_BULK_DATA"

        );

    }

    const db = await getDatabase();

    const transaction = db.transaction(

        [storeName],

        "readwrite"

    );

    const store = transaction.objectStore(storeName);

    ids.forEach(id => {

        store.delete(id);

    });

    await transactionComplete(transaction);

    return true;

}


/* =====================================================
   29. MULTI-STORE TRANSACTION
===================================================== */

async function runTransaction(

    storeNames,

    callback,

    mode = "readwrite"

) {

    if (typeof callback !== "function") {

        throw new DatabaseError(

            "Transaction callback must be a function.",

            "INVALID_CALLBACK"

        );

    }

    const transaction = await createTransaction(

        storeNames,

        mode

    );

    const completion = transactionComplete(transaction);

    const stores = {};

    const names = Array.isArray(storeNames)

        ? storeNames

        : [storeNames];

    names.forEach(name => {

        stores[name] = transaction.objectStore(name);

    });

    let result;

    try {

        // Callback must schedule IndexedDB requests synchronously.

        result = callback(stores, transaction);

    } catch (error) {

        try {

            transaction.abort();

        } catch {

            // Transaction may already be inactive.

        }

        throw error;

    }

    if (result && typeof result.then === "function") {

        try {

            await result;

        } catch (error) {

            try {

                transaction.abort();

            } catch {

                // Transaction may already be inactive.

            }

            throw error;

        }

    }

    await completion;

    return result;

}


/* =====================================================
   30. DATABASE INFORMATION
===================================================== */

async function getDatabaseInfo() {

    const db = await getDatabase();

    const stores = {};

    for (const storeName of STORE_NAMES) {

        stores[storeName] = await count(storeName);

    }

    return {

        name: db.name,

        version: db.version,

        stores,

        initialized: DatabaseState.initialized

    };

}


/* =====================================================
   31. CLOSE DATABASE
===================================================== */

function closeDatabase() {

    if (DatabaseState.db) {

        DatabaseState.db.close();

        DatabaseState.db = null;

    }

    DatabaseState.initialized = false;

    DBLogger.log("Database connection closed.");

}


/* =====================================================
   32. DELETE DATABASE
===================================================== */

async function deleteDatabase() {

    closeDatabase();

    return new Promise((resolve, reject) => {

        const request = indexedDB.deleteDatabase(

            DB_CONFIG.name

        );

        request.onsuccess = () => {

            DatabaseState.initialized = false;

            resolve(true);

        };

        request.onerror = () => {

            reject(

                new DatabaseError(

                    "Database deletion failed.",

                    "DELETE_DATABASE_ERROR",

                    request.error

                )

            );

        };

        request.onblocked = () => {

            DBLogger.warn(

                "Database deletion is blocked."

            );

        };

    });

}


/* =====================================================
   33. DATABASE API
===================================================== */

const DB = {

    init: initDatabase,

    connect: getDatabase,

    add,

    get,

    getAll,

    update,

    delete: remove,

    clear,

    count,

    getByIndex,

    getFirst,

    bulkAdd,

    bulkUpdate,

    bulkDelete,

    transaction: runTransaction,

    hasStore,

    getInfo: getDatabaseInfo,

    close: closeDatabase,

    destroy: deleteDatabase,

    isSupported,

    state: DatabaseState,

    stores: STORE_NAMES

};


/* =====================================================
   34. EXPORTS
===================================================== */

export {

    DB_CONFIG,

    STORE_NAMES,

    STORE_INDEXES,

    DatabaseState,

    DatabaseError,

    initDatabase,

    getDatabase,

    add,

    get,

    getAll,

    update,

    remove,

    clear,

    count,

    getByIndex,

    getFirst,

    bulkAdd,

    bulkUpdate,

    bulkDelete,

    runTransaction,

    getDatabaseInfo,

    closeDatabase,

    deleteDatabase,

    isSupported,

    DB

};


/* =====================================================
   END OF DB.JS
===================================================== */
