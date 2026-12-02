/* =====================================================
   TERMINAL COMMANDS V5
   APPLICATION CORE
   File: assets/js/app.js
   Version: 5.0.0
===================================================== */

import { initDatabase } from "./database/db.js";

import { initTheme } from "./theme.js";

import { initRouter } from "./router.js";

import { initCommands } from "./commands/commands.js";

import { initProjects } from "./projects/projects.js";

import { initNotifications } from "./system/notifications.js";

import { initState } from "./state.js";


/* =====================================================
   1. APPLICATION CONFIGURATION
===================================================== */

const APP_CONFIG = {

    name: "Terminal-Commands V5",

    version: "5.0.0",

    database: "TerminalCommandsDB",

    debug: false,

    defaultPage: "dashboard",

    language: "fa",

    direction: "rtl"

};


/* =====================================================
   2. APPLICATION STATE
===================================================== */

const App = {

    initialized: false,

    loading: false,

    currentPage: APP_CONFIG.defaultPage,

    modules: {

        database: false,

        theme: false,

        router: false,

        commands: false,

        projects: false,

        notifications: false

    },

    config: APP_CONFIG

};


/* =====================================================
   3. DOM SELECTORS
===================================================== */

const DOM = {

    app: "#app",

    loading: "#app-loading",

    main: "#main-content",

    sidebar: "#sidebar",

    sidebarToggle: "#sidebar-toggle",

    themeToggle: "#theme-toggle",

    navigation: "[data-page]",

    pageTitle: "#page-title",

    notificationContainer: "#notification-container"

};


/* =====================================================
   4. LOGGER
===================================================== */

const Logger = {

    log(...args) {

        if (APP_CONFIG.debug) {

            console.log("[TCV5]", ...args);

        }

    },

    warn(...args) {

        console.warn("[TCV5 WARNING]", ...args);

    },

    error(...args) {

        console.error("[TCV5 ERROR]", ...args);

    }

};


/* =====================================================
   5. DOM HELPERS
===================================================== */

const DOMHelper = {

    get(selector) {

        return document.querySelector(selector);

    },

    getAll(selector) {

        return document.querySelectorAll(selector);

    },

    exists(selector) {

        return Boolean(this.get(selector));

    },

    show(element) {

        if (typeof element === "string") {

            element = this.get(element);

        }

        if (element) {

            element.hidden = false;

        }

    },

    hide(element) {

        if (typeof element === "string") {

            element = this.get(element);

        }

        if (element) {

            element.hidden = true;

        }

    }

};


/* =====================================================
   6. APPLICATION EVENTS
===================================================== */

const EventBus = {

    events: new Map(),

    on(event, callback) {

        if (!this.events.has(event)) {

            this.events.set(event, []);

        }

        this.events.get(event).push(callback);

    },

    off(event, callback) {

        if (!this.events.has(event)) return;

        this.events.set(

            event,

            this.events.get(event).filter(

                item => item !== callback

            )

        );

    },

    emit(event, data = null) {

        const callbacks = this.events.get(event) || [];

        callbacks.forEach(callback => {

            try {

                callback(data);

            } catch (error) {

                Logger.error("Event error:", error);

            }

        });

    }

};


/* =====================================================
   7. LOADING MANAGER
===================================================== */

const LoadingManager = {

    show(message = "در حال بارگذاری...") {

        const loader = DOMHelper.get(DOM.loading);

        if (!loader) return;

        const text = loader.querySelector("[data-loading-text]");

        if (text) {

            text.textContent = message;

        }

        loader.hidden = false;

        App.loading = true;

    },

    hide() {

        const loader = DOMHelper.get(DOM.loading);

        if (loader) {

            loader.hidden = true;

        }

        App.loading = false;

    }

};


/* =====================================================
   8. ERROR MANAGER
===================================================== */

const ErrorManager = {

    handle(error, context = "Application") {

        Logger.error(context, error);

        EventBus.emit("app:error", {

            context,

            message: error.message,

            timestamp: new Date().toISOString()

        });

        if (App.modules.notifications) {

            try {

                Notifications.error(

                    "خطایی در اجرای برنامه رخ داد."

                );

            } catch {

                // Notification fallback

            }

        }

    }

};


/* =====================================================
   9. NOTIFICATION WRAPPER
===================================================== */

const Notifications = {

    success(message) {

        if (App.modules.notifications) {

            initNotifications.success(message);

        }

    },

    error(message) {

        if (App.modules.notifications) {

            initNotifications.error(message);

        }

    },

    warning(message) {

        if (App.modules.notifications) {

            initNotifications.warning(message);

        }

    },

    info(message) {

        if (App.modules.notifications) {

            initNotifications.info(message);

        }

    }

};


/* =====================================================
   10. ENVIRONMENT DETECTION
===================================================== */

