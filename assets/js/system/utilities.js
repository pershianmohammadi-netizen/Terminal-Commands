فایل utilities.js یکی از ماژول‌های پایه Terminal-Commands V5 است و توابع عمومی موردنیاز سایر بخش‌های برنامه را در اختیار آن‌ها قرار می‌دهد.

این ماژول مستقل از Command Library و Learning Projects طراحی شده است.

مسیر فایل:

Terminal-Commands-V5/assets/js/system/utilities.js

امکانات

تولید شناسه یکتا (UUID)

مدیریت تاریخ و زمان

تبدیل تاریخ به فرمت فارسی

فرمت‌بندی حجم فایل

فرمت‌بندی اعداد

اعتبارسنجی اطلاعات

پاک‌سازی ورودی‌ها

مدیریت LocalStorage

مدیریت Clipboard

دانلود فایل

خواندن فایل JSON

تبدیل فایل به Base64

تأخیر و Debounce

Throttle

کپی عمیق اطلاعات

مقایسه اشیا

مرتب‌سازی آرایه‌ها

جستجو در آرایه‌ها

مدیریت خطاها

ابزارهای عمومی DOM


کد کامل utilities.js

/* =====================================================
   TERMINAL-COMMANDS V5
   UTILITIES MODULE

   File:
   assets/js/system/utilities.js

   Version: 5.0.0

   Description:
   Shared Application Utilities

   Storage: Offline
   Architecture: ES Modules
===================================================== */


/* =====================================================
   1. CONFIGURATION
===================================================== */

const UTILS_CONFIG = {

    appName: "Terminal-Commands-V5",

    version: "5.0.0",

    storagePrefix: "TCV5_",

    dateLocale: "fa-IR",

    defaultCurrency: "IRR",

    maxFileSize: 100 * 1024 * 1024,

    supportedFileTypes: [

        "image/jpeg",

        "image/png",

        "image/webp",

        "image/gif",

        "application/json",

        "text/plain",

        "text/markdown"

    ]

};


/* =====================================================
   2. UUID GENERATOR
===================================================== */

function generateId() {

    if (crypto.randomUUID) {

        return crypto.randomUUID();

    }

    const bytes = crypto.getRandomValues(

        new Uint8Array(16)

    );

    bytes[6] = (bytes[6] & 0x0f) | 0x40;

    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const hex = [...bytes].map(

        byte => byte.toString(16).padStart(2, "0")

    ).join("");

    return [

        hex.slice(0, 8),

        hex.slice(8, 12),

        hex.slice(12, 16),

        hex.slice(16, 20),

        hex.slice(20)

    ].join("-");

}


/* =====================================================
   3. DATE UTILITIES
===================================================== */

function now() {

    return new Date();

}


function timestamp() {

    return Date.now();

}


function toISOString(date = new Date()) {

    return new Date(date).toISOString();

}


function formatDate(

    date,

    locale = UTILS_CONFIG.dateLocale,

    options = {}

) {

    const value = new Date(date);

    if (Number.isNaN(value.getTime())) {

        return "";

    }

    return new Intl.DateTimeFormat(

        locale,

        {

            year: "numeric",

            month: "long",

            day: "numeric",

            ...options

        }

    ).format(value);

}


function formatDateTime(date, locale = "fa-IR") {

    return formatDate(

        date,

        locale,

        {

            hour: "2-digit",

            minute: "2-digit",

            hour12: false

        }

    );

}


function getRelativeTime(date, locale = "fa-IR") {

    const difference =

        new Date(date).getTime() - Date.now();

    const seconds = Math.round(difference / 1000);

    const units = [

        ["year", 31536000],

        ["month", 2592000],

        ["week", 604800],

        ["day", 86400],

        ["hour", 3600],

        ["minute", 60],

        ["second", 1]

    ];

    const formatter = new Intl.RelativeTimeFormat(

        locale,

        {

            numeric: "auto"

        }

    );

    for (const [unit, secondsPerUnit] of units) {

        if (Math.abs(seconds) >= secondsPerUnit) {

            return formatter.format(

                Math.round(seconds / secondsPerUnit),

                unit

            );

        }

    }

    return formatter.format(0, "second");

}


/* =====================================================
   4. NUMBER UTILITIES
===================================================== */

function formatNumber(number, locale = "fa-IR") {

    return new Intl.NumberFormat(locale).format(number);

}


