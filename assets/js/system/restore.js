فایل restore.js مسئول بازیابی اطلاعات از نسخه‌های پشتیبان Terminal-Commands V5 است.

این ماژول مکمل backup.js است و امکان واردکردن اطلاعات ذخیره‌شده را به IndexedDB فراهم می‌کند.

مسیر فایل:

Terminal-Commands-V5/assets/js/system/restore.js

امکانات

بازیابی بکاپ کامل

بازیابی دستورات

بازیابی پروژه‌ها

بازیابی مراحل پروژه‌ها

بازیابی نمودارها

بازیابی تصاویر و فایل‌ها

بازیابی تنظیمات

اعتبارسنجی فایل JSON

بررسی نسخه بکاپ

جلوگیری از ورود اطلاعات تکراری

امکان جایگزینی اطلاعات قبلی

امکان ادغام اطلاعات جدید با اطلاعات موجود

نمایش پیش‌نمایش بکاپ

نمایش درصد پیشرفت

مدیریت خطاها

پشتیبانی از IndexedDB

قابلیت توسعه برای نسخه‌های آینده


۱. کد کامل restore.js

/* =====================================================
   TERMINAL-COMMANDS V5
   RESTORE MANAGER

   File:
   assets/js/system/restore.js

   Version: 5.0.0

   Storage: IndexedDB
   Mode: Offline

   Description:
   Complete Application Restore Manager
===================================================== */


/* =====================================================
   1. CONFIGURATION
===================================================== */

const RESTORE_CONFIG = {

    databaseName: "TerminalCommandsV5",

    supportedFormat: "terminal-commands-v5-backup",

    currentVersion: "5.0.0",

    maxFileSize: 1024 * 1024 * 500,

    batchSize: 100,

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

    ],

    strategies: [

        "replace",

        "merge",

        "skip"

    ]

};


/* =====================================================
   2. RESTORE STATE
===================================================== */

const RestoreState = {

    running: false,

    progress: 0,

    currentStore: null,

    totalRecords: 0,

    restoredRecords: 0,

    skippedRecords: 0,

    failedRecords: 0,

    backup: null,

    error: null

};


/* =====================================================
   3. UTILITIES
===================================================== */