const Environment = {

    isMobile() {

        return window.matchMedia(

            "(max-width: 768px)"

        ).matches;

    },

    isOnline() {

        return navigator.onLine;

    },

    isStandalone() {

        return window.matchMedia(

            "(display-mode: standalone)"

        ).matches;

    },

    isIndexedDBSupported() {

        return "indexedDB" in window;

    },

    isServiceWorkerSupported() {

        return "serviceWorker" in navigator;

    }

};


/* =====================================================
   11. DOCUMENT INITIALIZATION
===================================================== */

function initDocument() {

    document.documentElement.lang = APP_CONFIG.language;

    document.documentElement.dir = APP_CONFIG.direction;

    document.title = APP_CONFIG.name;

    Logger.log("Document initialized");

}


/* =====================================================
   12. DATABASE INITIALIZATION
===================================================== */

async function initializeDatabase() {

    if (!Environment.isIndexedDBSupported()) {

        throw new Error(

            "IndexedDB is not supported by this browser."

        );

    }

    await initDatabase();

    App.modules.database = true;

    Logger.log("Database initialized");

}


/* =====================================================
   13. STATE INITIALIZATION
===================================================== */

function initializeState() {

    initState();

    Logger.log("Application state initialized");

}


/* =====================================================
   14. THEME INITIALIZATION
===================================================== */

function initializeTheme() {

    initTheme();

    App.modules.theme = true;

    Logger.log("Theme initialized");

}


/* =====================================================
   15. ROUTER INITIALIZATION
===================================================== */

function initializeRouter() {

    initRouter();

    App.modules.router = true;

    Logger.log("Router initialized");

}


/* =====================================================
   16. COMMAND MODULE
===================================================== */

async function initializeCommands() {

    await initCommands();

    App.modules.commands = true;

    Logger.log("Command Library initialized");

}


/* =====================================================
   17. PROJECT MODULE
===================================================== */

async function initializeProjects() {

    await initProjects();

    App.modules.projects = true;

    Logger.log("Learning Projects initialized");

}


/* =====================================================
   18. NOTIFICATION INITIALIZATION
===================================================== */

function initializeNotifications() {

    App.modules.notifications = true;

    initNotifications();

    Logger.log("Notifications initialized");

}


/* =====================================================
   19. SIDEBAR MANAGEMENT
===================================================== */

const Sidebar = {

    init() {

        const toggle = DOMHelper.get(DOM.sidebarToggle);

        const sidebar = DOMHelper.get(DOM.sidebar);

        if (!toggle || !sidebar) return;

        toggle.addEventListener("click", () => {

            this.toggle();

        });

        document.addEventListener("click", event => {

            if (!Environment.isMobile()) return;

            if (

                sidebar.contains(event.target) ||

                toggle.contains(event.target)

            ) return;

            this.close();

        });

    },

    toggle() {

        const sidebar = DOMHelper.get(DOM.sidebar);

        if (!sidebar) return;

        sidebar.classList.toggle("open");

        document.body.classList.toggle(

            "sidebar-open",

            sidebar.classList.contains("open")

        );

    },

    close() {

        const sidebar = DOMHelper.get(DOM.sidebar);

        if (!sidebar) return;

        sidebar.classList.remove("open");

        document.body.classList.remove("sidebar-open");

    }

};


/* =====================================================
   20. GLOBAL NAVIGATION
===================================================== */

function initializeNavigation() {

    document.addEventListener("click", event => {

        const link = event.target.closest("[data-page]");

        if (!link) return;

        event.preventDefault();

        const page = link.dataset.page;

        if (!page) return;

        navigateTo(page);

        Sidebar.close();

    });

}


/* =====================================================
   21. PAGE NAVIGATION
===================================================== */

function navigateTo(page) {

    if (!page) return;

    App.currentPage = page;

    EventBus.emit("navigation:change", {

        page,

        previousPage: App.currentPage

    });

    document.querySelectorAll("[data-page]").forEach(item => {

        item.classList.toggle(

            "active",

            item.dataset.page === page

        );

    });

    Logger.log("Navigated to:", page);

}


/* =====================================================
   22. GLOBAL KEYBOARD SHORTCUTS
===================================================== */

function initializeKeyboardShortcuts() {

    document.addEventListener("keydown", event => {

        const isMac = navigator.platform

            .toLowerCase()

            .includes("mac");

        const modifier = isMac

            ? event.metaKey

            : event.ctrlKey;

        if (!modifier) return;

        switch (event.key.toLowerCase()) {

            case "k":

                event.preventDefault();

                EventBus.emit("search:open");

                break;

            case "s":

                event.preventDefault();

                EventBus.emit("app:save");

                break;

            case "1":

                event.preventDefault();

                navigateTo("dashboard");

                break;

            case "2":

                event.preventDefault();

                navigateTo("commands");

                break;

            case "3":

                event.preventDefault();

                navigateTo("projects");

                break;

        }

    });

}