function toEnglishDigits(value) {

    const persian = "۰۱۲۳۴۵۶۷۸۹";

    const arabic = "٠١٢٣٤٥٦٧٨٩";

    return String(value)

        .replace(/[۰-۹]/g, digit =>

            persian.indexOf(digit)

        )

        .replace(/[٠-٩]/g, digit =>

            arabic.indexOf(digit)

        );

}


function clamp(value, min, max) {

    return Math.min(

        Math.max(value, min),

        max

    );

}


function randomNumber(min, max) {

    return Math.floor(

        Math.random() * (max - min + 1)

    ) + min;

}


/* =====================================================
   5. FILE SIZE UTILITIES
===================================================== */

function formatBytes(bytes, decimals = 2) {

    if (!Number.isFinite(bytes) || bytes < 0) {

        return "0 Bytes";

    }

    if (bytes === 0) {

        return "0 Bytes";

    }

    const units = [

        "Bytes",

        "KB",

        "MB",

        "GB",

        "TB"

    ];

    const index = Math.min(

        Math.floor(Math.log(bytes) / Math.log(1024)),

        units.length - 1

    );

    return (

        (bytes / Math.pow(1024, index))

            .toFixed(decimals) +

        " " +

        units[index]

    );

}


/* =====================================================
   6. STRING UTILITIES
===================================================== */

function capitalize(value) {

    const text = String(value ?? "");

    if (!text) return "";

    return text.charAt(0).toUpperCase() + text.slice(1);

}


function truncate(value, maxLength = 100) {

    const text = String(value ?? "");

    if (text.length <= maxLength) {

        return text;

    }

    return text.slice(0, maxLength) + "...";

}


function slugify(value) {

    return String(value ?? "")

        .trim()

        .toLowerCase()

        .replace(/[^\p{L}\p{N}]+/gu, "-")

        .replace(/^-|-$/g, "");

}


