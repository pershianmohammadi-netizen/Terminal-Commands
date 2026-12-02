/* =====================================================
   TERMINAL COMMANDS V5
   APPLICATION ROUTER
   File: assets/js/router.js
   Version: 5.0.0
===================================================== */

import { StateManager } from "./state.js";


/* =====================================================
   1. ROUTER CONFIGURATION
===================================================== */

const ROUTER_CONFIG = {

    defaultRoute: "dashboard",

    notFoundRoute: "not-found",

    hashMode: true,

    scrollToTop: true,

    updateTitle: true,

    confirmNavigation: false

};


/* =====================================================
   2. ROUTE DEFINITIONS
===================================================== */

const ROUTES = {

    dashboard: {

        id: "dashboard",

        title: "داشبورد",

        description: "نمای کلی برنامه",

        icon: "dashboard",

        element: "#page-dashboard",

        section: "main"

    },

    commands: {

        id: "commands",

        title: "کتابخانه دستورات",

        description: "مدیریت دستورات ترمینال",

        icon: "terminal",

        element: "#page-commands",

        section: "commands"

    },

    commandAdd: {

        id: "command-add",

        title: "افزودن دستور",

        description: "ثبت دستور جدید",

        icon: "plus",

        element: "#page-command-editor",

        section: "commands"

    },

    commandDetails: {

        id: "command-details",

        title: "جزئیات دستور",

        description: "مشاهده اطلاعات دستور",

        icon: "info",

        element: "#page-command-details",

        section: "commands"

    },

    projects: {

        id: "projects",

        title: "پروژه‌های آموزشی",

        description: "مدیریت پروژه‌های آموزشی",

        icon: "folder",

        element: "#page-projects",

        section: "projects"

    },

    projectAdd: {

        id: "project-add",

        title: "ایجاد پروژه",

        description: "ثبت پروژه آموزشی جدید",

        icon: "plus",

        element: "#page-project-editor",

        section: "projects"

    },

    projectDetails: {

        id: "project-details",

        title: "جزئیات پروژه",

        description: "مشاهده مستندات پروژه",

        icon: "book",

        element: "#page-project-details",

        section: "projects"

    },

    settings: {

        id: "settings",

        title: "تنظیمات",

        description: "تنظیمات برنامه",

        icon: "settings",

        element: "#page-settings",

        section: "system"

    },

    backup: {

        id: "backup",

        title: "پشتیبان‌گیری",

        description: "تهیه نسخه پشتیبان و بازیابی",

        icon: "database",

        element: "#page-backup",

        section: "system"

    },

    notFound: {

        id: "not-found",

        title: "صفحه پیدا نشد",

        description: "صفحه موردنظر وجود ندارد",

        icon: "alert",

        element: "#page-not-found",

        section: "system"

    }

};


/* =====================================================
   3. ROUTER STATE
===================================================== */

const RouterState = {

    currentRoute: null,

    previousRoute: null,

    params: {},

    history: [],

    initialized: false,

    navigating: false

};


/* =====================================================
   4. ROUTER EVENTS
===================================================== */

const RouterEvents = {

    listeners: new Map(),

    on(event, callback) {

        if (!this.listeners.has(event)) {

            this.listeners.set(event, new Set());

        }

        this.listeners.get(event).add(callback);

        return () => this.off(event, callback);

    },

    off(event, callback) {

        this.listeners.get(event)?.delete(callback);

    },

    emit(event, data = {}) {

        const callbacks = this.listeners.get(event);

        if (!callbacks) return;

        callbacks.forEach(callback => {

            try {

                callback(data);

            } catch (error) {

                console.error("[TCV5 Router]", error);

            }

        });

    }

};


/* =====================================================
   5. ROUTE HELPERS
===================================================== */

function getRoute(routeId) {

    return Object.values(ROUTES).find(

        route => route.id === routeId

    );

}


function routeExists(routeId) {

    return Boolean(getRoute(routeId));

}


function getCurrentRoute() {

    return RouterState.currentRoute;

}


function getPreviousRoute() {

    return RouterState.previousRoute;

}


function getRouteList() {

    return Object.values(ROUTES);

}


/* =====================================================
   6. URL MANAGEMENT
===================================================== */

