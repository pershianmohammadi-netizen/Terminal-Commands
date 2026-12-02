/* =====================================================
   TERMINAL-COMMANDS V5
   BACKUP MANAGER

   File:
   assets/js/system/backup.js

   Version: 5.0.0

   Storage: IndexedDB
   Mode: Offline

   Description:
   Complete Application Backup Manager
===================================================== */


/* =====================================================
   1. CONFIGURATION
===================================================== */

const BACKUP_CONFIG = {

    databaseName: "TerminalCommandsV5",

    databaseVersion: 1,

    fileExtension: ".tcv5backup.json",

    format: "terminal-commands-v5-backup",

    version: "5.0.0",

    maxFileSize: 1024 * 1024 * 500,

    stores: [

        "commands",

        "environments",

        "categories",

        "tags",

        "lists",

        "projects",

        "projectSteps",

        "projectDiagrams",

        "media",

        "settings",

        "metadata"

    ]

};


/* =====================================================
   2. BACKUP STATE
===================================================== */

const BackupState = {

    running: false,

    progress: 0,

    currentStore: null,

    lastBackup: null,

    lastBackupSize: 0,

    error: null

};


/* =====================================================
   3. UTILITIES
===================================================== */

function generateId() {

    return crypto.randomUUID();

}


function getTimestamp() {

    return new Date().toISOString();

}


function formatDate(date = new Date()) {

    return date.toISOString()

        .replace(/:/g, "-")

        .replace(/\./g, "-");

}


function formatBytes(bytes) {

    if (bytes === 0) return "0 Bytes";

    const units = [

        "Bytes",

        "KB",

        "MB",

        "GB"

    ];

    const index = Math.floor(

        Math.log(bytes) / Math.log(1024)

    );

    return (

        bytes / Math.pow(1024, index)

    ).toFixed(2) + " " + units[index];

}


function notify(message, type = "info") {

    document.dispatchEvent(

        new CustomEvent("app:notification", {

            detail: {

                message,

                type

            }

        })

    );

}


function emit(eventName, detail = {}) {

    document.dispatchEvent(

        new CustomEvent(eventName, {

            detail

        })

    );

}


/* =====================================================
   4. DATABASE CONNECTION
===================================================== */

function openDatabase() {

    return new Promise((resolve, reject) => {

        const request = indexedDB.open(

            BACKUP_CONFIG.databaseName

        );

        request.onsuccess = () => {

            resolve(request.result);

        };

        request.onerror = () => {

            reject(request.error);

        };

        request.onblocked = () => {

            reject(

                new Error("Database connection is blocked.")

            );

        };

    });

}


/* =====================================================
   5. READ OBJECT STORE
===================================================== */

function readStore(db, storeName) {

    return new Promise((resolve, reject) => {

        if (!db.objectStoreNames.contains(storeName)) {

            resolve([]);

            return;

        }

        const transaction = db.transaction(

            [storeName],

            "readonly"

        );

        const store = transaction.objectStore(storeName);

        const request = store.getAll();

        request.onsuccess = () => {

            resolve(request.result || []);

        };

        request.onerror = () => {

            reject(request.error);

        };

    });

}


/* =====================================================
   6. READ ALL DATA
===================================================== */

async function readAllData(db, stores = BACKUP_CONFIG.stores) {

    const result = {};

    for (let index = 0; index < stores.length; index++) {

        const storeName = stores[index];

        BackupState.currentStore = storeName;

        BackupState.progress = Math.round(

            ((index + 1) / stores.length) * 100

        );

        if (!db.objectStoreNames.contains(storeName)) {

            result[storeName] = [];

            continue;

        }

        result[storeName] = await readStore(

            db,

            storeName

        );

        emit("backup:progress", {

            store: storeName,

            progress: BackupState.progress

        });

    }

    return result;

}


/* =====================================================
   7. CREATE BACKUP STRUCTURE
===================================================== */

function createBackupStructure(data, options = {}) {

    return {

        format: BACKUP_CONFIG.format,

        version: BACKUP_CONFIG.version,

        backupId: generateId(),

        createdAt: getTimestamp(),

        application: {

            name: "Terminal-Commands V5",

            version: BACKUP_CONFIG.version

        },

        options: {

            includeMedia: options.includeMedia !== false,

            includeSettings: options.includeSettings !== false,

            includeProjects: options.includeProjects !== false,

            includeCommands: options.includeCommands !== false

        },

        statistics: {

            commands: data.commands?.length || 0,

            projects: data.projects?.length || 0,

            projectSteps: data.projectSteps?.length || 0,

            media: data.media?.length || 0,

            categories: data.categories?.length || 0,

            tags: data.tags?.length || 0

        },

        stores: data

    };

}