function escapeHTML(value) {

    return String(value ?? "")

        .replace(/&/g, "&amp;")

        .replace(/</g, "&lt;")

        .replace(/>/g, "&gt;")

        .replace(/"/g, "&quot;")

        .replace(/'/g, "&#039;");

}


function normalizeText(value) {

    return String(value ?? "")

        .trim()

        .replace(/\s+/g, " ")

        .normalize("NFC");

}


/* =====================================================
   7. DEEP CLONE
===================================================== */

function deepClone(value) {

    if (typeof structuredClone === "function") {

        return structuredClone(value);

    }

    return JSON.parse(JSON.stringify(value));

}


/* =====================================================
   8. OBJECT UTILITIES
===================================================== */

function isObject(value) {

    return (

        value !== null &&

        typeof value === "object" &&

        !Array.isArray(value)

    );

}


function isEmpty(value) {

    if (value === null || value === undefined) {

        return true;

    }

    if (typeof value === "string" || Array.isArray(value)) {

        return value.length === 0;

    }

    if (isObject(value)) {

        return Object.keys(value).length === 0;

    }

    return false;

}


function deepEqual(a, b) {

    if (Object.is(a, b)) {

        return true;

    }

    if (

        typeof a !== typeof b ||

        a === null ||

        b === null

    ) {

        return false;

    }

    if (a instanceof Date && b instanceof Date) {

        return a.getTime() === b.getTime();

    }

    if (Array.isArray(a) && Array.isArray(b)) {

        return (

            a.length === b.length &&

            a.every((value, index) =>

                deepEqual(value, b[index])

            )

        );

    }

    if (isObject(a) && isObject(b)) {

        const keysA = Object.keys(a);

        const keysB = Object.keys(b);

        return (

            keysA.length === keysB.length &&

            keysA.every(key =>

                Object.hasOwn(b, key) &&

                deepEqual(a[key], b[key])

            )

        );

    }

    return false;

}


/* =====================================================
   9. ARRAY UTILITIES
===================================================== */

function uniqueArray(array) {

    return [...new Set(array)];

}


function sortBy(array, key, direction = "asc") {

    return [...array].sort((a, b) => {

        const valueA = a[key];

        const valueB = b[key];

        if (valueA < valueB) {

            return direction === "asc" ? -1 : 1;

        }

        if (valueA > valueB) {

            return direction === "asc" ? 1 : -1;

        }

        return 0;

    });

}


function groupBy(array, key) {

    return array.reduce((groups, item) => {

        const value = item[key];

        (groups[value] ??= []).push(item);

        return groups;

    }, {});

}


function searchArray(array, query, fields = []) {

    const searchTerm = normalizeText(query)

        .toLocaleLowerCase();

    if (!searchTerm) {

        return [...array];

    }

    return array.filter(item => {

        const values = fields.length

            ? fields.map(field => item[field])

            : Object.values(item);

        return values.some(value =>

            String(value ?? "")

                .toLocaleLowerCase()

                .includes(searchTerm)

        );

    });

}


/* =====================================================
   10. DEBOUNCE
===================================================== */

function debounce(callback, delay = 300) {

    let timer;

    return function (...args) {

        clearTimeout(timer);

        timer = setTimeout(() => {

            callback.apply(this, args);

        }, delay);

    };

}


/* =====================================================
   11. THROTTLE
===================================================== */

function throttle(callback, delay = 300) {

    let lastExecution = 0;

    return function (...args) {

        const currentTime = Date.now();

        if (currentTime - lastExecution < delay) {

            return;

        }

        lastExecution = currentTime;

        return callback.apply(this, args);

    };

}


/* =====================================================
   12. DELAY
===================================================== */

function delay(milliseconds = 1000) {

    return new Promise(resolve => {

        setTimeout(resolve, milliseconds);

    });

}


/* =====================================================
   13. LOCAL STORAGE
===================================================== */

const Storage = {

    set(key, value) {

        try {

            localStorage.setItem(

                UTILS_CONFIG.storagePrefix + key,

                JSON.stringify(value)

            );

            return true;

        } catch (error) {

            console.error("Storage Error:", error);

            return false;

        }

    },


    get(key, defaultValue = null) {

        try {

            const value = localStorage.getItem(

                UTILS_CONFIG.storagePrefix + key

            );

            return value === null

                ? defaultValue

                : JSON.parse(value);

        } catch {

            return defaultValue;

        }

    },


    remove(key) {

        localStorage.removeItem(

            UTILS_CONFIG.storagePrefix + key

        );

    },


    clear() {

        const keys = Object.keys(localStorage);

        keys.forEach(key => {

            if (key.startsWith(UTILS_CONFIG.storagePrefix)) {

                localStorage.removeItem(key);

            }

        });

    },


    exists(key) {

        return localStorage.getItem(

            UTILS_CONFIG.storagePrefix + key

        ) !== null;

    }

};


/* =====================================================
   14. CLIPBOARD
===================================================== */

async function copyToClipboard(text) {

    try {

        if (navigator.clipboard && window.isSecureContext) {

            await navigator.clipboard.writeText(

                String(text)

            );

            return true;

        }

        const textarea = document.createElement("textarea");

        textarea.value = String(text);

        textarea.style.position = "fixed";

        textarea.style.opacity = "0";

        document.body.appendChild(textarea);

        textarea.select();

        const result = document.execCommand("copy");

        textarea.remove();

        return result;

    } catch (error) {

        console.error("Clipboard Error:", error);

        return false;

    }

}


/* =====================================================
   15. DOWNLOAD FILE
===================================================== */

function downloadFile(

    content,

    filename,

    mimeType = "text/plain;charset=utf-8"

) {

    const blob = content instanceof Blob

        ? content

        : new Blob([content], {

            type: mimeType

        });

    const url = URL.createObjectURL(blob);

    const anchor = document.createElement("a");

    anchor.href = url;

    anchor.download = filename;

    document.body.appendChild(anchor);

    anchor.click();

    anchor.remove();

    setTimeout(() => {

        URL.revokeObjectURL(url);

    }, 1000);

}


/* =====================================================
   16. JSON UTILITIES
===================================================== */

function parseJSON(text) {

    try {

        return {

            success: true,

            data: JSON.parse(text),

            error: null

        };

    } catch (error) {

        return {

            success: false,

            data: null,

            error: error.message

        };

    }

}


function stringifyJSON(data, pretty = true) {

    return JSON.stringify(

        data,

        null,

        pretty ? 4 : 0

    );

}


/* =====================================================
   17. FILE READER
===================================================== */

function readFile(file) {

    return new Promise((resolve, reject) => {

        if (!(file instanceof File)) {

            reject(new Error("Invalid file."));

            return;

        }

        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);

        reader.onerror = () => reject(reader.error);

        reader.readAsText(file);

    });

}


function readFileAsDataURL(file) {

    return new Promise((resolve, reject) => {

        if (!(file instanceof Blob)) {

            reject(new Error("Invalid file."));

            return;

        }

        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);

        reader.onerror = () => reject(reader.error);

        reader.readAsDataURL(file);

    });

}


