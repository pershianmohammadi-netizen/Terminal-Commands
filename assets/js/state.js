/* =====================================================
   TERMINAL COMMANDS V5
   APPLICATION STATE MANAGEMENT
   File: assets/js/state.js
   Version: 5.0.0
===================================================== */


/* =====================================================
   1. DEFAULT STATE
===================================================== */

const DEFAULT_STATE = {

    app: {

        name: "Terminal-Commands V5",

        version: "5.0.0",

        initialized: false,

        currentPage: "dashboard",

        loading: false

    },

    ui: {

        theme: "dark",

        sidebarOpen: false,

        modalOpen: false,

        activeTab: null,

        viewMode: "grid",

        language: "fa",

        direction: "rtl"

    },

    commands: {

        items: [],

        selectedCommand: null,

        searchQuery: "",

        activeEnvironment: "all",

        activeCategory: "all",

        activeTags: [],

        favorites: [],

        currentPage: 1,

        pageSize: 20,

        total: 0

    },

    projects: {

        items: [],

        selectedProject: null,

        selectedStep: null,

        searchQuery: "",

        activeCategory: "all",

        activeStatus: "all",

        currentPage: 1,

        pageSize: 12,

        total: 0

    },

    filters: {

        commands: {},

        projects: {}

    },

    settings: {

        autoSave: true,

        notifications: true,

        confirmDelete: true,

        defaultView: "grid",

        itemsPerPage: 20,

        language: "fa",

        theme: "dark"

    },

    system: {

        online: navigator.onLine,

        databaseReady: false,

        lastBackup: null,

        lastSave: null,

        errors: []

    }

};


/* =====================================================
   2. STATE CLONING
===================================================== */

function cloneState(value) {

    return structuredClone(value);

}


/* =====================================================
   3. INITIAL STATE
===================================================== */

let state = cloneState(DEFAULT_STATE);


/* =====================================================
   4. STATE SUBSCRIBERS
===================================================== */

const subscribers = new Map();


/* =====================================================
   5. STATE VALIDATION
===================================================== */

function validatePath(path) {

    if (typeof path !== "string" || !path.trim()) {

        throw new Error("Invalid state path.");

    }

    const parts = path.split(".");

    if (

        parts.some(part =>

            !part ||

            ["__proto__", "prototype", "constructor"].includes(part)

        )

    ) {

        throw new Error("Unsafe state path.");

    }

    return parts;

}


/* =====================================================
   6. GET STATE VALUE
===================================================== */

function getState(path = null) {

    if (!path) {

        return cloneState(state);

    }

    const parts = validatePath(path);

    let result = state;

    for (const part of parts) {

        if (

            result === null ||

            typeof result !== "object" ||

            !(part in result)

        ) {

            return undefined;

        }

        result = result[part];

    }

    return cloneState(result);

}


/* =====================================================
   7. SET STATE VALUE
===================================================== */

function setState(path, value) {

    const parts = validatePath(path);

    let target = state;

    for (let i = 0; i < parts.length - 1; i++) {

        const part = parts[i];

        if (

            !target[part] ||

            typeof target[part] !== "object"

        ) {

            target[part] = {};

        }

        target = target[part];

    }

    const key = parts[parts.length - 1];

    if (Object.is(target[key], value)) {

        return;

    }

    target[key] = cloneState(value);

    notifySubscribers(path);

}


/* =====================================================
   8. UPDATE STATE
===================================================== */

function updateState(path, updater) {

    if (typeof updater !== "function") {

        throw new Error("Updater must be a function.");

    }

    const currentValue = getState(path);

    const newValue = updater(currentValue);

    setState(path, newValue);

    return getState(path);

}


/* =====================================================
   9. DELETE STATE VALUE
===================================================== */

function deleteState(path) {

    const parts = validatePath(path);

    let target = state;

    for (let i = 0; i < parts.length - 1; i++) {

        target = target?.[parts[i]];

        if (!target || typeof target !== "object") {

            return false;

        }

    }

    const key = parts[parts.length - 1];

    if (!(key in target)) {

        return false;

    }

    delete target[key];

    notifySubscribers(path);

    return true;

}


/* =====================================================
   10. SUBSCRIBE TO STATE
===================================================== */

function subscribeState(path, callback) {

    if (typeof callback !== "function") {

        throw new Error("Callback must be a function.");

    }

    if (!subscribers.has(path)) {

        subscribers.set(path, new Set());

    }

    subscribers.get(path).add(callback);

    return () => unsubscribeState(path, callback);

}


/* =====================================================
   11. UNSUBSCRIBE FROM STATE
===================================================== */

function unsubscribeState(path, callback) {

    const callbacks = subscribers.get(path);

    if (!callbacks) return;

    callbacks.delete(callback);

    if (callbacks.size === 0) {

        subscribers.delete(path);

    }

}


/* =====================================================
   12. NOTIFY SUBSCRIBERS
===================================================== */

function notifySubscribers(changedPath) {

    for (const [path, callbacks] of subscribers) {

        const isRelated =

            path === changedPath ||

            path.startsWith(changedPath + ".") ||

            changedPath.startsWith(path + ".");

        if (!isRelated) continue;

        const value = getState(path);

        callbacks.forEach(callback => {

            try {

                callback(value, changedPath);

            } catch (error) {

                console.error(

                    "[TCV5 STATE ERROR]",

                    error

                );

            }

        });

    }

}


/* =====================================================
   13. RESET STATE
===================================================== */

function resetState(path = null) {

    if (!path) {

        state = cloneState(DEFAULT_STATE);

        notifySubscribers("");

        return;

    }

    const defaultValue = getDefaultValue(path);

    if (defaultValue === undefined) {

        throw new Error("Default state path not found.");

    }

    setState(path, defaultValue);

}


