/* =====================================================
   TERMINAL-COMMANDS V5
   COMMAND LIBRARY ENGINE

   File:
   assets/js/commands/commands.js

   Version: 5.0.0
===================================================== */

import { Database } from "../database/db.js";

import {
    validateSchemaRecord
} from "../database/schema.js";


/* =====================================================
   1. CONFIGURATION
===================================================== */

const COMMAND_CONFIG = {

    store: "commands",

    environmentStore: "environments",

    categoryStore: "categories",

    tagStore: "tags",

    listStore: "lists",

    projectStore: "projects",

    stepStore: "projectSteps",

    defaultSort: "updatedAt",

    defaultOrder: "desc",

    maxTitleLength: 150,

    maxCommandLength: 10000,

    maxDescriptionLength: 10000,

    debug: false

};


/* =====================================================
   2. COMMAND STATE
===================================================== */

const CommandState = {

    commands: [],

    filteredCommands: [],

    selectedCommand: null,

    searchQuery: "",

    filters: {

        environmentId: null,

        categoryId: null,

        tag: null,

        favorite: null

    },

    sort: {

        field: COMMAND_CONFIG.defaultSort,

        order: COMMAND_CONFIG.defaultOrder

    },

    initialized: false

};


/* =====================================================
   3. LOGGER
===================================================== */

const CommandLogger = {

    log(...args) {

        if (COMMAND_CONFIG.debug) {

            console.log("[TCV5 Commands]", ...args);

        }

    },

    error(...args) {

        console.error("[TCV5 Commands]", ...args);

    }

};


/* =====================================================
   4. ERROR CLASS
===================================================== */

class CommandError extends Error {

    constructor(message, code = "COMMAND_ERROR") {

        super(message);

        this.name = "CommandError";

        this.code = code;

    }

}


/* =====================================================
   5. UTILITIES
===================================================== */

function generateId() {

    if (crypto.randomUUID) {

        return crypto.randomUUID();

    }

    return (

        Date.now().toString(36) +

        Math.random().toString(36).slice(2)

    );

}


function getTimestamp() {

    return new Date().toISOString();

}


function normalizeText(value) {

    return String(value ?? "")

        .trim()

        .normalize("NFC");

}


function normalizeArray(value) {

    if (!Array.isArray(value)) {

        return [];

    }

    return [...new Set(

        value

            .filter(item => item !== null && item !== undefined)

            .map(item => normalizeText(item))

            .filter(Boolean)

    )];

}


function cloneData(value) {

    return structuredClone(value);

}


/* =====================================================
   6. COMMAND VALIDATION
===================================================== */

function validateCommand(data) {

    const errors = [];

    if (!data || typeof data !== "object" || Array.isArray(data)) {

        return {

            valid: false,

            errors: ["Command data must be an object."]

        };

    }

    const title = normalizeText(data.title);

    const command = normalizeText(data.command);

    if (!title) {

        errors.push("عنوان دستور الزامی است.");

    }

    if (title.length > COMMAND_CONFIG.maxTitleLength) {

        errors.push("عنوان دستور بیش از حد طولانی است.");

    }

    if (!command) {

        errors.push("متن دستور الزامی است.");

    }

    if (command.length > COMMAND_CONFIG.maxCommandLength) {

        errors.push("متن دستور بیش از حد طولانی است.");

    }

    if (

        data.description &&

        String(data.description).length >

        COMMAND_CONFIG.maxDescriptionLength

    ) {

        errors.push("توضیحات بیش از حد طولانی است.");

    }

    if (

        data.tags !== undefined &&

        !Array.isArray(data.tags)

    ) {

        errors.push("تگ‌ها باید آرایه باشند.");

    }

    if (

        data.warnings !== undefined &&

        !Array.isArray(data.warnings)

    ) {

        errors.push("هشدارها باید آرایه باشند.");

    }

    return {

        valid: errors.length === 0,

        errors

    };

}


/* =====================================================
   7. NORMALIZE COMMAND
===================================================== */

function normalizeCommand(data, existing = null) {

    const now = getTimestamp();

    return {

        id: existing?.id || generateId(),

        title: normalizeText(data.title),

        command: normalizeText(data.command),

        environmentId: data.environmentId || "",

        categoryId: data.categoryId || "",

        tags: normalizeArray(data.tags),

        description: normalizeText(data.description),

        example: normalizeText(data.example),

        notes: normalizeText(data.notes),

        warnings: normalizeArray(data.warnings),

        favorite: Boolean(data.favorite),

        createdAt: existing?.createdAt || now,

        updatedAt: now

    };

}