/* =====================================================
   18. FILE VALIDATION
===================================================== */

function validateFile(file, options = {}) {

    const maxSize = options.maxSize ??

        UTILS_CONFIG.maxFileSize;

    const allowedTypes = options.allowedTypes ??

        UTILS_CONFIG.supportedFileTypes;

    const errors = [];

    if (!(file instanceof File)) {

        return {

            valid: false,

            errors: ["فایل معتبر نیست."]

        };

    }

    if (file.size > maxSize) {

        errors.push("حجم فایل بیش از حد مجاز است.");

    }

    if (

        allowedTypes.length &&

        !allowedTypes.includes(file.type)

    ) {

        errors.push("نوع فایل پشتیبانی نمی‌شود.");

    }

    return {

        valid: errors.length === 0,

        errors

    };

}


/* =====================================================
   19. VALIDATION
===================================================== */

function validateRequired(value) {

    return (

        value !== null &&

        value !== undefined &&

        String(value).trim() !== ""

    );

}


function validateEmail(email) {

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(

        String(email)

    );

}


function validateURL(value) {

    try {

        new URL(value);

        return true;

    } catch {

        return false;

    }

}


function validateUUID(value) {

    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(

        String(value)

    );

}


/* =====================================================
   20. DOM UTILITIES
===================================================== */

function $(selector, parent = document) {

    return parent.querySelector(selector);

}


function $$(selector, parent = document) {

    return [...parent.querySelectorAll(selector)];

}


function createElement(tag, attributes = {}, children = []) {

    const element = document.createElement(tag);

    Object.entries(attributes).forEach(([key, value]) => {

        if (key === "className") {

            element.className = value;

        } else if (key === "textContent") {

            element.textContent = value;

        } else if (key.startsWith("on") && typeof value === "function") {

            element.addEventListener(

                key.slice(2).toLowerCase(),

                value

            );

        } else {

            element.setAttribute(key, value);

        }

    });

    children.forEach(child => {

        element.append(

            child instanceof Node

                ? child

                : document.createTextNode(String(child))

        );

    });

    return element;

}


/* =====================================================
   21. ERROR UTILITIES
===================================================== */

function createError(message, code = "APP_ERROR") {

    const error = new Error(message);

    error.code = code;

    return error;

}


function logError(error, context = "") {

    console.error(

        `[${UTILS_CONFIG.appName}]`,

        context,

        error

    );

}


/* =====================================================
   22. ENVIRONMENT UTILITIES
===================================================== */

function isOnline() {

    return navigator.onLine;

}


function isMobile() {

    return window.matchMedia(

        "(max-width: 768px)"

    ).matches;

}


function getBrowserInfo() {

    return {

        language: navigator.language,

        platform: navigator.platform,

        userAgent: navigator.userAgent,

        online: navigator.onLine,

        mobile: isMobile()

    };

}


/* =====================================================
   23. EVENT UTILITIES
===================================================== */

function emit(eventName, detail = {}) {

    document.dispatchEvent(

        new CustomEvent(eventName, {

            detail

        })

    );

}


function on(eventName, callback) {

    document.addEventListener(

        eventName,

        callback

    );

    return () => {

        document.removeEventListener(

            eventName,

            callback

        );

    };

}


/* =====================================================
   24. PUBLIC API
===================================================== */

const Utils = {

    CONFIG: UTILS_CONFIG,

    generateId,

    now,

    timestamp,

    toISOString,

    formatDate,

    formatDateTime,

    getRelativeTime,

    formatNumber,

    toEnglishDigits,

    clamp,

    randomNumber,

    formatBytes,

    capitalize,

    truncate,

    slugify,

    escapeHTML,

    normalizeText,

    deepClone,

    isObject,

    isEmpty,

    deepEqual,

    uniqueArray,

    sortBy,

    groupBy,

    searchArray,

    debounce,

    throttle,

    delay,

    Storage,

    copyToClipboard,

    downloadFile,

    parseJSON,

    stringifyJSON,

    readFile,

    readFileAsDataURL,

    validateFile,

    validateRequired,

    validateEmail,

    validateURL,

    validateUUID,

    $,

    $$,

    createElement,

    createError,

    logError,

    isOnline,

    isMobile,

    getBrowserInfo,

    emit,

    on

};


