/* =====================================================
   TERMINAL COMMANDS V5
   THEME MANAGEMENT SYSTEM
   File: assets/js/theme.js
   Version: 5.0.0
===================================================== */

import { UIState } from "./state.js";


/* =====================================================
   1. THEME CONFIGURATION
===================================================== */

const THEME_CONFIG = {

    defaultTheme: "dark",

    storageKey: "tcv5_theme",

    systemTheme: true,

    transition: true,

    supportedThemes: [
        "dark",
        "light"
    ]

};


/* =====================================================
   2. THEME STATE
===================================================== */

const ThemeState = {

    current: THEME_CONFIG.defaultTheme,

    system: "light",

    initialized: false,

    mediaQuery: null

};


/* =====================================================
   3. THEME EVENTS
===================================================== */

const ThemeEvents = {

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

                console.error(
                    "[TCV5 Theme Error]",
                    error
                );

            }

        });

    }

};


/* =====================================================
   4. STORAGE MANAGER
===================================================== */

const ThemeStorage = {

    get() {

        try {

            return localStorage.getItem(
                THEME_CONFIG.storageKey
            );

        } catch (error) {

            console.warn(
                "[TCV5] Theme storage unavailable.",
                error
            );

            return null;

        }

    },

    set(theme) {

        try {

            localStorage.setItem(
                THEME_CONFIG.storageKey,
                theme
            );

            return true;

        } catch (error) {

            console.warn(
                "[TCV5] Theme could not be saved.",
                error
            );

            return false;

        }

    },

    remove() {

        try {

            localStorage.removeItem(
                THEME_CONFIG.storageKey
            );

        } catch (error) {

            console.warn(
                "[TCV5] Theme could not be removed.",
                error
            );

        }

    }

};


/* =====================================================
   5. THEME VALIDATION
===================================================== */

function isValidTheme(theme) {

    return THEME_CONFIG.supportedThemes.includes(
        theme
    );

}


/* =====================================================
   6. SYSTEM THEME DETECTION
===================================================== */

function detectSystemTheme() {

    if (!window.matchMedia) {

        return THEME_CONFIG.defaultTheme;

    }

    return window.matchMedia(
        "(prefers-color-scheme: dark)"
    ).matches

        ? "dark"

        : "light";

}


/* =====================================================
   7. GET INITIAL THEME
===================================================== */

function getInitialTheme() {

    const savedTheme = ThemeStorage.get();

    if (isValidTheme(savedTheme)) {

        return savedTheme;

    }

    if (THEME_CONFIG.systemTheme) {

        return detectSystemTheme();

    }

    return THEME_CONFIG.defaultTheme;

}


/* =====================================================
   8. THEME TRANSITION
===================================================== */

function enableTransition() {

    if (!THEME_CONFIG.transition) return;

    document.documentElement.classList.add(
        "theme-transition"
    );

}


function disableTransition() {

    document.documentElement.classList.remove(
        "theme-transition"
    );

}


/* =====================================================
   9. APPLY THEME
===================================================== */

function applyTheme(theme, options = {}) {

    if (!isValidTheme(theme)) {

        console.warn(
            "[TCV5] Invalid theme:",
            theme
        );

        return false;

    }

    const root = document.documentElement;

    const previousTheme = ThemeState.current;

    if (previousTheme !== theme) {

        enableTransition();

    }

    // HTML attributes

    root.setAttribute(
        "data-theme",
        theme
    );

    root.setAttribute(
        "data-bs-theme",
        theme
    );

    // Color scheme

    root.style.colorScheme = theme;

    // State

    ThemeState.current = theme;

    // Application state

    try {

        UIState.setTheme(theme);

    } catch (error) {

        console.warn(
            "[TCV5] State synchronization failed.",
            error
        );

    }

    // Save preference

    if (options.save !== false) {

        ThemeStorage.set(theme);

    }

    // Theme event

    ThemeEvents.emit("change", {

        previous: previousTheme,

        current: theme

    });

    // Remove transition helper

    if (previousTheme !== theme) {

        window.setTimeout(
            disableTransition,
            350
        );

    }

    return true;

}


/* =====================================================
   10. SET THEME
===================================================== */

function setTheme(theme) {

    return applyTheme(theme);

}


/* =====================================================
   11. TOGGLE THEME
===================================================== */

function toggleTheme() {

    const nextTheme =

        ThemeState.current === "dark"

            ? "light"

            : "dark";

    return setTheme(nextTheme);

}