/* =====================================================
   8. DATABASE HELPERS
===================================================== */

function database() {

    if (!Database || typeof Database.getAll !== "function") {

        throw new CommandError(

            "Database API is not available.",

            "DATABASE_UNAVAILABLE"

        );

    }

    return Database;

}


async function getAllRecords(storeName) {

    return database().getAll(storeName);

}


async function getRecord(storeName, id) {

    return database().get(storeName, id);

}


async function putRecord(storeName, record) {

    return database().put(storeName, record);

}


async function deleteRecord(storeName, id) {

    return database().delete(storeName, id);

}


/* =====================================================
   9. CREATE COMMAND
===================================================== */

async function createCommand(data) {

    const validation = validateCommand(data);

    if (!validation.valid) {

        throw new CommandError(

            validation.errors.join("\n"),

            "VALIDATION_FAILED"

        );

    }

    const command = normalizeCommand(data);

    const schemaValidation = validateSchemaRecord(

        COMMAND_CONFIG.store,

        command

    );

    if (!schemaValidation.valid) {

        throw new CommandError(

            schemaValidation.errors.join("\n"),

            "SCHEMA_VALIDATION_FAILED"

        );

    }

    await putRecord(

        COMMAND_CONFIG.store,

        command

    );

    CommandState.commands.push(command);

    applyFilters();

    CommandLogger.log("Command created:", command.id);

    return cloneData(command);

}


/* =====================================================
   10. UPDATE COMMAND
===================================================== */

async function updateCommand(id, updates) {

    if (!id) {

        throw new CommandError(

            "Command ID is required.",

            "INVALID_ID"

        );

    }

    const existing = await getRecord(

        COMMAND_CONFIG.store,

        id

    );

    if (!existing) {

        throw new CommandError(

            "Command not found.",

            "COMMAND_NOT_FOUND"

        );

    }

    const merged = {

        ...existing,

        ...updates,

        id: existing.id,

        createdAt: existing.createdAt

    };

    const validation = validateCommand(merged);

    if (!validation.valid) {

        throw new CommandError(

            validation.errors.join("\n"),

            "VALIDATION_FAILED"

        );

    }

    const updated = normalizeCommand(

        merged,

        existing

    );

    const schemaValidation = validateSchemaRecord(

        COMMAND_CONFIG.store,

        updated

    );

    if (!schemaValidation.valid) {

        throw new CommandError(

            schemaValidation.errors.join("\n"),

            "SCHEMA_VALIDATION_FAILED"

        );

    }

    await putRecord(

        COMMAND_CONFIG.store,

        updated

    );

    const index = CommandState.commands.findIndex(

        item => item.id === id

    );

    if (index !== -1) {

        CommandState.commands[index] = updated;

    }

    applyFilters();

    CommandLogger.log("Command updated:", id);

    return cloneData(updated);

}


/* =====================================================
   11. DELETE COMMAND
===================================================== */

async function deleteCommand(id, options = {}) {

    if (!id) {

        throw new CommandError(

            "Command ID is required.",

            "INVALID_ID"

        );

    }

    const existing = await getRecord(

        COMMAND_CONFIG.store,

        id

    );

    if (!existing) {

        return false;

    }

    if (options.checkReferences !== false) {

        const references = await findCommandReferences(id);

        if (references.length > 0) {

            throw new CommandError(

                "این دستور در پروژه‌ها یا فهرست‌ها استفاده شده است.",

                "COMMAND_IN_USE"

            );

        }

    }

    await deleteRecord(

        COMMAND_CONFIG.store,

        id

    );

    CommandState.commands = CommandState.commands.filter(

        item => item.id !== id

    );

    if (CommandState.selectedCommand === id) {

        CommandState.selectedCommand = null;

    }

    applyFilters();

    CommandLogger.log("Command deleted:", id);

    return true;

}


/* =====================================================
   12. FIND COMMAND REFERENCES
===================================================== */