/* =====================================================
   25. EXPORTS
===================================================== */

export {

    UTILS_CONFIG,

    Storage,

    generateId,

    now,

    timestamp,

    toISOString,

    formatDate,

    formatDateTime,

    getRelativeTime,

    formatNumber,

    toEnglishDigits,

    clamp,

    randomNumber,

    formatBytes,

    capitalize,

    truncate,

    slugify,

    escapeHTML,

    normalizeText,

    deepClone,

    isObject,

    isEmpty,

    deepEqual,

    uniqueArray,

    sortBy,

    groupBy,

    searchArray,

    debounce,

    throttle,

    delay,

    copyToClipboard,

    downloadFile,

    parseJSON,

    stringifyJSON,

    readFile,

    readFileAsDataURL,

    validateFile,

    validateRequired,

    validateEmail,

    validateURL,

    validateUUID,

    $,

    $$,

    createElement,

    createError,

    logError,

    isOnline,

    isMobile,

    getBrowserInfo,

    emit,

    on

};

export default Utils;


/* =====================================================
   END OF UTILITIES.JS
===================================================== */


---

۲. اتصال به app.js

در فایل app.js:

import Utils from "./system/utilities.js";

console.log(Utils.generateId());

console.log(Utils.formatDate(new Date()));

console.log(Utils.formatBytes(1024000));


---

۳. نمونه استفاده در Command Library

import Utils from "../system/utilities.js";

const command = {

    id: Utils.generateId(),

    title: "List Files",

    command: "ls -la",

    environment: "bash",

    createdAt: Utils.toISOString(),

    updatedAt: Utils.toISOString()

};

۴. نمونه استفاده در Learning Projects

import Utils from "../system/utilities.js";

const project = {

    id: Utils.generateId(),

    title: "Video To Persian Text",

    description: "تبدیل ویدئو به متن فارسی",

    createdAt: Utils.toISOString(),

    updatedAt: Utils.toISOString(),

    steps: []

};

۵. نمونه جستجوی دستورات

import Utils from "../system/utilities.js";

const results = Utils.searchArray(

    commands,

    "ffmpeg",

    [

        "title",

        "command",

        "description"

    ]

);

۶. نکته معماری مهم

در این پروژه:

نوع اطلاعات	محل ذخیره

دستورات	IndexedDB
پروژه‌ها	IndexedDB
مراحل پروژه‌ها	IndexedDB
تصاویر	IndexedDB به‌صورت Blob
تنظیمات اصلی	IndexedDB
تنظیمات سبک و موقت	LocalStorage


بنابراین Storage در این فایل صرفاً برای اطلاعات سبک و موقت است و نباید جایگزین دیتابیس اصلی شود.

همچنین برای اطلاعات حساس، نباید از LocalStorage به‌عنوان فضای ذخیره‌سازی امن استفاده کرد.


---

وضعیت تکمیل فایل‌های JavaScript

بخش	فایل	وضعیت

Core	app.js	آماده اولیه
Core	state.js	آماده اولیه
Core	router.js	آماده اولیه
Core	theme.js	آماده اولیه
Database	db.js	آماده اولیه
Database	schema.js	آماده اولیه
Database	migrations.js	آماده اولیه
Commands	commands.js	آماده اولیه
Commands	command-editor.js	آماده اولیه
Commands	command-view.js	آماده اولیه
Commands	categories.js	آماده اولیه
Commands	search.js	آماده اولیه
Projects	projects.js	آماده اولیه
Projects	project-db.js	آماده اولیه
Projects	project-editor.js	آماده اولیه
Projects	project-view.js	آماده اولیه
Projects	project-steps.js	آماده اولیه
Projects	project-media.js	آماده اولیه
Projects	project-diagram.js	آماده اولیه
System	backup.js	آماده اولیه
System	restore.js	آماده اولیه
System	notifications.js	آماده اولیه
System	utilities.js	آماده اولیه


گام بعدی: یکپارچه‌سازی تمام ماژول‌ها، بررسی سازگاری Import و Exportها و آزمایش عملکرد واقعی برنامه.