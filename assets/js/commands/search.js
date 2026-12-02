/* =====================================================
   TERMINAL-COMMANDS V5
   ADVANCED COMMAND SEARCH ENGINE

   File:
   assets/js/commands/search.js

   Version: 5.0.0
===================================================== */

import { Commands } from "./commands.js";


/* =====================================================
   1. CONFIGURATION
===================================================== */

const SEARCH_CONFIG = {

    minQueryLength: 1,

    maxQueryLength: 200,

    defaultLimit: 100,

    maxLimit: 1000,

    debounceDelay: 250,

    caseSensitive: false,

    normalizePersian: true,

    searchFields: [

        "title",

        "command",

        "description",

        "example",

        "notes",

        "tags",

        "warnings"

    ],

    debug: false

};


/* =====================================================
   2. SEARCH STATE
===================================================== */

const SearchState = {

    query: "",

    filters: {

        environmentId: null,

        categoryId: null,

        favorite: null,

        hasWarnings: null,

        tags: [],

        active: null

    },

    sortBy: "updatedAt",

    sortOrder: "desc",

    results: [],

    totalResults: 0,

    loading: false,

    initialized: false,

    lastSearchAt: null

};


/* =====================================================
   3. ERROR CLASS
===================================================== */

class SearchError extends Error {

    constructor(message, code = "SEARCH_ERROR") {

        super(message);

        this.name = "SearchError";

        this.code = code;

    }

}


/* =====================================================
   4. LOGGER
===================================================== */

const Logger = {

    log(...args) {

        if (SEARCH_CONFIG.debug) {

            console.log("[TCV5 Search]", ...args);

        }

    },

    error(...args) {

        console.error("[TCV5 Search]", ...args);

    }

};


/* =====================================================
   5. TEXT NORMALIZATION
===================================================== */

function normalizeText(value) {

    let text = String(value ?? "")

        .normalize("NFC")

        .trim();

    if (SEARCH_CONFIG.normalizePersian) {

        text = text

            .replace(/ي/g, "ی")

            .replace(/ك/g, "ک")

            .replace(/ۀ/g, "ه")

            .replace(/ة/g, "ه")

            .replace(/\u064B-\u065F/g, "")

            .replace(/\u200c/g, " ");

    }

    if (!SEARCH_CONFIG.caseSensitive) {

        text = text.toLocaleLowerCase();

    }

    return text;

}


/* =====================================================
   6. ARRAY HELPERS
===================================================== */

function normalizeArray(value) {

    if (Array.isArray(value)) {

        return value.map(normalizeText);

    }

    return [];

}


function includesText(source, query) {

    return normalizeText(source).includes(

        normalizeText(query)

    );

}


/* =====================================================
   7. SEARCH FIELD MATCHING
===================================================== */

function matchesField(command, query) {

    if (!query) return true;

    const fields = SEARCH_CONFIG.searchFields;

    for (const field of fields) {

        const value = command[field];

        if (Array.isArray(value)) {

            if (

                value.some(item =>

                    includesText(item, query)

                )

            ) {

                return true;

            }

        } else if (

            includesText(value, query)

        ) {

            return true;

        }

    }

    return false;

}


/* =====================================================
   8. FILTER MATCHING
===================================================== */

function matchesFilters(command, filters) {

    if (

        filters.environmentId &&

        command.environmentId !== filters.environmentId

    ) {

        return false;

    }

    if (

        filters.categoryId &&

        command.categoryId !== filters.categoryId

    ) {

        return false;

    }

    if (

        filters.favorite !== null &&

        Boolean(command.favorite) !== filters.favorite

    ) {

        return false;

    }

    if (

        filters.hasWarnings !== null &&

        Boolean(command.warnings?.length) !== filters.hasWarnings

    ) {

        return false;

    }

    if (filters.tags.length) {

        const commandTags = normalizeArray(command.tags);

        const hasAllTags = filters.tags.every(tag =>

            commandTags.includes(normalizeText(tag))

        );

        if (!hasAllTags) return false;

    }

    if (

        filters.active !== null &&

        Boolean(command.active) !== filters.active

    ) {

        return false;

    }

    return true;

}


/* =====================================================
   9. SORTING
===================================================== */

function sortResults(results, sortBy, sortOrder) {

    const direction = sortOrder === "asc" ? 1 : -1;

    return [...results].sort((a, b) => {

        const valueA = a[sortBy];

        const valueB = b[sortBy];

        if (valueA == null) return 1;

        if (valueB == null) return -1;

        if (

            typeof valueA === "string" &&

            typeof valueB === "string"

        ) {

            return valueA.localeCompare(

                valueB,

                "fa"

            ) * direction;

        }

        if (valueA > valueB) return direction;

        if (valueA < valueB) return -direction;

        return 0;

    });

}


