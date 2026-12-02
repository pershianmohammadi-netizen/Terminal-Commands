/* =====================================================
   TERMINAL COMMANDS V5
   DATABASE MIGRATIONS
   File: assets/js/database/migrations.js
   Version: 5.0.0
===================================================== */

import {
    DATABASE_SCHEMA,
    SCHEMA_CONFIG
} from "./schema.js";


/* =====================================================
   1. MIGRATION CONFIGURATION
===================================================== */

const MIGRATION_CONFIG = {

    databaseName: SCHEMA_CONFIG.databaseName,

    currentVersion: SCHEMA_CONFIG.databaseVersion,

    historyStore: "metadata",

    historyKey: "migration_history",

    debug: false

};


/* =====================================================
   2. MIGRATION STATE
===================================================== */

const MigrationState = {

    running: false,

    completed: false,

    currentVersion: 0,

    targetVersion: MIGRATION_CONFIG.currentVersion,

    executed: [],

    errors: []

};


/* =====================================================
   3. LOGGER
===================================================== */

const MigrationLogger = {

    log(...args) {

        if (MIGRATION_CONFIG.debug) {

            console.log("[TCV5 Migration]", ...args);

        }

    },

    warn(...args) {

        console.warn("[TCV5 Migration WARNING]", ...args);

    },

    error(...args) {

        console.error("[TCV5 Migration ERROR]", ...args);

    }

};


/* =====================================================
   4. MIGRATION ERROR
===================================================== */

class MigrationError extends Error {

    constructor(message, code = "MIGRATION_ERROR", originalError = null) {

        super(message);

        this.name = "MigrationError";

        this.code = code;

        this.originalError = originalError;

    }

}


/* =====================================================
   5. MIGRATION DEFINITIONS
===================================================== */

/*
    نکته:

    IndexedDB نسخه را به‌صورت عدد صحیح مدیریت می‌کند.

    هر تغییر ساختاری باید یک نسخه جدید داشته باشد.

    نسخه 1 ساختار اولیه پروژه است.
*/

const MIGRATIONS = [

    {
        version: 1,

        name: "initial_database",

        description: "Create initial database structure",

        up(database) {

            Object.entries(DATABASE_SCHEMA).forEach(
                ([storeName, schema]) => {

                    if (database.objectStoreNames.contains(storeName)) {

                        return;

                    }

                    const store = database.createObjectStore(

                        storeName,

                        {

                            keyPath: schema.keyPath,

                            autoIncrement: schema.autoIncrement

                        }

                    );

                    schema.indexes.forEach(index => {

                        store.createIndex(

                            index.name,

                            index.keyPath,

                            {

                                unique: index.unique

                            }

                        );

                    });

                }
            );

        }

    },

    {
        version: 2,

        name: "add_command_favorites",

        description: "Add favorite index to commands",

        up(database, transaction) {

            if (!database.objectStoreNames.contains("commands")) {

                return;

            }

            const store = transaction.objectStore("commands");

            if (!store.indexNames.contains("favorite")) {

                store.createIndex(

                    "favorite",

                    "favorite",

                    {

                        unique: false

                    }

                );

            }

        }

    },

    {
        version: 3,

        name: "add_project_step_status",

        description: "Add status index to project steps",

        up(database, transaction) {

            if (!database.objectStoreNames.contains("projectSteps")) {

                return;

            }

            const store = transaction.objectStore("projectSteps");

            if (!store.indexNames.contains("status")) {

                store.createIndex(

                    "status",

                    "status",

                    {

                        unique: false

                    }

                );

            }

        }

    }

];


/* =====================================================
   6. GET MIGRATION
===================================================== */

function getMigration(version) {

    return MIGRATIONS.find(

        migration => migration.version === version

    ) || null;

}


/* =====================================================
   7. GET MIGRATION LIST
===================================================== */

function getMigrationList() {

    return MIGRATIONS.map(migration => ({

        version: migration.version,

        name: migration.name,

        description: migration.description

    }));

}


/* =====================================================
   8. VALIDATE MIGRATIONS
===================================================== */