/* =====================================================
   8. FILTER BACKUP DATA
===================================================== */

function filterBackupData(data, options = {}) {

    const result = {

        ...data

    };

    if (options.includeMedia === false) {

        result.media = [];

    }

    if (options.includeSettings === false) {

        result.settings = [];

    }

    if (options.includeProjects === false) {

        result.projects = [];

        result.projectSteps = [];

        result.projectDiagrams = [];

    }

    if (options.includeCommands === false) {

        result.commands = [];

    }

    return result;

}


/* =====================================================
   9. CREATE COMPLETE BACKUP
===================================================== */

async function createBackup(options = {}) {

    if (BackupState.running) {

        throw new Error("Backup is already running.");

    }

    BackupState.running = true;

    BackupState.progress = 0;

    BackupState.error = null;

    emit("backup:started");

    let db;

    try {

        db = await openDatabase();

        const data = await readAllData(db);

        const filteredData = filterBackupData(

            data,

            options

        );

        const backup = createBackupStructure(

            filteredData,

            options

        );

        const json = JSON.stringify(

            backup,

            null,

            2

        );

        const blob = new Blob(

            [json],

            {

                type: "application/json;charset=utf-8"

            }

        );

        if (blob.size > BACKUP_CONFIG.maxFileSize) {

            throw new Error(

                "Backup file exceeds maximum allowed size."

            );

        }

        BackupState.lastBackup = backup;

        BackupState.lastBackupSize = blob.size;

        BackupState.progress = 100;

        emit("backup:completed", {

            backupId: backup.backupId,

            size: blob.size,

            formattedSize: formatBytes(blob.size)

        });

        return {

            backup,

            blob,

            size: blob.size,

            formattedSize: formatBytes(blob.size)

        };

    } catch (error) {

        BackupState.error = error.message;

        emit("backup:error", {

            error: error.message

        });

        throw error;

    } finally {

        db?.close();

        BackupState.running = false;

        BackupState.currentStore = null;

    }

}


/* =====================================================
   10. DOWNLOAD BACKUP
===================================================== */

function downloadBackup(blob, filename = null) {

    if (!(blob instanceof Blob)) {

        throw new Error("Invalid backup file.");

    }

    const finalFilename = filename ||

        `terminal-commands-v5-${formatDate()}${BACKUP_CONFIG.fileExtension}`;

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = finalFilename;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => {

        URL.revokeObjectURL(url);

    }, 1000);

    return finalFilename;

}


/* =====================================================
   11. EXPORT BACKUP
===================================================== */

async function exportBackup(options = {}) {

    notify("در حال تهیه نسخه پشتیبان...", "info");

    try {

        const result = await createBackup(options);

        const filename = downloadBackup(result.blob);

        notify(

            `نسخه پشتیبان آماده شد: ${result.formattedSize}`,

            "success"

        );

        return {

            ...result,

            filename

        };

    } catch (error) {

        notify(

            `خطا در تهیه بکاپ: ${error.message}`,

            "error"

        );

        throw error;

    }

}


/* =====================================================
   12. BACKUP COMMANDS ONLY
===================================================== */

async function backupCommands() {

    return exportBackup({

        includeCommands: true,

        includeProjects: false,

        includeMedia: false,

        includeSettings: false

    });

}


/* =====================================================
   13. BACKUP PROJECTS ONLY
===================================================== */

async function backupProjects() {

    return exportBackup({

        includeCommands: false,

        includeProjects: true,

        includeMedia: true,

        includeSettings: false

    });

}


/* =====================================================
   14. BACKUP WITHOUT MEDIA
===================================================== */

async function backupWithoutMedia() {

    return exportBackup({

        includeMedia: false

    });

}


/* =====================================================
   15. VALIDATE BACKUP
===================================================== */

function validateBackup(backup) {

    const errors = [];

    if (!backup || typeof backup !== "object") {

        return {

            valid: false,

            errors: ["ساختار بکاپ نامعتبر است."]

        };

    }

    if (backup.format !== BACKUP_CONFIG.format) {

        errors.push("فرمت فایل بکاپ معتبر نیست.");

    }

    if (!backup.version) {

        errors.push("نسخه بکاپ مشخص نشده است.");

    }

    if (!backup.stores || typeof backup.stores !== "object") {

        errors.push("اطلاعات ذخیره‌سازی وجود ندارد.");

    }

    if (backup.stores) {

        for (const store of Object.keys(backup.stores)) {

            if (!Array.isArray(backup.stores[store])) {

                errors.push(

                    `ساختار ${store} نامعتبر است.`

                );

            }

        }

    }

    return {

        valid: errors.length === 0,

        errors

    };

}