/* =====================================================
   12. GET CURRENT THEME
===================================================== */

function getTheme() {

    return ThemeState.current;

}


/* =====================================================
   13. RESET THEME
===================================================== */

function resetTheme() {

    ThemeStorage.remove();

    const theme = THEME_CONFIG.systemTheme

        ? detectSystemTheme()

        : THEME_CONFIG.defaultTheme;

    return applyTheme(theme, {

        save: false

    });

}


/* =====================================================
   14. SYSTEM THEME LISTENER
===================================================== */

function initializeSystemThemeListener() {

    if (!window.matchMedia) return;

    ThemeState.mediaQuery = window.matchMedia(
        "(prefers-color-scheme: dark)"
    );

    ThemeState.system = detectSystemTheme();

    ThemeState.mediaQuery.addEventListener(
        "change",
        event => {

            ThemeState.system = event.matches

                ? "dark"

                : "light";

            const savedTheme = ThemeStorage.get();

            // Follow system only when no manual choice exists.

            if (!isValidTheme(savedTheme)) {

                applyTheme(
                    ThemeState.system,
                    { save: false }
                );

            }

            ThemeEvents.emit("system-change", {

                theme: ThemeState.system

            });

        }
    );

}


/* =====================================================
   15. THEME BUTTON MANAGEMENT
===================================================== */

const ThemeButton = {

    selector: "#theme-toggle",

    init() {

        const button = document.querySelector(
            this.selector
        );

        if (!button) return;

        button.addEventListener("click", () => {

            toggleTheme();

        });

        this.update();

        ThemeEvents.on("change", () => {

            this.update();

        });

    },

    update() {

        const button = document.querySelector(
            this.selector
        );

        if (!button) return;

        const dark = ThemeState.current === "dark";

        button.setAttribute(
            "aria-label",
            dark
                ? "فعال‌سازی تم روشن"
                : "فعال‌سازی تم تاریک"
        );

        button.setAttribute(
            "aria-pressed",
            String(dark)
        );

        const icon = button.querySelector(
            "[data-theme-icon]"
        );

        if (icon) {

            icon.textContent = dark

                ? "☀️"

                : "🌙";

        }

    }

};


/* =====================================================
   16. THEME SELECTOR MANAGEMENT
===================================================== */

function initializeThemeSelectors() {

    document.addEventListener(
        "change",
        event => {

            const selector = event.target.closest(
                "[data-theme-selector]"
            );

            if (!selector) return;

            setTheme(selector.value);

        }
    );

}


/* =====================================================
   17. SYNC THEME SELECTORS
===================================================== */

function updateThemeSelectors() {

    document.querySelectorAll(
        "[data-theme-selector]"
    ).forEach(selector => {

        selector.value = ThemeState.current;

    });

    document.querySelectorAll(
        "[data-current-theme]"
    ).forEach(element => {

        element.textContent = ThemeState.current;

    });

}


/* =====================================================
   18. INITIALIZE THEME
===================================================== */

function initTheme() {

    if (ThemeState.initialized) return;

    const initialTheme = getInitialTheme();

    // Apply initial theme before displaying UI.

    applyTheme(initialTheme, {

        save: false

    });

    // Detect operating system changes.

    initializeSystemThemeListener();

    // Initialize theme controls.

    ThemeButton.init();

    initializeThemeSelectors();

    ThemeEvents.on("change", () => {

        updateThemeSelectors();

    });

    updateThemeSelectors();

    ThemeState.initialized = true;

    console.log(
        "[TCV5] Theme system initialized:",
        ThemeState.current
    );

    ThemeEvents.emit("initialized", {

        theme: ThemeState.current

    });

}


/* =====================================================
   19. PUBLIC THEME API
===================================================== */

const ThemeManager = {

    init: initTheme,

    set: setTheme,

    get: getTheme,

    toggle: toggleTheme,

    reset: resetTheme,

    apply: applyTheme,

    isValid: isValidTheme,

    getSystemTheme: detectSystemTheme,

    on: ThemeEvents.on.bind(ThemeEvents),

    off: ThemeEvents.off.bind(ThemeEvents),

    state: ThemeState

};


/* =====================================================
   20. EXPORTS
===================================================== */

export {

    initTheme,

    setTheme,

    getTheme,

    toggleTheme,

    resetTheme,

    applyTheme,

    detectSystemTheme,

    ThemeManager,

    ThemeEvents

};


/* =====================================================
   END OF THEME.JS
===================================================== */