function validateMigrations() {

    const errors = [];

    const versions = MIGRATIONS.map(

        migration => migration.version

    );

    const uniqueVersions = new Set(versions);

    if (uniqueVersions.size !== versions.length) {

        errors.push("Duplicate migration versions found.");

    }

    for (let version = 1; version <= MIGRATION_CONFIG.currentVersion; version++) {

        if (!versions.includes(version)) {

            errors.push(

                `Missing migration version: ${version}`

            );

        }

    }

    MIGRATIONS.forEach(migration => {

        if (typeof migration.up !== "function") {

            errors.push(

                `Migration ${migration.version} has no up function.`

            );

        }

    });

    return {

        valid: errors.length === 0,

        errors

    };

}


/* =====================================================
   9. CREATE STORE IF MISSING
===================================================== */

function createStoreIfMissing(database, transaction, storeName) {

    const schema = DATABASE_SCHEMA[storeName];

    if (!schema) {

        throw new MigrationError(

            `Unknown schema: ${storeName}`,

            "UNKNOWN_SCHEMA"

        );

    }

    let store;

    if (!database.objectStoreNames.contains(storeName)) {

        store = database.createObjectStore(

            storeName,

            {

                keyPath: schema.keyPath,

                autoIncrement: schema.autoIncrement

            }

        );

    } else {

        store = transaction.objectStore(storeName);

    }

    schema.indexes.forEach(index => {

        if (!store.indexNames.contains(index.name)) {

            store.createIndex(

                index.name,

                index.keyPath,

                {

                    unique: index.unique

                }

            );

        }

    });

    return store;

}


/* =====================================================
   10. CREATE ALL STORES
===================================================== */

function createAllStores(database, transaction) {

    Object.keys(DATABASE_SCHEMA).forEach(storeName => {

        createStoreIfMissing(

            database,

            transaction,

            storeName

        );

    });

}


/* =====================================================
   11. RUN MIGRATION
===================================================== */

function runMigration(

    database,

    transaction,

    migration

) {

    MigrationLogger.log(

        "Running migration:",

        migration.version,

        migration.name

    );

    try {

        migration.up(database, transaction);

        MigrationState.executed.push({

            version: migration.version,

            name: migration.name,

            executedAt: new Date().toISOString()

        });

    } catch (error) {

        MigrationState.errors.push({

            version: migration.version,

            error: error.message

        });

        throw new MigrationError(

            `Migration failed: ${migration.name}`,

            "MIGRATION_EXECUTION_FAILED",

            error

        );

    }

}


/* =====================================================
   12. RUN ALL MIGRATIONS
===================================================== */

function runMigrations(database, transaction, oldVersion, newVersion) {

    const validation = validateMigrations();

    if (!validation.valid) {

        throw new MigrationError(

            validation.errors.join(" | "),

            "INVALID_MIGRATIONS"

        );

    }

    const pending = MIGRATIONS.filter(migration =>

        migration.version > oldVersion &&

        migration.version <= newVersion

    );

    pending.forEach(migration => {

        runMigration(

            database,

            transaction,

            migration

        );

    });

}


/* =====================================================
   13. DATABASE UPGRADE HANDLER
===================================================== */

function handleUpgrade(event) {

    const database = event.target.result;

    const transaction = event.target.transaction;

    const oldVersion = event.oldVersion;

    const newVersion = event.newVersion;

    MigrationState.running = true;

    MigrationState.currentVersion = oldVersion;

    MigrationState.targetVersion = newVersion;

    MigrationState.executed = [];

    MigrationState.errors = [];

    try {

        runMigrations(

            database,

            transaction,

            oldVersion,

            newVersion

        );

        MigrationState.currentVersion = newVersion;

        MigrationLogger.log(

            `Database upgraded: ${oldVersion} → ${newVersion}`

        );

    } catch (error) {

        MigrationState.errors.push({

            message: error.message

        });

        transaction.abort();

        MigrationLogger.error(error);

        throw error;

    } finally {

        MigrationState.running = false;

    }

}