/* =====================================================
   10. VALIDATE QUERY
===================================================== */

function validateQuery(query) {

    const normalized = normalizeText(query);

    if (normalized.length > SEARCH_CONFIG.maxQueryLength) {

        throw new SearchError(

            "عبارت جستجو بیش از حد طولانی است.",

            "QUERY_TOO_LONG"

        );

    }

    return normalized;

}


/* =====================================================
   11. GET ALL COMMANDS
===================================================== */

async function getAllCommands() {

    try {

        return await Commands.getAll();

    } catch (error) {

        Logger.error(error);

        throw new SearchError(

            "دریافت دستورات با خطا مواجه شد.",

            "DATABASE_ERROR"

        );

    }

}


/* =====================================================
   12. MAIN SEARCH ENGINE
===================================================== */

async function search(query = "", options = {}) {

    if (SearchState.loading) {

        throw new SearchError(

            "جستجوی قبلی هنوز در حال انجام است.",

            "SEARCH_BUSY"

        );

    }

    const normalizedQuery = validateQuery(query);

    const {

        filters = SearchState.filters,

        sortBy = SearchState.sortBy,

        sortOrder = SearchState.sortOrder,

        limit = SEARCH_CONFIG.defaultLimit,

        offset = 0

    } = options;

    SearchState.loading = true;

    SearchState.query = normalizedQuery;

    try {

        const commands = await getAllCommands();

        let results = commands.filter(command => {

            return (

                matchesField(command, normalizedQuery) &&

                matchesFilters(command, filters)

            );

        });

        results = sortResults(

            results,

            sortBy,

            sortOrder

        );

        const total = results.length;

        const safeLimit = Math.min(

            Math.max(1, Number(limit) || SEARCH_CONFIG.defaultLimit),

            SEARCH_CONFIG.maxLimit

        );

        const safeOffset = Math.max(

            0,

            Number(offset) || 0

        );

        const paginatedResults = results.slice(

            safeOffset,

            safeOffset + safeLimit

        );

        SearchState.results = paginatedResults;

        SearchState.totalResults = total;

        SearchState.lastSearchAt = new Date().toISOString();

        SearchState.sortBy = sortBy;

        SearchState.sortOrder = sortOrder;

        Logger.log("Search completed:", total);

        return {

            query: normalizedQuery,

            results: paginatedResults,

            total,

            offset: safeOffset,

            limit: safeLimit,

            hasMore: safeOffset + safeLimit < total

        };

    } finally {

        SearchState.loading = false;

    }

}


/* =====================================================
   13. QUICK SEARCH
===================================================== */

async function quickSearch(query) {

    const result = await search(query, {

        limit: 10,

        offset: 0,

        sortBy: "updatedAt",

        sortOrder: "desc"

    });

    return result.results;

}


/* =====================================================
   14. SEARCH BY ENVIRONMENT
===================================================== */

async function searchByEnvironment(environmentId) {

    return search("", {

        filters: {

            ...SearchState.filters,

            environmentId

        }

    });

}


/* =====================================================
   15. SEARCH BY CATEGORY
===================================================== */

async function searchByCategory(categoryId) {

    return search("", {

        filters: {

            ...SearchState.filters,

            categoryId

        }

    });

}


/* =====================================================
   16. SEARCH FAVORITES
===================================================== */

async function searchFavorites() {

    return search("", {

        filters: {

            ...SearchState.filters,

            favorite: true

        }

    });

}


/* =====================================================
   17. SEARCH BY TAG
===================================================== */

async function searchByTag(tag) {

    return search("", {

        filters: {

            ...SearchState.filters,

            tags: [tag]

        }

    });

}


/* =====================================================
   18. SET FILTERS
===================================================== */

function setFilters(filters = {}) {

    SearchState.filters = {

        ...SearchState.filters,

        ...filters,

        tags: filters.tags !== undefined

            ? normalizeArray(filters.tags)

            : SearchState.filters.tags

    };

    return structuredClone(SearchState.filters);

}


/* =====================================================
   19. CLEAR FILTERS
===================================================== */

function clearFilters() {

    SearchState.filters = {

        environmentId: null,

        categoryId: null,

        favorite: null,

        hasWarnings: null,

        tags: [],

        active: null

    };

    return structuredClone(SearchState.filters);

}


/* =====================================================
   20. SET SORT
===================================================== */