/* =====================================================
   14. GET DEFAULT VALUE
===================================================== */

function getDefaultValue(path) {

    const parts = validatePath(path);

    let result = DEFAULT_STATE;

    for (const part of parts) {

        if (

            result === null ||

            typeof result !== "object" ||

            !(part in result)

        ) {

            return undefined;

        }

        result = result[part];

    }

    return cloneState(result);

}


/* =====================================================
   15. COMMAND STATE HELPERS
===================================================== */

const CommandState = {

    setItems(items) {

        setState("commands.items", items);

        setState("commands.total", items.length);

    },

    getItems() {

        return getState("commands.items");

    },

    select(id) {

        setState("commands.selectedCommand", id);

    },

    clearSelection() {

        setState("commands.selectedCommand", null);

    },

    setSearch(query) {

        setState("commands.searchQuery", query);

        setState("commands.currentPage", 1);

    },

    setEnvironment(environment) {

        setState(

            "commands.activeEnvironment",

            environment

        );

    },

    setCategory(category) {

        setState("commands.activeCategory", category);

    },

    setTags(tags) {

        setState("commands.activeTags", tags);

    },

    setPage(page) {

        setState("commands.currentPage", page);

    },

    toggleFavorite(id) {

        updateState("commands.favorites", favorites => {

            const exists = favorites.includes(id);

            return exists

                ? favorites.filter(item => item !== id)

                : [...favorites, id];

        });

    },

    isFavorite(id) {

        return getState("commands.favorites").includes(id);

    }

};


/* =====================================================
   16. PROJECT STATE HELPERS
===================================================== */

const ProjectState = {

    setItems(items) {

        setState("projects.items", items);

        setState("projects.total", items.length);

    },

    getItems() {

        return getState("projects.items");

    },

    select(id) {

        setState("projects.selectedProject", id);

    },

    clearSelection() {

        setState("projects.selectedProject", null);

        setState("projects.selectedStep", null);

    },

    selectStep(id) {

        setState("projects.selectedStep", id);

    },

    setSearch(query) {

        setState("projects.searchQuery", query);

        setState("projects.currentPage", 1);

    },

    setCategory(category) {

        setState("projects.activeCategory", category);

    },

    setStatus(status) {

        setState("projects.activeStatus", status);

    },

    setPage(page) {

        setState("projects.currentPage", page);

    }

};


/* =====================================================
   17. UI STATE HELPERS
===================================================== */

const UIState = {

    setTheme(theme) {

        if (!["dark", "light"].includes(theme)) {

            throw new Error("Invalid theme.");

        }

        setState("ui.theme", theme);

        setState("settings.theme", theme);

    },

    toggleSidebar() {

        updateState("ui.sidebarOpen", value => !value);

    },

    closeSidebar() {

        setState("ui.sidebarOpen", false);

    },

    setActiveTab(tab) {

        setState("ui.activeTab", tab);

    },

    setViewMode(mode) {

        if (!["grid", "list"].includes(mode)) {

            throw new Error("Invalid view mode.");

        }

        setState("ui.viewMode", mode);

    },

    setModal(open) {

        setState("ui.modalOpen", Boolean(open));

    }

};


/* =====================================================
   18. SETTINGS STATE HELPERS
===================================================== */

const SettingsState = {

    getAll() {

        return getState("settings");

    },

    update(key, value) {

        const allowed = [

            "autoSave",

            "notifications",

            "confirmDelete",

            "defaultView",

            "itemsPerPage",

            "language",

            "theme"

        ];

        if (!allowed.includes(key)) {

            throw new Error("Invalid setting.");

        }

        setState(`settings.${key}`, value);

    }

};


/* =====================================================
   19. SYSTEM STATE HELPERS
===================================================== */

const SystemState = {

    setDatabaseReady(value) {

        setState("system.databaseReady", Boolean(value));

    },

    setOnline(value) {

        setState("system.online", Boolean(value));

    },

    setLastBackup(date = new Date().toISOString()) {

        setState("system.lastBackup", date);

    },

    setLastSave(date = new Date().toISOString()) {

        setState("system.lastSave", date);

    },

    addError(error) {

        updateState("system.errors", errors => {

            return [

                ...errors,

                {

                    message: String(error),

                    timestamp: new Date().toISOString()

                }

            ].slice(-50);

        });

    },

    clearErrors() {

        setState("system.errors", []);

    }

};


/* =====================================================
   20. INITIALIZE STATE
===================================================== */

function initState() {

    state = cloneState(DEFAULT_STATE);

    window.addEventListener("online", () => {

        SystemState.setOnline(true);

    });

    window.addEventListener("offline", () => {

        SystemState.setOnline(false);

    });

    console.log(

        "[TCV5] State management initialized."

    );

    return state;

}


/* =====================================================
   21. PUBLIC API
===================================================== */

const StateManager = {

    get: getState,

    set: setState,

    update: updateState,

    delete: deleteState,

    subscribe: subscribeState,

    unsubscribe: unsubscribeState,

    reset: resetState,

    init: initState,

    commands: CommandState,

    projects: ProjectState,

    ui: UIState,

    settings: SettingsState,

    system: SystemState

};


/* =====================================================
   22. EXPORTS
===================================================== */

export {

    initState,

    StateManager,

    getState,

    setState,

    updateState,

    deleteState,

    subscribeState,

    unsubscribeState,

    resetState,

    CommandState,

    ProjectState,

    UIState,

    SettingsState,

    SystemState

};


/* =====================================================
   END OF STATE.JS
===================================================== */
