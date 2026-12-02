در معماری Terminal-Commands V5 نام فایل طبق ساختار README، برابر notifications.js است (نه notification.js).

این ماژول مسئول مدیریت تمام پیام‌های اطلاع‌رسانی برنامه است.

مسیر فایل:

Terminal-Commands-V5/assets/js/system/notifications.js

امکانات

پیام موفقیت (Success)

پیام خطا (Error)

پیام هشدار (Warning)

پیام اطلاع‌رسانی (Info)

پیام‌های خودکار با قابلیت بسته‌شدن

نوار پیشرفت زمان نمایش

صف نمایش اعلان‌ها

جلوگیری از نمایش بیش‌ازحد پیام‌ها

پشتیبانی از RTL و زبان فارسی

پشتیبانی از تم روشن و تاریک

پشتیبانی از موبایل و دسکتاپ

اتصال به رویدادهای برنامه

مدیریت خطاهای JavaScript

قابلیت نمایش اعلان دائمی

قابلیت حذف تمام اعلان‌ها


کد کامل notifications.js

/* =====================================================
   TERMINAL-COMMANDS V5
   NOTIFICATIONS MANAGER

   File:
   assets/js/system/notifications.js

   Version: 5.0.0

   Description:
   Centralized Notification System
===================================================== */


/* =====================================================
   1. CONFIGURATION
===================================================== */

const NOTIFICATION_CONFIG = {

    duration: 4000,

    maxVisible: 5,

    position: "top-left",

    rtl: true,

    pauseOnHover: true,

    progressBar: true,

    closeButton: true,

    newestOnTop: true,

    animationDuration: 250,

    preventDuplicates: true

};


/* =====================================================
   2. NOTIFICATION TYPES
===================================================== */

const TYPES = {

    SUCCESS: "success",

    ERROR: "error",

    WARNING: "warning",

    INFO: "info"

};


const TYPE_ICONS = {

    success: "✓",

    error: "✕",

    warning: "⚠",

    info: "ⓘ"

};


const TYPE_TITLES = {

    success: "موفقیت",

    error: "خطا",

    warning: "هشدار",

    info: "اطلاع‌رسانی"

};


/* =====================================================
   3. STATE
===================================================== */

const NotificationState = {

    notifications: [],

    queue: [],

    container: null,

    initialized: false,

    nextId: 1

};


/* =====================================================
   4. UTILITIES
===================================================== */

function generateId() {

    return `notification-${Date.now()}-${NotificationState.nextId++}`;

}