async function findCommandReferences(commandId) {

    const references = [];

    const [projects, steps, lists] = await Promise.all([

        getAllRecords(COMMAND_CONFIG.projectStore),

        getAllRecords(COMMAND_CONFIG.stepStore),

        getAllRecords(COMMAND_CONFIG.listStore)

    ]);

    projects.forEach(project => {

        if (project.commandIds?.includes(commandId)) {

            references.push({

                type: "project",

                id: project.id,

                title: project.title

            });

        }

    });

    steps.forEach(step => {

        if (step.commandIds?.includes(commandId)) {

            references.push({

                type: "step",

                id: step.id,

                title: step.title

            });

        }

    });

    lists.forEach(list => {

        if (list.commandIds?.includes(commandId)) {

            references.push({

                type: "list",

                id: list.id,

                title: list.name

            });

        }

    });

    return references;

}


/* =====================================================
   13. GET COMMAND
===================================================== */

async function getCommand(id) {

    if (!id) {

        return null;

    }

    const command = await getRecord(

        COMMAND_CONFIG.store,

        id

    );

    return command ? cloneData(command) : null;

}


/* =====================================================
   14. GET ALL COMMANDS
===================================================== */

async function getCommands(options = {}) {

    const refresh = options.refresh !== false;

    if (refresh) {

        CommandState.commands = await getAllRecords(

            COMMAND_CONFIG.store

        );

    }

    applyFilters();

    return cloneData(CommandState.filteredCommands);

}


/* =====================================================
   15. SEARCH COMMANDS
===================================================== */

function searchCommands(query) {

    CommandState.searchQuery = normalizeText(query)

        .toLocaleLowerCase();

    applyFilters();

    return cloneData(CommandState.filteredCommands);

}


/* =====================================================
   16. FILTER COMMANDS
===================================================== */

function filterCommands(filters = {}) {

    CommandState.filters = {

        ...CommandState.filters,

        ...filters

    };

    applyFilters();

    return cloneData(CommandState.filteredCommands);

}


/* =====================================================
   17. FILTER ENGINE
===================================================== */

function applyFilters() {

    let result = [...CommandState.commands];

    const query = CommandState.searchQuery;

    if (query) {

        result = result.filter(command => {

            const searchable = [

                command.title,

                command.command,

                command.description,

                command.example,

                command.notes,

                ...(command.tags || [])

            ]

                .join(" ")

                .toLocaleLowerCase();

            return searchable.includes(query);

        });

    }

    const filters = CommandState.filters;

    if (filters.environmentId) {

        result = result.filter(command =>

            command.environmentId === filters.environmentId

        );

    }

    if (filters.categoryId) {

        result = result.filter(command =>

            command.categoryId === filters.categoryId

        );

    }

    if (filters.tag) {

        result = result.filter(command =>

            command.tags?.includes(filters.tag)

        );

    }

    if (filters.favorite !== null) {

        result = result.filter(command =>

            command.favorite === filters.favorite

        );

    }

    result = sortCommands(result);

    CommandState.filteredCommands = result;

}


/* =====================================================
   18. SORT COMMANDS
===================================================== */

function sortCommands(commands) {

    const { field, order } = CommandState.sort;

    const direction = order === "asc" ? 1 : -1;

    return [...commands].sort((a, b) => {

        const first = a[field];

        const second = b[field];

        if (first === second) return 0;

        if (first === undefined || first === null) {

            return 1;

        }

        if (second === undefined || second === null) {

            return -1;

        }

        if (typeof first === "string") {

            return first.localeCompare(

                second,

                undefined,

                { numeric: true }

            ) * direction;

        }

        return (first > second ? 1 : -1) * direction;

    });

}


function setSort(field, order = "asc") {

    const allowedFields = [

        "title",

        "createdAt",

        "updatedAt"

    ];

    if (!allowedFields.includes(field)) {

        throw new CommandError(

            "Invalid sort field.",

            "INVALID_SORT_FIELD"

        );

    }

    if (!["asc", "desc"].includes(order)) {

        throw new CommandError(

            "Invalid sort order.",

            "INVALID_SORT_ORDER"

        );

    }

    CommandState.sort = {

        field,

        order

    };

    applyFilters();

    return cloneData(CommandState.filteredCommands);

}


/* =====================================================
   19. FAVORITES
===================================================== */

async function toggleFavorite(id) {

    const command = await getCommand(id);

    if (!command) {

        throw new CommandError(

            "Command not found.",

            "COMMAND_NOT_FOUND"

        );

    }

    return updateCommand(id, {

        favorite: !command.favorite

    });

}


async function getFavorites() {

    await getCommands();

    return cloneData(

        CommandState.commands.filter(command =>

            command.favorite === true

        )

    );

}