/* =====================================================
   16. IMPORT BACKUP FILE
===================================================== */

async function readBackupFile(file) {

    if (!file) {

        throw new Error("فایل انتخاب نشده است.");

    }

    if (file.size > BACKUP_CONFIG.maxFileSize) {

        throw new Error("حجم فایل بیش از حد مجاز است.");

    }

    const text = await file.text();

    let backup;

    try {

        backup = JSON.parse(text);

    } catch {

        throw new Error("فایل JSON معتبر نیست.");

    }

    const validation = validateBackup(backup);

    if (!validation.valid) {

        throw new Error(

            validation.errors.join("\n")

        );

    }

    return backup;

}


/* =====================================================
   17. BACKUP STATISTICS
===================================================== */

function getBackupStatistics(backup) {

    if (!backup?.stores) {

        return null;

    }

    const statistics = {};

    for (const [name, records] of Object.entries(

        backup.stores

    )) {

        statistics[name] = Array.isArray(records)

            ? records.length

            : 0;

    }

    return statistics;

}


/* =====================================================
   18. BACKUP INFORMATION
===================================================== */

function getBackupInfo(backup) {

    const validation = validateBackup(backup);

    if (!validation.valid) {

        return {

            valid: false,

            errors: validation.errors

        };

    }

    return {

        valid: true,

        backupId: backup.backupId,

        version: backup.version,

        createdAt: backup.createdAt,

        application: backup.application,

        statistics: getBackupStatistics(backup)

    };

}


/* =====================================================
   19. EXPORT SINGLE STORE
===================================================== */

async function exportStore(storeName) {

    if (!BACKUP_CONFIG.stores.includes(storeName)) {

        throw new Error("Unknown database store.");

    }

    const db = await openDatabase();

    try {

        const records = await readStore(

            db,

            storeName

        );

        const data = {

            format: BACKUP_CONFIG.format,

            version: BACKUP_CONFIG.version,

            backupId: generateId(),

            createdAt: getTimestamp(),

            type: "single-store",

            storeName,

            records

        };

        const blob = new Blob(

            [JSON.stringify(data, null, 2)],

            {

                type: "application/json"

            }

        );

        const filename = `terminal-v5-${storeName}-${formatDate()}.json`;

        downloadBackup(blob, filename);

        return data;

    } finally {

        db.close();

    }

}


/* =====================================================
   20. PREVIEW BACKUP
===================================================== */

function previewBackup(backup) {

    const info = getBackupInfo(backup);

    if (!info.valid) {

        throw new Error(info.errors.join(" "));

    }

    return {

        application: info.application?.name,

        version: info.version,

        date: info.createdAt,

        statistics: info.statistics,

        backupId: info.backupId

    };

}


/* =====================================================
   21. BACKUP FILE INPUT
===================================================== */

function createBackupFileInput(callback) {

    const input = document.createElement("input");

    input.type = "file";

    input.accept = ".json,.tcv5backup.json,application/json";

    input.hidden = true;

    input.addEventListener("change", async event => {

        const file = event.target.files?.[0];

        if (!file) return;

        try {

            const backup = await readBackupFile(file);

            callback(backup, file);

        } catch (error) {

            notify(error.message, "error");

        } finally {

            input.remove();

        }

    });

    document.body.appendChild(input);

    input.click();

}


/* =====================================================
   22. BACKUP SETTINGS
===================================================== */

function getBackupOptions() {

    return {

        includeCommands: true,

        includeProjects: true,

        includeMedia: true,

        includeSettings: true

    };

}


/* =====================================================
   23. BACKUP STATUS
===================================================== */

function getBackupStatus() {

    return {

        running: BackupState.running,

        progress: BackupState.progress,

        currentStore: BackupState.currentStore,

        lastBackupSize: BackupState.lastBackupSize,

        error: BackupState.error,

        lastBackup: BackupState.lastBackup?.createdAt || null

    };

}


/* =====================================================
   24. BACKUP UI
===================================================== */