function escapeHTML(value) {

    return String(value)

        .replace(/&/g, "&amp;")

        .replace(/</g, "&lt;")

        .replace(/>/g, "&gt;")

        .replace(/"/g, "&quot;")

        .replace(/'/g, "&#039;");

}


function emit(eventName, detail = {}) {

    document.dispatchEvent(

        new CustomEvent(eventName, {

            detail

        })

    );

}


/* =====================================================
   5. CREATE CONTAINER
===================================================== */

function createContainer() {

    let container = document.getElementById(

        "notificationContainer"

    );

    if (container) {

        NotificationState.container = container;

        return container;

    }

    container = document.createElement("div");

    container.id = "notificationContainer";

    container.className = "notification-container";

    container.setAttribute("dir", "rtl");

    container.setAttribute("aria-live", "polite");

    container.setAttribute("aria-relevant", "additions");

    container.setAttribute("aria-atomic", "false");

    document.body.appendChild(container);

    NotificationState.container = container;

    return container;

}


/* =====================================================
   6. CREATE NOTIFICATION ELEMENT
===================================================== */

function createNotificationElement(notification) {

    const element = document.createElement("article");

    element.className =

        `notification notification-${notification.type}`;

    element.dataset.id = notification.id;

    element.setAttribute("role",

        notification.type === "error"

            ? "alert"

            : "status"

    );

    const icon = document.createElement("span");

    icon.className = "notification-icon";

    icon.setAttribute("aria-hidden", "true");

    icon.textContent = TYPE_ICONS[notification.type];


    const content = document.createElement("div");

    content.className = "notification-content";


    const title = document.createElement("strong");

    title.className = "notification-title";

    title.textContent = notification.title;


    const message = document.createElement("p");

    message.className = "notification-message";

    message.textContent = notification.message;


    content.append(title, message);


    element.append(icon, content);


    if (notification.closable) {

        const closeButton = document.createElement("button");

        closeButton.type = "button";

        closeButton.className = "notification-close";

        closeButton.setAttribute("aria-label", "بستن اعلان");

        closeButton.textContent = "×";

        closeButton.addEventListener("click", () => {

            dismiss(notification.id);

        });

        element.appendChild(closeButton);

    }


    if (notification.duration > 0) {

        const progress = document.createElement("div");

        progress.className = "notification-progress";

        const bar = document.createElement("span");

        progress.appendChild(bar);

        element.appendChild(progress);

        notification.progressBar = bar;

    }

    return element;

}


/* =====================================================
   7. ADD NOTIFICATION
===================================================== */

function show(message, type = "info", options = {}) {

    if (!NotificationState.initialized) {

        init();

    }

    if (!Object.values(TYPES).includes(type)) {

        type = "info";

    }

    const normalizedMessage = String(message ?? "");

    if (!normalizedMessage.trim()) {

        return null;

    }

    const notification = {

        id: generateId(),

        type,

        title: options.title || TYPE_TITLES[type],

        message: normalizedMessage,

        duration: options.duration ?? NOTIFICATION_CONFIG.duration,

        closable: options.closable ?? NOTIFICATION_CONFIG.closeButton,

        persistent: options.persistent ?? false,

        createdAt: Date.now(),

        timer: null,

        remaining: null,

        startedAt: null,

        element: null,

        progressBar: null

    };


    if (NOTIFICATION_CONFIG.preventDuplicates) {

        const duplicate = [

            ...NotificationState.notifications,

            ...NotificationState.queue

        ].find(item =>

            item.type === type &&

            item.message === normalizedMessage

        );

        if (duplicate) {

            return duplicate.id;

        }

    }


    if (

        NotificationState.notifications.length >=

        NOTIFICATION_CONFIG.maxVisible

    ) {

        NotificationState.queue.push(notification);

        emit("notification:queued", notification);

        return notification.id;

    }


    display(notification);

    return notification.id;

}


/* =====================================================
   8. DISPLAY NOTIFICATION
===================================================== */

function display(notification) {

    const container = NotificationState.container;

    notification.element = createNotificationElement(notification);

    if (NOTIFICATION_CONFIG.newestOnTop) {

        container.prepend(notification.element);

    } else {

        container.appendChild(notification.element);

    }

    NotificationState.notifications.push(notification);

    requestAnimationFrame(() => {

        notification.element.classList.add("show");

    });

    if (notification.duration > 0 && !notification.persistent) {

        startTimer(notification);

    }

    emit("notification:shown", {

        id: notification.id,

        type: notification.type,

        message: notification.message

    });

}


/* =====================================================
   9. START TIMER
===================================================== */

function startTimer(notification) {

    if (!notification.element) return;

    clearTimeout(notification.timer);

    notification.startedAt = Date.now();

    notification.remaining ??= notification.duration;

    notification.timer = setTimeout(() => {

        dismiss(notification.id);

    }, notification.remaining);

    if (notification.progressBar) {

        notification.progressBar.style.transition = "none";

        notification.progressBar.style.transform = "scaleX(1)";

        requestAnimationFrame(() => {

            notification.progressBar.style.transition =

                `transform ${notification.remaining}ms linear`;

            notification.progressBar.style.transform = "scaleX(0)";

        });

    }

}


/* =====================================================
   10. PAUSE TIMER
===================================================== */

function pauseTimer(notification) {

    if (!notification.timer) return;

    clearTimeout(notification.timer);

    notification.timer = null;

    const elapsed = Date.now() - notification.startedAt;

    notification.remaining = Math.max(

        0,

        notification.remaining - elapsed

    );

    if (notification.progressBar) {

        const percentage = notification.duration > 0

            ? notification.remaining / notification.duration

            : 1;

        notification.progressBar.style.transition = "none";

        notification.progressBar.style.transform =

            `scaleX(${percentage})`;

    }

}


/* =====================================================
   11. DISMISS NOTIFICATION
===================================================== */

function dismiss(id) {

    const index = NotificationState.notifications.findIndex(

        item => item.id === id

    );

    if (index === -1) return false;

    const notification = NotificationState.notifications[index];

    clearTimeout(notification.timer);

    notification.element.classList.remove("show");

    notification.element.classList.add("hide");

    setTimeout(() => {

        notification.element?.remove();

        NotificationState.notifications =

            NotificationState.notifications.filter(

                item => item.id !== id

            );

        emit("notification:dismissed", {

            id

        });

        processQueue();

    }, NOTIFICATION_CONFIG.animationDuration);

    return true;

}


/* =====================================================
   12. PROCESS QUEUE
===================================================== */

function processQueue() {

    while (

        NotificationState.queue.length > 0 &&

        NotificationState.notifications.length <

        NOTIFICATION_CONFIG.maxVisible

    ) {

        const notification =

            NotificationState.queue.shift();

        display(notification);

    }

}


/* =====================================================
   13. PAUSE ON HOVER
===================================================== */

function bindHoverEvents(notification) {

    if (!NOTIFICATION_CONFIG.pauseOnHover) return;

    notification.element.addEventListener("mouseenter", () => {

        pauseTimer(notification);

    });

    notification.element.addEventListener("mouseleave", () => {

        if (

            notification.remaining > 0 &&

            !notification.persistent

        ) {

            startTimer(notification);

        }

    });

}


/* =====================================================
   14. OVERRIDE DISPLAY
===================================================== */

const originalDisplay = display;

function displayWithHover(notification) {

    originalDisplay(notification);

    bindHoverEvents(notification);

}


/* =====================================================
   15. PUBLIC NOTIFICATION METHODS
===================================================== */

function success(message, options = {}) {

    return show(message, "success", options);

}


function error(message, options = {}) {

    return show(message, "error", options);

}


function warning(message, options = {}) {

    return show(message, "warning", options);

}


function info(message, options = {}) {

    return show(message, "info", options);

}


/* =====================================================
   16. CLEAR ALL NOTIFICATIONS
===================================================== */

function clearAll() {

    [...NotificationState.notifications].forEach(

        notification => {

            clearTimeout(notification.timer);

            notification.element?.remove();

        }

    );

    NotificationState.notifications = [];

    NotificationState.queue = [];

    emit("notification:cleared");

}


/* =====================================================
   17. UPDATE NOTIFICATION
===================================================== */

function update(id, options = {}) {

    const notification =

        NotificationState.notifications.find(

            item => item.id === id

        );

    if (!notification) return false;

    if (options.message !== undefined) {

        notification.message = String(options.message);

        const message = notification.element.querySelector(

            ".notification-message"

        );

        message.textContent = notification.message;

    }

    if (options.title !== undefined) {

        notification.title = String(options.title);

        notification.element.querySelector(

            ".notification-title"

        ).textContent = notification.title;

    }

    if (options.type && TYPES[options.type.toUpperCase()]) {

        notification.type = options.type;

        notification.element.className =

            `notification notification-${options.type} show`;

    }

    return true;

}


/* =====================================================
   18. PERSISTENT NOTIFICATION
===================================================== */

function persistent(message, type = "info", options = {}) {

    return show(message, type, {

        ...options,

        persistent: true,

        duration: 0

    });

}


/* =====================================================
   19. NOTIFICATION EVENTS
===================================================== */

function bindGlobalEvents() {

    document.addEventListener(

        "app:notification",

        event => {

            const detail = event.detail || {};

            show(

                detail.message,

                detail.type || "info",

                detail.options || {}

            );

        }

    );

    window.addEventListener("unhandledrejection", event => {

        console.error(

            "[Terminal Commands V5]",

            event.reason

        );

    });

}


/* =====================================================
   20. INITIALIZATION
===================================================== */

function init(options = {}) {

    if (NotificationState.initialized) {

        return NotificationManager;

    }

    Object.assign(

        NOTIFICATION_CONFIG,

        options

    );

    createContainer();

    bindGlobalEvents();

    NotificationState.initialized = true;

    return NotificationManager;

}


/* =====================================================
   21. GET NOTIFICATION
===================================================== */

function get(id) {

    return NotificationState.notifications.find(

        item => item.id === id

    ) || NotificationState.queue.find(

        item => item.id === id

    ) || null;

}


/* =====================================================
   22. GET ALL
===================================================== */

function getAll() {

    return NotificationState.notifications.map(item => ({

        id: item.id,

        type: item.type,

        title: item.title,

        message: item.message,

        createdAt: item.createdAt

    }));

}


/* =====================================================
   23. GET STATUS
===================================================== */

function getStatus() {

    return {

        initialized: NotificationState.initialized,

        visible: NotificationState.notifications.length,

        queued: NotificationState.queue.length,

        maxVisible: NOTIFICATION_CONFIG.maxVisible

    };

}


/* =====================================================
   24. PUBLIC API
===================================================== */

const NotificationManager = {

    init,

    show,

    success,

    error,

    warning,

    info,

    persistent,

    dismiss,

    update,

    clearAll,

    get,

    getAll,

    getStatus,

    TYPES,

    CONFIG: NOTIFICATION_CONFIG

};


/* =====================================================
   25. EXPORTS
===================================================== */

export {

    NOTIFICATION_CONFIG,

    NotificationState,

    NotificationManager,

    init,

    show,

    success,

    error,

    warning,

    info,

    persistent,

    dismiss,

    update,

    clearAll,

    get,

    getAll,

    getStatus

};

export default NotificationManager;


/* =====================================================
   END OF NOTIFICATIONS.JS
===================================================== */


---

۲. اتصال به app.js

در ابتدای app.js:

import NotificationManager from "./system/notifications.js";

NotificationManager.init();

۳. استفاده در سایر ماژول‌ها

نمایش پیام موفقیت:

import { success } from "../system/notifications.js";

success("دستور با موفقیت ذخیره شد.");

نمایش خطا:

import { error } from "../system/notifications.js";

error("ذخیره اطلاعات با خطا مواجه شد.");

نمایش هشدار:

import { warning } from "../system/notifications.js";

warning("این دستور قبلاً ثبت شده است.");

نمایش پیام دائمی:

import NotificationManager from "../system/notifications.js";

const id = NotificationManager.persistent(

    "در حال پردازش اطلاعات...",

    "info"

);

بستن پیام:

NotificationManager.dismiss(id);

۴. اتصال به backup.js و restore.js

در این دو فایل، تابع notify قبلی را می‌توان با این روش جایگزین کرد:

import NotificationManager from "./notifications.js";

function notify(message, type = "info") {

    NotificationManager.show(message, type);

}

۵. کلاس‌های CSS موردنیاز

این کلاس‌ها را در فایل components.css یا فایل CSS اختصاصی اعلان‌ها قرار بده:

/* Notification System */

.notification-container {
    position: fixed;
    top: 20px;
    left: 20px;
    z-index: 99999;
    width: min(360px, calc(100vw - 40px));
    display: flex;
    flex-direction: column;
    gap: 12px;
    pointer-events: none;
}

.notification {
    position: relative;
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 16px;
    background: var(--surface, #fff);
    color: var(--text, #222);
    border: 1px solid var(--border, #ddd);
    border-radius: 12px;
    box-shadow: 0 5px 25px rgba(0,0,0,.12);
    opacity: 0;
    transform: translateX(-20px);
    transition: opacity .25s, transform .25s;
    overflow: hidden;
    pointer-events: auto;
}

.notification.show {
    opacity: 1;
    transform: translateX(0);
}

.notification.hide {
    opacity: 0;
    transform: translateX(-20px);
}

.notification-icon {
    font-size: 20px;
    font-weight: bold;
}

.notification-content {
    flex: 1;
    min-width: 0;
}

.notification-title {
    display: block;
    margin-bottom: 5px;
}

.notification-message {
    margin: 0;
    font-size: 13px;
    line-height: 1.7;
    overflow-wrap: anywhere;
}

.notification-success {
    border-right: 4px solid #16a34a;
}

.notification-error {
    border-right: 4px solid #dc2626;
}

.notification-warning {
    border-right: 4px solid #eab308;
}

.notification-info {
    border-right: 4px solid #2563eb;
}

.notification-close {
    border: 0;
    background: transparent;
    color: inherit;
    font-size: 22px;
    cursor: pointer;
}

.notification-progress {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: rgba(128,128,128,.15);
}

.notification-progress span {
    display: block;
    width: 100%;
    height: 100%;
    background: currentColor;
    transform-origin: left;
}

@media (max-width: 600px) {
    .notification-container {
        top: 10px;
        left: 10px;
        right: 10px;
        width: auto;
    }
}


---

۶. وضعیت توسعه

فایل	وضعیت

backup.js	آماده اولیه
restore.js	آماده اولیه
notifications.js	آماده اولیه
utilities.js	در انتظار پیاده‌سازی


نکته فنی: در نسخه نهایی باید اتصال اعلان‌ها به رویدادهای سراسری فقط یک‌بار انجام شود. همچنین مدیریت صف و حذف اعلان‌ها باید در برابر عملیات هم‌زمان مقاوم باشد.

فایل بعدی

Terminal-Commands-V5/assets/js/system/utilities.js

این فایل ابزارهای عمومی موردنیاز تمام ماژول‌های برنامه را فراهم می‌کند.