function setSort(sortBy = "updatedAt", sortOrder = "desc") {

    const allowedFields = [

        "title",

        "createdAt",

        "updatedAt",

        "favorite",

        "order"

    ];

    if (!allowedFields.includes(sortBy)) {

        throw new SearchError(

            "فیلد مرتب‌سازی نامعتبر است."

        );

    }

    if (!["asc", "desc"].includes(sortOrder)) {

        throw new SearchError(

            "ترتیب مرتب‌سازی نامعتبر است."

        );

    }

    SearchState.sortBy = sortBy;

    SearchState.sortOrder = sortOrder;

}


/* =====================================================
   21. RESET SEARCH
===================================================== */

function resetSearch() {

    SearchState.query = "";

    clearFilters();

    SearchState.sortBy = "updatedAt";

    SearchState.sortOrder = "desc";

    SearchState.results = [];

    SearchState.totalResults = 0;

    SearchState.lastSearchAt = null;

}


/* =====================================================
   22. DEBOUNCE
===================================================== */

function debounce(callback, delay = SEARCH_CONFIG.debounceDelay) {

    let timer = null;

    return (...args) => {

        clearTimeout(timer);

        timer = setTimeout(() => {

            callback(...args);

        }, delay);

    };

}


/* =====================================================
   23. SEARCH UI
===================================================== */

function renderSearchResults(result, container) {

    if (!container) return;

    container.replaceChildren();

    if (!result.results.length) {

        const empty = document.createElement("div");

        empty.className = "search-empty";

        empty.textContent = "نتیجه‌ای پیدا نشد.";

        container.appendChild(empty);

        return;

    }

    result.results.forEach(command => {

        const card = document.createElement("article");

        card.className = "search-result-card";

        const title = document.createElement("h3");

        title.textContent = command.title;

        const description = document.createElement("p");

        description.textContent = command.description || "";

        const code = document.createElement("code");

        code.textContent = command.command || "";

        const button = document.createElement("button");

        button.type = "button";

        button.textContent = "مشاهده جزئیات";

        button.dataset.commandId = command.id;

        card.append(

            title,

            description,

            code,

            button

        );

        container.appendChild(card);

    });

}


/* =====================================================
   24. BIND SEARCH UI
===================================================== */

function bindSearchUI(options = {}) {

    const {

        inputId = "command-search-input",

        resultsId = "command-search-results",

        countId = "command-search-count"

    } = options;

    const input = document.getElementById(inputId);

    const resultsContainer = document.getElementById(resultsId);

    const countElement = document.getElementById(countId);

    if (!input || !resultsContainer) {

        throw new SearchError(

            "عناصر رابط کاربری جستجو پیدا نشدند.",

            "SEARCH_UI_NOT_FOUND"

        );

    }

    const performSearch = debounce(async () => {

        try {

            const result = await search(input.value);

            renderSearchResults(

                result,

                resultsContainer

            );

            if (countElement) {

                countElement.textContent =

                    `${result.total} نتیجه پیدا شد`;

            }

        } catch (error) {

            Logger.error(error);

        }

    });

    input.addEventListener("input", performSearch);

    resultsContainer.addEventListener("click", event => {

        const button = event.target.closest(

            "[data-command-id]"

        );

        if (!button) return;

        document.dispatchEvent(

            new CustomEvent("command:open", {

                detail: {

                    id: button.dataset.commandId

                }

            })

        );

    });

    return {

        search: performSearch,

        destroy() {

            input.removeEventListener("input", performSearch);

        }

    };

}


/* =====================================================
   25. INITIALIZE
===================================================== */

function initSearch() {

    if (SearchState.initialized) {

        return true;

    }

    SearchState.initialized = true;

    Logger.log("Search engine initialized.");

    return true;

}


/* =====================================================
   26. PUBLIC API
===================================================== */

const CommandSearch = {

    init: initSearch,

    search,

    quickSearch,

    searchByEnvironment,

    searchByCategory,

    searchFavorites,

    searchByTag,

    setFilters,

    clearFilters,

    setSort,

    reset: resetSearch,

    bindUI: bindSearchUI,

    renderResults: renderSearchResults,

    debounce,

    getState() {

        return structuredClone(SearchState);

    }

};


/* =====================================================
   27. EXPORTS
===================================================== */

export {

    SEARCH_CONFIG,

    SearchState,

    SearchError,

    CommandSearch,

    initSearch,

    search,

    quickSearch,

    searchByEnvironment,

    searchByCategory,

    searchFavorites,

    searchByTag,

    setFilters,

    clearFilters,

    setSort,

    resetSearch,

    bindSearchUI,

    renderSearchResults,

    debounce

};


/* =====================================================
   END OF SEARCH.JS
===================================================== */