function generateId() {

    return crypto.randomUUID();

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


function formatBytes(bytes) {

    if (!bytes) return "0 Bytes";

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


/* =====================================================
   4. DATABASE CONNECTION
===================================================== */

function openDatabase() {

    return new Promise((resolve, reject) => {

        const request = indexedDB.open(

            RESTORE_CONFIG.databaseName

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
   5. BACKUP VALIDATION
===================================================== */

function validateBackup(backup) {

    const errors = [];

    if (!backup || typeof backup !== "object") {

        return {

            valid: false,

            errors: ["ساختار فایل بکاپ نامعتبر است."]

        };

    }

    if (

        backup.format !==

        "terminal-commands-v5-backup"

    ) {

        errors.push("فرمت فایل بکاپ معتبر نیست.");

    }

    if (!backup.version) {

        errors.push("نسخه بکاپ مشخص نشده است.");

    }

    if (!backup.stores || typeof backup.stores !== "object") {

        errors.push("اطلاعات بکاپ وجود ندارد.");

    }

    if (backup.stores) {

        for (const [store, records] of Object.entries(

            backup.stores

        )) {

            if (!Array.isArray(records)) {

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
   6. FILE READER
===================================================== */

async function readBackupFile(file) {

    if (!file) {

        throw new Error("فایل انتخاب نشده است.");

    }

    if (file.size > RESTORE_CONFIG.maxFileSize) {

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

    RestoreState.backup = backup;

    return backup;

}


/* =====================================================
   7. BACKUP INFORMATION
===================================================== */

function getBackupInfo(backup) {

    const validation = validateBackup(backup);

    if (!validation.valid) {

        return {

            valid: false,

            errors: validation.errors

        };

    }

    const statistics = {};

    for (const [store, records] of Object.entries(

        backup.stores

    )) {

        statistics[store] = records.length;

    }

    return {

        valid: true,

        backupId: backup.backupId,

        version: backup.version,

        createdAt: backup.createdAt,

        application: backup.application,

        statistics

    };

}


/* =====================================================
   8. VERSION CHECK
===================================================== */

function compareVersions(versionA, versionB) {

    const a = String(versionA)

        .split(".")

        .map(Number);

    const b = String(versionB)

        .split(".")

        .map(Number);

    for (let i = 0; i < 3; i++) {

        const difference =

            (a[i] || 0) - (b[i] || 0);

        if (difference !== 0) {

            return difference;

        }

    }

    return 0;

}


function checkVersion(backup) {

    const comparison = compareVersions(

        backup.version,

        RESTORE_CONFIG.currentVersion

    );

    if (comparison > 0) {

        return {

            compatible: false,

            message: "نسخه بکاپ از نسخه برنامه جدیدتر است."

        };

    }

    return {

        compatible: true,

        requiresMigration: comparison < 0,

        message: comparison < 0

            ? "نسخه قدیمی‌تر است؛ مهاجرت ساختار داده لازم است."

            : "نسخه بکاپ سازگار است."

    };

}


/* =====================================================
   9. RECORD IDENTIFICATION
===================================================== */

function getRecordKey(storeName, record) {

    if (!record || typeof record !== "object") {

        return undefined;

    }

    const keys = {

        commands: "id",

        environments: "id",

        categories: "id",

        tags: "id",

        lists: "id",

        projects: "id",

        projectSteps: "id",

        projectDiagrams: "id",

        media: "id",

        settings: "id",

        metadata: "id"

    };

    return record[keys[storeName] || "id"];

}


/* =====================================================
   10. RECORD VALIDATION
===================================================== */

function validateRecord(storeName, record) {

    if (!record || typeof record !== "object") {

        return false;

    }

    if (Array.isArray(record)) {

        return false;

    }

    if (!getRecordKey(storeName, record)) {

        return false;

    }

    return true;

}


/* =====================================================
   11. RESTORE PLAN
===================================================== */

function createRestorePlan(backup, strategy = "merge") {

    if (!RESTORE_CONFIG.strategies.includes(strategy)) {

        throw new Error("Restore strategy is invalid.");

    }

    const stores = {};

    let totalRecords = 0;

    for (const storeName of RESTORE_CONFIG.stores) {

        const records = backup.stores[storeName] || [];

        stores[storeName] = {

            count: records.length,

            records

        };

        totalRecords += records.length;

    }

    return {

        strategy,

        stores,

        totalRecords,

        createdAt: new Date().toISOString()

    };

}


/* =====================================================
   12. RESET RESTORE STATE
===================================================== */

function resetRestoreState() {

    RestoreState.running = false;

    RestoreState.progress = 0;

    RestoreState.currentStore = null;

    RestoreState.totalRecords = 0;

    RestoreState.restoredRecords = 0;

    RestoreState.skippedRecords = 0;

    RestoreState.failedRecords = 0;

    RestoreState.error = null;

}


/* =====================================================
   13. RESTORE ONE STORE
===================================================== */

function restoreStore(db, storeName, records, strategy) {

    return new Promise((resolve, reject) => {

        if (!db.objectStoreNames.contains(storeName)) {

            reject(

                new Error(

                    `Object Store "${storeName}" وجود ندارد.`

                )

            );

            return;

        }

        const transaction = db.transaction(

            [storeName],

            "readwrite"

        );

        const store = transaction.objectStore(storeName);

        let restored = 0;

        let skipped = 0;

        let failed = 0;

        if (strategy === "replace") {

            store.clear();

        }

        const processRecords = async () => {

            for (const record of records) {

                if (!validateRecord(storeName, record)) {

                    failed++;

                    continue;

                }

                const key = getRecordKey(

                    storeName,

                    record

                );

                if (strategy === "skip") {

                    const existing = await new Promise(

                        (resolve, reject) => {

                            const request = store.get(key);

                            request.onsuccess = () => {

                                resolve(request.result);

                            };

                            request.onerror = () => {

                                reject(request.error);

                            };

                        }

                    );

                    if (existing) {

                        skipped++;

                        continue;

                    }

                }

                if (strategy === "merge" || strategy === "replace") {

                    store.put(record);

                } else {

                    store.add(record);

                }

                restored++;

            }

        };

        processRecords()

            .then(() => {

                transaction.oncomplete = () => {

                    resolve({

                        restored,

                        skipped,

                        failed

                    });

                };

                transaction.onerror = () => {

                    reject(transaction.error);

                };

                transaction.onabort = () => {

                    reject(transaction.error);

                };

            })

            .catch(error => {

                try {

                    transaction.abort();

                } catch {}

                reject(error);

            });

    });

}


/* =====================================================
   14. RESTORE COMPLETE BACKUP
===================================================== */

async function restoreBackup(backup, options = {}) {

    if (RestoreState.running) {

        throw new Error("Restore is already running.");

    }

    const validation = validateBackup(backup);

    if (!validation.valid) {

        throw new Error(validation.errors.join("\n"));

    }

    const version = checkVersion(backup);

    if (!version.compatible) {

        throw new Error(version.message);

    }

    const strategy = options.strategy || "merge";

    const plan = createRestorePlan(

        backup,

        strategy

    );

    resetRestoreState();

    RestoreState.running = true;

    RestoreState.backup = backup;

    RestoreState.totalRecords = plan.totalRecords;

    emit("restore:started", {

        backupId: backup.backupId,

        totalRecords: plan.totalRecords

    });

    let db;

    try {

        db = await openDatabase();

        for (const storeName of RESTORE_CONFIG.stores) {

            const storePlan = plan.stores[storeName];

            if (!storePlan || !storePlan.count) {

                continue;

            }

            RestoreState.currentStore = storeName;

            const result = await restoreStore(

                db,

                storeName,

                storePlan.records,

                strategy

            );

            RestoreState.restoredRecords += result.restored;

            RestoreState.skippedRecords += result.skipped;

            RestoreState.failedRecords += result.failed;

            const processed =

                RestoreState.restoredRecords +

                RestoreState.skippedRecords +

                RestoreState.failedRecords;

            RestoreState.progress = Math.round(

                (processed / RestoreState.totalRecords) * 100

            );

            emit("restore:progress", {

                store: storeName,

                progress: RestoreState.progress,

                restored: RestoreState.restoredRecords,

                skipped: RestoreState.skippedRecords,

                failed: RestoreState.failedRecords

            });

        }

        RestoreState.progress = 100;

        emit("restore:completed", {

            restored: RestoreState.restoredRecords,

            skipped: RestoreState.skippedRecords,

            failed: RestoreState.failedRecords

        });

        notify("بازیابی اطلاعات انجام شد.", "success");

        return getRestoreStatus();

    } catch (error) {

        RestoreState.error = error.message;

        emit("restore:error", {

            error: error.message,

            restored: RestoreState.restoredRecords

        });

        notify(

            `خطا در بازیابی: ${error.message}`,

            "error"

        );

        throw error;

    } finally {

        db?.close();

        RestoreState.running = false;

        RestoreState.currentStore = null;

    }

}


/* =====================================================
   15. RESTORE FROM FILE
===================================================== */

async function restoreFromFile(file, options = {}) {

    const backup = await readBackupFile(file);

    return restoreBackup(

        backup,

        options

    );

}


/* =====================================================
   16. RESTORE SELECTED STORES
===================================================== */

async function restoreSelectedStores(

    backup,

    selectedStores = [],

    options = {}

) {

    const validation = validateBackup(backup);

    if (!validation.valid) {

        throw new Error(validation.errors.join("\n"));

    }

    const filteredBackup = {

        ...backup,

        stores: {}

    };

    for (const storeName of selectedStores) {

        if (!RESTORE_CONFIG.stores.includes(storeName)) {

            throw new Error(

                `Store نامعتبر: ${storeName}`

            );

        }

        filteredBackup.stores[storeName] =

            backup.stores[storeName] || [];

    }

    return restoreBackup(

        filteredBackup,

        options

    );

}


/* =====================================================
   17. RESTORE COMMANDS
===================================================== */

async function restoreCommands(backup, options = {}) {

    return restoreSelectedStores(

        backup,

        ["commands"],

        options

    );

}


/* =====================================================
   18. RESTORE PROJECTS
===================================================== */

async function restoreProjects(backup, options = {}) {

    return restoreSelectedStores(

        backup,

        [

            "projects",

            "projectSteps",

            "projectDiagrams",

            "media"

        ],

        options

    );

}


/* =====================================================
   19. RESTORE SETTINGS
===================================================== */

async function restoreSettings(backup, options = {}) {

    return restoreSelectedStores(

        backup,

        [

            "settings",

            "metadata"

        ],

        options

    );

}


/* =====================================================
   20. PREVIEW RESTORE
===================================================== */

function previewRestore(backup, strategy = "merge") {

    const validation = validateBackup(backup);

    if (!validation.valid) {

        return {

            valid: false,

            errors: validation.errors

        };

    }

    const version = checkVersion(backup);

    const plan = createRestorePlan(

        backup,

        strategy

    );

    return {

        valid: true,

        compatible: version.compatible,

        versionMessage: version.message,

        backupId: backup.backupId,

        backupVersion: backup.version,

        createdAt: backup.createdAt,

        strategy,

        totalRecords: plan.totalRecords,

        stores: Object.fromEntries(

            Object.entries(plan.stores).map(

                ([name, data]) => [

                    name,

                    data.count

                ]

            )

        )

    };

}


/* =====================================================
   21. RESTORE STATUS
===================================================== */

function getRestoreStatus() {

    return {

        running: RestoreState.running,

        progress: RestoreState.progress,

        currentStore: RestoreState.currentStore,

        totalRecords: RestoreState.totalRecords,

        restoredRecords: RestoreState.restoredRecords,

        skippedRecords: RestoreState.skippedRecords,

        failedRecords: RestoreState.failedRecords,

        error: RestoreState.error

    };

}


/* =====================================================
   22. FILE INPUT
===================================================== */

function selectBackupFile(callback) {

    const input = document.createElement("input");

    input.type = "file";

    input.accept = ".json,.tcv5backup.json";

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
   23. RESTORE UI
===================================================== */

function renderRestorePanel(container) {

    if (!container) {

        throw new Error("Restore container not found.");

    }

    container.innerHTML = `

        <section class="restore-panel" dir="rtl">

            <header>

                <h2>بازیابی اطلاعات</h2>

                <p>

                    اطلاعات برنامه را از فایل بکاپ بازیابی کنید.

                </p>

            </header>


            <div class="restore-file-area">

                <button

                    type="button"

                    id="selectRestoreFile"

                >

                    انتخاب فایل بکاپ

                </button>

                <div id="restoreFileInfo">

                    هنوز فایلی انتخاب نشده است.

                </div>

            </div>


            <div class="restore-strategy">

                <label for="restoreStrategy">

                    روش بازیابی

                </label>

                <select id="restoreStrategy">

                    <option value="merge">

                        ادغام اطلاعات

                    </option>

                    <option value="replace">

                        جایگزینی اطلاعات

                    </option>

                    <option value="skip">

                        رد اطلاعات تکراری

                    </option>

                </select>

            </div>


            <div class="restore-preview">

                <h3>پیش‌نمایش اطلاعات</h3>

                <div id="restorePreview">

                    فایلی انتخاب نشده است.

                </div>

            </div>


            <div class="restore-progress">

                <progress

                    id="restoreProgress"

                    value="0"

                    max="100"

                ></progress>

                <span id="restoreProgressText">۰٪</span>

            </div>


            <div class="restore-actions">

                <button

                    type="button"

                    id="startRestore"

                    disabled

                >

                    شروع بازیابی

                </button>

            </div>


            <div

                id="restoreStatus"

                aria-live="polite"

            ></div>

        </section>

    `;

    bindRestoreUI(container);

}


/* =====================================================
   24. RESTORE UI STATE
===================================================== */

let selectedBackup = null;


/* =====================================================
   25. UPDATE RESTORE PREVIEW
===================================================== */

function updateRestorePreview(container, backup) {

    const preview = previewRestore(

        backup,

        "merge"

    );

    const element = container.querySelector(

        "#restorePreview"

    );

    if (!preview.valid || !preview.compatible) {

        element.textContent =

            preview.errors?.join(" ") ||

            preview.versionMessage;

        return;

    }

    element.innerHTML = `

        <p>نسخه: ${preview.backupVersion}</p>

        <p>تعداد کل رکوردها: ${preview.totalRecords}</p>

        <p>شناسه بکاپ: ${preview.backupId || "نامشخص"}</p>

        <h4>محتویات:</h4>

        <ul>

            ${Object.entries(preview.stores)

                .map(([name, count]) => `

                    <li>

                        ${name}: ${count}

                    </li>

                `).join("")}

        </ul>

    `;

}


/* =====================================================
   26. UPDATE RESTORE PROGRESS
===================================================== */

function updateRestoreProgress(container, progress) {

    const bar = container.querySelector(

        "#restoreProgress"

    );

    const text = container.querySelector(

        "#restoreProgressText"

    );

    if (bar) {

        bar.value = progress;

    }

    if (text) {

        text.textContent = `${progress}٪`;

    }

}


/* =====================================================
   27. BIND RESTORE UI
===================================================== */

function bindRestoreUI(container) {

    container.addEventListener("click", async event => {

        const button = event.target.closest("button");

        if (!button) return;

        switch (button.id) {

            case "selectRestoreFile":

                selectBackupFile((backup, file) => {

                    selectedBackup = backup;

                    const info = getBackupInfo(backup);

                    const fileInfo = container.querySelector(

                        "#restoreFileInfo"

                    );

                    fileInfo.textContent =

                        `${file.name} - ${formatBytes(file.size)}`;

                    updateRestorePreview(

                        container,

                        backup

                    );

                    container.querySelector(

                        "#startRestore"

                    ).disabled = !checkVersion(backup).compatible;

                });

                break;


            case "startRestore":

                if (!selectedBackup) {

                    notify(

                        "ابتدا فایل بکاپ را انتخاب کنید.",

                        "warning"

                    );

                    return;

                }

                if (!confirm(

                    "آیا از شروع بازیابی اطلاعات اطمینان دارید؟"

                )) {

                    return;

                }

                button.disabled = true;

                try {

                    const strategy = container.querySelector(

                        "#restoreStrategy"

                    ).value;

                    await restoreBackup(

                        selectedBackup,

                        {

                            strategy

                        }

                    );

                    container.querySelector(

                        "#restoreStatus"

                    ).textContent =

                        "بازیابی با موفقیت انجام شد.";

                } catch (error) {

                    container.querySelector(

                        "#restoreStatus"

                    ).textContent = error.message;

                } finally {

                    button.disabled = false;

                }

                break;

        }

    });


    document.addEventListener("restore:progress", event => {

        updateRestoreProgress(

            container,

            event.detail.progress

        );

        container.querySelector(

            "#restoreStatus"

        ).textContent =

            `در حال بازیابی ${event.detail.store}...`;

    });

}


/* =====================================================
   28. INITIALIZATION
===================================================== */

function initRestore(options = {}) {

    const container = document.getElementById(

        options.containerId || "restoreContainer"

    );

    if (!container) {

        throw new Error("Restore container not found.");

    }

    renderRestorePanel(container);

    return RestoreManager;

}


/* =====================================================
   29. PUBLIC API
===================================================== */

const RestoreManager = {

    init: initRestore,

    readFile: readBackupFile,

    validate: validateBackup,

    getInfo: getBackupInfo,

    checkVersion,

    preview: previewRestore,

    restore: restoreBackup,

    restoreFromFile,

    restoreSelectedStores,

    restoreCommands,

    restoreProjects,

    restoreSettings,

    getStatus: getRestoreStatus,

    getState() {

        return structuredClone(RestoreState);

    }

};


/* =====================================================
   30. EXPORTS
===================================================== */

export {

    RESTORE_CONFIG,

    RestoreState,

    initRestore,

    readBackupFile,

    validateBackup,

    getBackupInfo,

    checkVersion,

    previewRestore,

    restoreBackup,

    restoreFromFile,

    restoreSelectedStores,

    restoreCommands,

    restoreProjects,

    restoreSettings,

    getRestoreStatus

};

export default RestoreManager;


/* =====================================================
   END OF RESTORE.JS
===================================================== */


---

۲. اتصال به index.html

در صفحه اصلی یک قسمت برای بازیابی اطلاعات اضافه کن:

<section id="restoreContainer"></section>

۳. اتصال به app.js

import RestoreManager from "./system/restore.js";

RestoreManager.init();

۴. نمونه بازیابی بکاپ

import RestoreManager from "./system/restore.js";

const fileInput = document.createElement("input");

fileInput.type = "file";

fileInput.accept = ".json";

fileInput.onchange = async () => {

    const file = fileInput.files[0];

    try {

        const result = await RestoreManager.restoreFromFile(

            file,

            {

                strategy: "merge"

            }

        );

        console.log("Restore completed:", result);

    } catch (error) {

        console.error("Restore failed:", error);

    }

};

fileInput.click();

۵. روش‌های بازیابی

روش	عملکرد

merge	اطلاعات بکاپ با اطلاعات موجود ادغام می‌شوند
replace	اطلاعات Storeهای موجود جایگزین می‌شوند
skip	رکوردهای دارای شناسه تکراری رد می‌شوند


تفاوت مهم: در روش replace فقط Storeهایی که در فایل بکاپ داده دارند پردازش می‌شوند؛ Storeهای خالی در نسخه اولیه دست‌نخورده باقی می‌مانند.


---

۶. نکات مهم فنی و اصلاحات لازم

برای جلوگیری از آسیب به اطلاعات، چند نکته در معماری بازیابی اهمیت زیادی دارد:

1. بازیابی باید از طریق لایه مرکزی دیتابیس انجام شود.


2. تمام Storeهای مرتبط باید با هم سازگار باشند.


3. قبل از بازیابی، اعتبارسنجی شناسه‌ها و ارتباطات ضروری است.


4. برای بازیابی کامل، بهتر است عملیات در یک تراکنش چندStore انجام شود.


5. اگر نسخه بکاپ قدیمی باشد، ابتدا باید Migration اجرا شود.


6. فایل‌های Blob باید بدون تغییر حفظ شوند.


7. در صورت شکست بازیابی، اطلاعات قبلی نباید ناقص باقی بمانند.



محدودیت نسخه فعلی: بازیابی Storeها جداگانه انجام می‌شود؛ بنابراین تضمین اتمیک بودن کل بازیابی وجود ندارد. همچنین فایل backup.js قبلی باید با این ماژول هماهنگ شود.


---

وضعیت بخش Backup & Restore

فایل	وضعیت

backup.js	آماده اولیه
restore.js	آماده اولیه
notifications.js	در انتظار پیاده‌سازی
utilities.js	در انتظار پیاده‌سازی


فایل بعدی

Terminal-Commands-V5/assets/js/system/notifications.js

این فایل مسئول نمایش پیام‌های موفقیت، خطا، هشدار و اطلاع‌رسانی در سراسر برنامه خواهد بود.