const URLManager = {

    getRouteFromURL() {

        if (ROUTER_CONFIG.hashMode) {

            const hash = window.location.hash;

            return hash.replace(/^#\/?/, "") || ROUTER_CONFIG.defaultRoute;

        }

        const path = window.location.pathname;

        return path.split("/").filter(Boolean).pop()

            || ROUTER_CONFIG.defaultRoute;

    },

    updateURL(routeId, replace = false) {

        if (!ROUTER_CONFIG.hashMode) return;

        const url = `#/${routeId}`;

        if (replace) {

            history.replaceState(

                { route: routeId },

                "",

                url

            );

        } else {

            history.pushState(

                { route: routeId },

                "",

                url

            );

        }

    }

};


/* =====================================================
   7. PAGE VISIBILITY
===================================================== */

const PageManager = {

    hideAll() {

        document.querySelectorAll("[data-route-page]").forEach(page => {

            page.hidden = true;

            page.classList.remove("active");

        });

    },

    show(route) {

        if (!route) return false;

        const page = document.querySelector(route.element);

        if (!page) {

            console.warn(

                `[TCV5 Router] Page element not found: ${route.element}`

            );

            return false;

        }

        this.hideAll();

        page.hidden = false;

        page.classList.add("active");

        return true;

    },

    updateTitle(route) {

        if (!ROUTER_CONFIG.updateTitle) return;

        document.title = `${route.title} | Terminal-Commands V5`;

        const titleElement = document.querySelector("#page-title");

        if (titleElement) {

            titleElement.textContent = route.title;

        }

    },

    scrollTop() {

        if (!ROUTER_CONFIG.scrollToTop) return;

        window.scrollTo({

            top: 0,

            behavior: "smooth"

        });

    }

};


/* =====================================================
   8. NAVIGATION MENU
===================================================== */

const NavigationManager = {

    updateActive(routeId) {

        document.querySelectorAll("[data-page]").forEach(item => {

            const active = item.dataset.page === routeId;

            item.classList.toggle("active", active);

            if (active) {

                item.setAttribute("aria-current", "page");

            } else {

                item.removeAttribute("aria-current");

            }

        });

    }

};


/* =====================================================
   9. ROUTE HISTORY
===================================================== */

const HistoryManager = {

    add(routeId) {

        RouterState.history.push({

            route: routeId,

            timestamp: Date.now()

        });

        if (RouterState.history.length > 50) {

            RouterState.history.shift();

        }

    },

    back() {

        if (RouterState.history.length < 2) {

            return navigateTo(ROUTER_CONFIG.defaultRoute);

        }

        RouterState.history.pop();

        const previous = RouterState.history.pop();

        if (previous) {

            return navigateTo(previous.route);

        }

    },

    get() {

        return [...RouterState.history];

    },

    clear() {

        RouterState.history = [];

    }

};


/* =====================================================
   10. ROUTE NAVIGATION
===================================================== */

async function navigateTo(routeId, options = {}) {

    if (RouterState.navigating) return false;

    const route = getRoute(routeId);

    if (!route) {

        console.warn("[TCV5 Router] Unknown route:", routeId);

        return navigateTo(

            ROUTER_CONFIG.notFoundRoute,

            options

        );

    }

    RouterState.navigating = true;

    try {

        const previous = RouterState.currentRoute;

        RouterEvents.emit("before:navigate", {

            from: previous,

            to: route.id

        });

        const displayed = PageManager.show(route);

        if (!displayed) {

            throw new Error(

                `Page not found: ${route.element}`

            );

        }

        RouterState.previousRoute = previous;

        RouterState.currentRoute = route.id;

        RouterState.params = options.params || {};

        StateManager.set(

            "app.currentPage",

            route.id

        );

        NavigationManager.updateActive(route.id);

        PageManager.updateTitle(route);

        if (options.updateURL !== false) {

            URLManager.updateURL(

                route.id,

                Boolean(options.replace)

            );

        }

        if (options.addHistory !== false) {

            HistoryManager.add(route.id);

        }

        PageManager.scrollTop();

        RouterEvents.emit("navigate", {

            from: previous,

            to: route.id,

            params: RouterState.params

        });

        RouterEvents.emit(`route:${route.id}`, {

            route,

            params: RouterState.params

        });

        return true;

    } catch (error) {

        console.error("[TCV5 Router Error]", error);

        RouterEvents.emit("navigation:error", {

            route: routeId,

            error

        });

        return false;

    } finally {

        RouterState.navigating = false;

    }

}


/* =====================================================
   11. HASH CHANGE HANDLER
===================================================== */

function handleHashChange() {

    const routeId = URLManager.getRouteFromURL();

    if (routeId === RouterState.currentRoute) return;

    navigateTo(routeId, {

        updateURL: false,

        addHistory: true

    });

}


/* =====================================================
   12. BROWSER HISTORY HANDLER
===================================================== */

function handlePopState() {

    const routeId = URLManager.getRouteFromURL();

    navigateTo(routeId, {

        updateURL: false,

        addHistory: true

    });

}


/* =====================================================
   13. ROUTER INITIALIZATION
===================================================== */

function initRouter() {

    if (RouterState.initialized) return;

    window.addEventListener(

        "hashchange",

        handleHashChange

    );

    window.addEventListener(

        "popstate",

        handlePopState

    );

    document.addEventListener("click", event => {

        const link = event.target.closest("[data-page]");

        if (!link) return;

        const routeId = link.dataset.page;

        if (!routeExists(routeId)) return;

        event.preventDefault();

        navigateTo(routeId);

    });

    const initialRoute = URLManager.getRouteFromURL();

    RouterState.initialized = true;

    navigateTo(initialRoute, {

        replace: true

    });

    console.log("[TCV5] Router initialized.");

}


/* =====================================================
   14. ROUTER PUBLIC API
===================================================== */

const Router = {

    init: initRouter,

    navigate: navigateTo,

    getCurrent: getCurrentRoute,

    getPrevious: getPreviousRoute,

    getRoutes: getRouteList,

    getRoute,

    exists: routeExists,

    back: HistoryManager.back,

    getHistory: HistoryManager.get,

    clearHistory: HistoryManager.clear,

    on: RouterEvents.on.bind(RouterEvents),

    off: RouterEvents.off.bind(RouterEvents),

    state: RouterState

};


/* =====================================================
   15. EXPORTS
===================================================== */

export {

    initRouter,

    navigateTo,

    getCurrentRoute,

    getPreviousRoute,

    getRoute,

    routeExists,

    RouterEvents,

    Router

};


/* =====================================================
   END OF ROUTER.JS
===================================================== */