function renderBackupPanel(container) {

    if (!container) {

        throw new Error("Backup container not found.");

    }

    container.innerHTML = `

        <section class="backup-panel" dir="rtl">

            <header>

                <h2>مدیریت نسخه پشتیبان</h2>

                <p>

                    از اطلاعات خود نسخه پشتیبان تهیه کنید.

                </p>

            </header>


            <div class="backup-options">

                <label>

                    <input

                        type="checkbox"

                        id="backupIncludeCommands"

                        checked

                    >

                    دستورات

                </label>


                <label>

                    <input

                        type="checkbox"

                        id="backupIncludeProjects"

                        checked

                    >

                    پروژه‌ها

                </label>


                <label>

                    <input

                        type="checkbox"

                        id="backupIncludeMedia"

                        checked

                    >

                    تصاویر و فایل‌ها

                </label>


                <label>

                    <input

                        type="checkbox"

                        id="backupIncludeSettings"

                        checked

                    >

                    تنظیمات

                </label>

            </div>


            <div class="backup-progress">

                <progress

                    id="backupProgress"

                    value="0"

                    max="100"

                ></progress>

                <span id="backupProgressText">۰٪</span>

            </div>


            <div class="backup-actions">

                <button

                    type="button"

                    id="createFullBackup"

                >

                    تهیه بکاپ

                </button>


                <button

                    type="button"

                    id="createCommandsBackup"

                >

                    بکاپ دستورات

                </button>


                <button

                    type="button"

                    id="createProjectsBackup"

                >

                    بکاپ پروژه‌ها

                </button>


                <button

                    type="button"

                    id="selectBackupFile"

                >

                    بررسی فایل بکاپ

                </button>

            </div>


            <div

                id="backupStatus"

                aria-live="polite"

            ></div>

        </section>

    `;

    bindBackupUI(container);

}


/* =====================================================
   25. UI OPTIONS
===================================================== */

function getUIOptions(container) {

    return {

        includeCommands: $(

            "#backupIncludeCommands",

            container

        )?.checked ?? true,

        includeProjects: $(

            "#backupIncludeProjects",

            container

        )?.checked ?? true,

        includeMedia: $(

            "#backupIncludeMedia",

            container

        )?.checked ?? true,

        includeSettings: $(

            "#backupIncludeSettings",

            container

        )?.checked ?? true

    };

}


/* =====================================================
   26. UPDATE PROGRESS UI
===================================================== */

function updateProgressUI(container, progress) {

    const progressElement = $(

        "#backupProgress",

        container

    );

    const textElement = $(

        "#backupProgressText",

        container

    );

    if (progressElement) {

        progressElement.value = progress;

    }

    if (textElement) {

        textElement.textContent = `${progress}٪`;

    }

}


/* =====================================================
   27. BIND BACKUP UI
===================================================== */

function bindBackupUI(container) {

    container.addEventListener("click", async event => {

        const button = event.target.closest("button");

        if (!button) return;

        try {

            switch (button.id) {

                case "createFullBackup": {

                    button.disabled = true;

                    const options = getUIOptions(container);

                    const result = await exportBackup(options);

                    $(

                        "#backupStatus",

                        container

                    ).textContent =

                        `بکاپ با موفقیت ایجاد شد. حجم: ${result.formattedSize}`;

                    break;

                }


                case "createCommandsBackup":

                    button.disabled = true;

                    await backupCommands();

                    break;


                case "createProjectsBackup":

                    button.disabled = true;

                    await backupProjects();

                    break;


                case "selectBackupFile":

                    createBackupFileInput(backup => {

                        const preview = previewBackup(backup);

                        const status = $(

                            "#backupStatus",

                            container

                        );

                        if (status) {

                            status.textContent =

                                `فایل معتبر است. نسخه: ${preview.version}`;

                        }

                    });

                    break;

            }

        } catch (error) {

            notify(error.message, "error");

        } finally {

            button.disabled = false;

        }

    });

    document.addEventListener("backup:progress", event => {

        updateProgressUI(

            container,

            event.detail.progress

        );

    });

}


/* =====================================================
   28. INITIALIZATION
===================================================== */

function initBackup(options = {}) {

    const container = document.getElementById(

        options.containerId || "backupContainer"

    );

    if (!container) {

        throw new Error("Backup container not found.");

    }

    renderBackupPanel(container);

    return BackupManager;

}


/* =====================================================
   29. PUBLIC API
===================================================== */

const BackupManager = {

    init: initBackup,

    create: createBackup,

    export: exportBackup,

    download: downloadBackup,

    backupCommands,

    backupProjects,

    backupWithoutMedia,

    readFile: readBackupFile,

    validate: validateBackup,

    preview: previewBackup,

    getInfo: getBackupInfo,

    getStatistics: getBackupStatistics,

    exportStore,

    getStatus: getBackupStatus,

    getState() {

        return structuredClone(BackupState);

    }

};


/* =====================================================
   30. EXPORTS
===================================================== */

export {

    BACKUP_CONFIG,

    BackupState,

    initBackup,

    createBackup,

    exportBackup,

    downloadBackup,

    backupCommands,

    backupProjects,

    backupWithoutMedia,

    readBackupFile,

    validateBackup,

    getBackupInfo,

    getBackupStatistics,

    exportStore,

    getBackupStatus

};

export default BackupManager;


/* =====================================================
   END OF BACKUP.JS
===================================================== */