/* =====================================================
   23. NETWORK STATUS
===================================================== */

function initializeNetworkStatus() {

    window.addEventListener("online", () => {

        document.body.classList.remove("offline");

        EventBus.emit("network:online");

        Notifications.success("اتصال اینترنت برقرار شد.");

    });

    window.addEventListener("offline", () => {

        document.body.classList.add("offline");

        EventBus.emit("network:offline");

        Notifications.warning(

            "برنامه در حالت آفلاین قرار گرفت."

        );

    });

    document.body.classList.toggle(

        "offline",

        !Environment.isOnline()

    );

}


/* =====================================================
   24. GLOBAL APP EVENTS
===================================================== */

function initializeGlobalEvents() {

    window.addEventListener("error", event => {

        ErrorManager.handle(

            event.error || new Error(event.message),

            "Window"

        );

    });

    window.addEventListener("unhandledrejection", event => {

        ErrorManager.handle(

            event.reason,

            "Promise"

        );

    });

    document.addEventListener("visibilitychange", () => {

        if (document.visibilityState === "visible") {

            EventBus.emit("app:visible");

        } else {

            EventBus.emit("app:hidden");

        }

    });

}


/* =====================================================
   25. APPLICATION LIFECYCLE
===================================================== */

function initializeLifecycle() {

    window.addEventListener("beforeunload", () => {

        EventBus.emit("app:beforeunload");

    });

}


/* =====================================================
   26. APPLICATION INFORMATION
===================================================== */

function getAppInfo() {

    return {

        name: APP_CONFIG.name,

        version: APP_CONFIG.version,

        currentPage: App.currentPage,

        initialized: App.initialized,

        online: Environment.isOnline(),

        mobile: Environment.isMobile(),

        modules: { ...App.modules }

    };

}


/* =====================================================
   27. APPLICATION INITIALIZATION
===================================================== */

async function initializeApp() {

    if (App.initialized) return;

    try {

        LoadingManager.show("در حال راه‌اندازی برنامه...");

        Logger.log("Starting application...");

        // Step 1: Document

        initDocument();

        // Step 2: State

        initializeState();

        // Step 3: Database

        LoadingManager.show("در حال آماده‌سازی پایگاه داده...");

        await initializeDatabase();

        // Step 4: Theme

        initializeTheme();

        // Step 5: Notifications

        initializeNotifications();

        // Step 6: Router

        initializeRouter();

        // Step 7: Commands

        LoadingManager.show("در حال بارگذاری کتابخانه دستورات...");

        await initializeCommands();

        // Step 8: Projects

        LoadingManager.show("در حال بارگذاری پروژه‌های آموزشی...");

        await initializeProjects();

        // Step 9: Interface

        Sidebar.init();

        initializeNavigation();

        initializeKeyboardShortcuts();

        initializeNetworkStatus();

        initializeGlobalEvents();

        initializeLifecycle();

        // Complete

        App.initialized = true;

        LoadingManager.hide();

        EventBus.emit("app:ready", getAppInfo());

        Logger.log("Application successfully initialized.");

    } catch (error) {

        LoadingManager.hide();

        ErrorManager.handle(error, "Initialization");

        showFatalError(error);

    }

}


/* =====================================================
   28. FATAL ERROR SCREEN
===================================================== */

function showFatalError(error) {

    const main = DOMHelper.get(DOM.main);

    if (!main) return;

    main.innerHTML = `

        <section class="error-state">

            <div class="error-icon">

                ⚠️

            </div>

            <h2>

                خطا در راه‌اندازی برنامه

            </h2>

            <p>

                متأسفانه برنامه نتوانست به‌درستی اجرا شود.

            </p>

            <button

                type="button"

                class="btn btn-primary"

                id="retry-app"

            >

                تلاش مجدد

            </button>

            <details>

                <summary>

                    جزئیات خطا

                </summary>

                <pre></pre>

            </details>

        </section>

    `;

    const details = main.querySelector("pre");

    if (details) {

        details.textContent = error.message || String(error);

    }

    const retry = DOMHelper.get("#retry-app");

    retry?.addEventListener("click", () => {

        window.location.reload();

    });

}


/* =====================================================
   29. PUBLIC APPLICATION API
===================================================== */

window.TerminalCommands = {

    App,

    EventBus,

    Logger,

    DOMHelper,

    Notifications,

    LoadingManager,

    Environment,

    navigateTo,

    getAppInfo,

    initializeApp

};


/* =====================================================
   30. START APPLICATION
===================================================== */

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        initializeApp,

        { once: true }

    );

} else {

    initializeApp();

}


/* =====================================================
   END OF APP.JS
===================================================== */