/* =====================================================
   20. ENVIRONMENT FILTER
===================================================== */

async function getCommandsByEnvironment(environmentId) {

    if (!environmentId) {

        return [];

    }

    const commands = await getCommands();

    return commands.filter(command =>

        command.environmentId === environmentId

    );

}


/* =====================================================
   21. CATEGORY FILTER
===================================================== */

async function getCommandsByCategory(categoryId) {

    if (!categoryId) {

        return [];

    }

    const commands = await getCommands();

    return commands.filter(command =>

        command.categoryId === categoryId

    );

}


/* =====================================================
   22. TAG FILTER
===================================================== */

async function getCommandsByTag(tag) {

    if (!tag) {

        return [];

    }

    const commands = await getCommands();

    return commands.filter(command =>

        command.tags?.includes(tag)

    );

}


/* =====================================================
   23. TAG MANAGEMENT
===================================================== */

async function getAllTags() {

    const commands = await getAllRecords(

        COMMAND_CONFIG.store

    );

    const tags = new Set();

    commands.forEach(command => {

        (command.tags || []).forEach(tag => {

            tags.add(tag);

        });

    });

    return [...tags].sort((a, b) =>

        a.localeCompare(b)

    );

}


/* =====================================================
   24. ENVIRONMENT MANAGEMENT
===================================================== */

async function getEnvironments() {

    return getAllRecords(

        COMMAND_CONFIG.environmentStore

    );

}


async function getEnvironment(id) {

    return getRecord(

        COMMAND_CONFIG.environmentStore,

        id

    );

}


/* =====================================================
   25. CATEGORY MANAGEMENT
===================================================== */

async function getCategories() {

    return getAllRecords(

        COMMAND_CONFIG.categoryStore

    );

}


async function getCategory(id) {

    return getRecord(

        COMMAND_CONFIG.categoryStore,

        id

    );

}


/* =====================================================
   26. COMMAND LISTS
===================================================== */

async function createList(data) {

    const name = normalizeText(data.name);

    if (!name) {

        throw new CommandError(

            "نام فهرست الزامی است.",

            "INVALID_LIST_NAME"

        );

    }

    const list = {

        id: generateId(),

        name,

        description: normalizeText(data.description),

        commandIds: normalizeArray(data.commandIds),

        createdAt: getTimestamp(),

        updatedAt: getTimestamp()

    };

    await putRecord(

        COMMAND_CONFIG.listStore,

        list

    );

    return cloneData(list);

}


async function getLists() {

    return getAllRecords(

        COMMAND_CONFIG.listStore

    );

}


async function updateList(id, updates) {

    const existing = await getRecord(

        COMMAND_CONFIG.listStore,

        id

    );

    if (!existing) {

        throw new CommandError(

            "فهرست پیدا نشد.",

            "LIST_NOT_FOUND"

        );

    }

    const updated = {

        ...existing,

        ...updates,

        id: existing.id,

        createdAt: existing.createdAt,

        updatedAt: getTimestamp(),

        commandIds: normalizeArray(

            updates.commandIds ?? existing.commandIds

        )

    };

    await putRecord(

        COMMAND_CONFIG.listStore,

        updated

    );

    return cloneData(updated);

}


async function deleteList(id) {

    const existing = await getRecord(

        COMMAND_CONFIG.listStore,

        id

    );

    if (!existing) {

        return false;

    }

    await deleteRecord(

        COMMAND_CONFIG.listStore,

        id

    );

    return true;

}


async function addCommandToList(listId, commandId) {

    const list = await getRecord(

        COMMAND_CONFIG.listStore,

        listId

    );

    if (!list) {

        throw new CommandError(

            "فهرست پیدا نشد.",

            "LIST_NOT_FOUND"

        );

    }

    if (!await getCommand(commandId)) {

        throw new CommandError(

            "دستور پیدا نشد.",

            "COMMAND_NOT_FOUND"

        );

    }

    const commandIds = new Set(list.commandIds || []);

    commandIds.add(commandId);

    return updateList(listId, {

        commandIds: [...commandIds]

    });

}


async function removeCommandFromList(listId, commandId) {

    const list = await getRecord(

        COMMAND_CONFIG.listStore,

        listId

    );

    if (!list) {

        throw new CommandError(

            "فهرست پیدا نشد.",

            "LIST_NOT_FOUND"

        );

    }

    return updateList(listId, {

        commandIds: (list.commandIds || []).filter(

            id => id !== commandId

        )

    });

}