/* =====================================================
   14. OPEN DATABASE WITH MIGRATIONS
===================================================== */

function openDatabaseWithMigrations() {

    return new Promise((resolve, reject) => {

        if (typeof indexedDB === "undefined") {

            reject(

                new MigrationError(

                    "IndexedDB is not supported.",

                    "UNSUPPORTED"

                )

            );

            return;

        }

        const request = indexedDB.open(

            MIGRATION_CONFIG.databaseName,

            MIGRATION_CONFIG.currentVersion

        );

        request.onupgradeneeded = event => {

            try {

                handleUpgrade(event);

            } catch (error) {

                reject(error);

            }

        };

        request.onsuccess = event => {

            const database = event.target.result;

            database.onversionchange = () => {

                database.close();

            };

            MigrationState.completed = true;

            MigrationState.currentVersion = database.version;

            resolve(database);

        };

        request.onerror = () => {

            reject(

                new MigrationError(

                    "Unable to upgrade database.",

                    "DATABASE_UPGRADE_FAILED",

                    request.error

                )

            );

        };

        request.onblocked = () => {

            MigrationLogger.warn(

                "Database upgrade blocked by another connection."

            );

        };

    });

}


/* =====================================================
   15. INITIALIZE MIGRATIONS
===================================================== */

async function initMigrations() {

    if (MigrationState.running) {

        throw new MigrationError(

            "Migration is already running.",

            "MIGRATION_RUNNING"

        );

    }

    MigrationState.running = true;

    try {

        const database = await openDatabaseWithMigrations();

        MigrationState.completed = true;

        MigrationState.currentVersion = database.version;

        return database;

    } catch (error) {

        MigrationState.errors.push({

            message: error.message,

            timestamp: new Date().toISOString()

        });

        throw error;

    } finally {

        MigrationState.running = false;

    }

}


/* =====================================================
   16. DATABASE VERSION
===================================================== */

function getDatabaseVersion() {

    return MigrationState.currentVersion;

}


/* =====================================================
   17. MIGRATION STATUS
===================================================== */

function getMigrationStatus() {

    return {

        running: MigrationState.running,

        completed: MigrationState.completed,

        currentVersion: MigrationState.currentVersion,

        targetVersion: MigrationState.targetVersion,

        executed: [...MigrationState.executed],

        errors: [...MigrationState.errors]

    };

}


/* =====================================================
   18. MIGRATION HISTORY EXPORT
===================================================== */

function exportMigrationHistory() {

    return {

        database: MIGRATION_CONFIG.databaseName,

        version: MigrationState.currentVersion,

        migrations: MIGRATION_STATE_HISTORY()

    };

}


function MIGRATION_STATE_HISTORY() {

    return MigrationState.executed.map(item => ({

        ...item

    }));

}


/* =====================================================
   19. RESET MIGRATION STATE
===================================================== */

function resetMigrationState() {

    if (MigrationState.running) {

        throw new MigrationError(

            "Cannot reset while migration is running.",

            "MIGRATION_RUNNING"

        );

    }

    MigrationState.completed = false;

    MigrationState.executed = [];

    MigrationState.errors = [];

}


/* =====================================================
   20. PUBLIC MIGRATION API
===================================================== */

const MigrationManager = {

    init: initMigrations,

    open: openDatabaseWithMigrations,

    getVersion: getDatabaseVersion,

    getStatus: getMigrationStatus,

    getList: getMigrationList,

    getMigration,

    validate: validateMigrations,

    exportHistory: exportMigrationHistory,

    reset: resetMigrationState,

    state: MigrationState

};


/* =====================================================
   21. EXPORTS
===================================================== */

export {

    MIGRATION_CONFIG,

    MIGRATIONS,

    MigrationState,

    MigrationError,

    MigrationManager,

    initMigrations,

    openDatabaseWithMigrations,

    getDatabaseVersion,

    getMigrationStatus,

    getMigrationList,

    getMigration,

    validateMigrations,

    handleUpgrade,

    resetMigrationState

};


/* =====================================================
   END OF MIGRATIONS.JS
===================================================== */