/* =====================================================
   27. COMMAND STATISTICS
===================================================== */

async function getStatistics() {

    const commands = await getAllRecords(

        COMMAND_CONFIG.store

    );

    const environments = await getAllRecords(

        COMMAND_CONFIG.environmentStore

    );

    const categories = await getAllRecords(

        COMMAND_CONFIG.categoryStore

    );

    const favoriteCount = commands.filter(

        command => command.favorite

    ).length;

    const environmentStats = environments.map(environment => ({

        id: environment.id,

        name: environment.name,

        count: commands.filter(command =>

            command.environmentId === environment.id

        ).length

    }));

    const categoryStats = categories.map(category => ({

        id: category.id,

        name: category.name,

        count: commands.filter(command =>

            command.categoryId === category.id

        ).length

    }));

    return {

        total: commands.length,

        favorites: favoriteCount,

        normal: commands.length - favoriteCount,

        environments: environmentStats,

        categories: categoryStats,

        tags: (await getAllTags()).length

    };

}


/* =====================================================
   28. DUPLICATE DETECTION
===================================================== */

async function findDuplicates(commandText) {

    const normalized = normalizeText(commandText);

    const commands = await getAllRecords(

        COMMAND_CONFIG.store

    );

    return commands.filter(command =>

        normalizeText(command.command) === normalized

    );

}


/* =====================================================
   29. CLEAR FILTERS
===================================================== */

function clearFilters() {

    CommandState.searchQuery = "";

    CommandState.filters = {

        environmentId: null,

        categoryId: null,

        tag: null,

        favorite: null

    };

    applyFilters();

    return cloneData(CommandState.filteredCommands);

}


/* =====================================================
   30. INITIALIZE COMMAND ENGINE
===================================================== */

async function initCommands() {

    try {

        CommandState.commands = await getAllRecords(

            COMMAND_CONFIG.store

        );

        CommandState.initialized = true;

        applyFilters();

        CommandLogger.log(

            "Command engine initialized:",

            CommandState.commands.length

        );

        return true;

    } catch (error) {

        CommandState.initialized = false;

        CommandLogger.error(error);

        throw error;

    }

}


/* =====================================================
   31. REFRESH COMMANDS
===================================================== */

async function refreshCommands() {

    CommandState.commands = await getAllRecords(

        COMMAND_CONFIG.store

    );

    applyFilters();

    return cloneData(CommandState.filteredCommands);

}


/* =====================================================
   32. GET CURRENT STATE
===================================================== */

function getCommandState() {

    return cloneData({

        ...CommandState

    });

}


/* =====================================================
   33. PUBLIC API
===================================================== */

const Commands = {

    init: initCommands,

    create: createCommand,

    update: updateCommand,

    delete: deleteCommand,

    get: getCommand,

    getAll: getCommands,

    refresh: refreshCommands,

    search: searchCommands,

    filter: filterCommands,

    clearFilters,

    sort: setSort,

    toggleFavorite,

    getFavorites,

    getByEnvironment: getCommandsByEnvironment,

    getByCategory: getCommandsByCategory,

    getByTag: getCommandsByTag,

    getTags: getAllTags,

    getEnvironments,

    getEnvironment,

    getCategories,

    getCategory,

    createList,

    getLists,

    updateList,

    deleteList,

    addToList: addCommandToList,

    removeFromList: removeCommandFromList,

    getStatistics,

    findDuplicates,

    findReferences: findCommandReferences,

    validate: validateCommand,

    getState: getCommandState

};


/* =====================================================
   34. EXPORTS
===================================================== */

export {

    COMMAND_CONFIG,

    CommandState,

    CommandError,

    Commands,

    validateCommand,

    normalizeCommand,

    createCommand,

    updateCommand,

    deleteCommand,

    getCommand,

    getCommands,

    searchCommands,

    filterCommands,

    clearFilters,

    setSort,

    toggleFavorite,

    getFavorites,

    getCommandsByEnvironment,

    getCommandsByCategory,

    getCommandsByTag,

    getAllTags,

    createList,

    getLists,

    updateList,

    deleteList,

    addCommandToList,

    removeCommandFromList,

    getStatistics,

    findDuplicates,

    findCommandReferences,

    initCommands,

    refreshCommands,

    getCommandState

};


/* =====================================================
   END OF COMMANDS.JS
===================================================== */