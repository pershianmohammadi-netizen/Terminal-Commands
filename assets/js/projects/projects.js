/* =====================================================
   TERMINAL-COMMANDS V5
   LEARNING PROJECTS MANAGER

   File:
   assets/js/projects/projects.js

   Version: 5.0.0
===================================================== */

import { db } from "../database/db.js";


/* =====================================================
   1. CONFIGURATION
===================================================== */

const PROJECT_CONFIG = {

    storeName: "projects",

    stepStore: "projectSteps",

    commandStore: "commands",

    mediaStore: "media",

    maxTitleLength: 200,

    maxDescriptionLength: 5000,

    defaultStatus: "draft",

    statuses: [

        "draft",

        "planning",

        "in-progress",

        "completed",

        "paused",

        "archived"

    ],

    debug: false

};


/* =====================================================
   2. STATE
===================================================== */

const ProjectState = {

    initialized: false,

    loading: false,

    projects: [],

    totalProjects: 0,

    lastUpdated: null,

    filters: {

        category: null,

        status: null,

        favorite: null

    }

};


/* =====================================================
   3. ERROR CLASS
===================================================== */

class ProjectError extends Error {

    constructor(message, code = "PROJECT_ERROR") {

        super(message);

        this.name = "ProjectError";

        this.code = code;

    }

}


/* =====================================================
   4. LOGGER
===================================================== */

const Logger = {

    log(...args) {

        if (PROJECT_CONFIG.debug) {

            console.log("[TCV5 Projects]", ...args);

        }

    },

    error(...args) {

        console.error("[TCV5 Projects]", ...args);

    }

};


/* =====================================================
   5. UTILITIES
===================================================== */

function normalizeText(value) {

    return String(value ?? "")

        .trim()

        .normalize("NFC");

}


function generateId() {

    if (crypto.randomUUID) {

        return crypto.randomUUID();

    }

    return (

        Date.now().toString(36) +

        Math.random().toString(36).slice(2)

    );

}


function now() {

    return new Date().toISOString();

}


function emit(eventName, detail = {}) {

    document.dispatchEvent(

        new CustomEvent(eventName, {

            detail

        })

    );

}


function clone(value) {

    return structuredClone(value);

}


/* =====================================================
   6. VALIDATION
===================================================== */

function validateProject(data) {

    const errors = [];

    if (!data.title) {

        errors.push("عنوان پروژه الزامی است.");

    }

    if (data.title.length > PROJECT_CONFIG.maxTitleLength) {

        errors.push("عنوان پروژه بیش از حد طولانی است.");

    }

    if (

        data.description.length >

        PROJECT_CONFIG.maxDescriptionLength

    ) {

        errors.push("توضیحات پروژه بیش از حد طولانی است.");

    }

    if (!PROJECT_CONFIG.statuses.includes(data.status)) {

        errors.push("وضعیت پروژه نامعتبر است.");

    }

    return {

        valid: errors.length === 0,

        errors

    };

}


/* =====================================================
   7. DATABASE HELPERS
===================================================== */

function getStore(storeName, mode = "readonly") {

    if (!db?.transaction) {

        throw new ProjectError(

            "اتصال به IndexedDB برقرار نیست.",

            "DATABASE_UNAVAILABLE"

        );

    }

    const transaction = db.transaction(

        storeName,

        mode

    );

    return transaction.objectStore(storeName);

}


function requestResult(request) {

    return new Promise((resolve, reject) => {

        request.onsuccess = () => {

            resolve(request.result);

        };

        request.onerror = () => {

            reject(request.error);

        };

    });

}


function transactionResult(transaction) {

    return new Promise((resolve, reject) => {

        transaction.oncomplete = () => resolve(true);

        transaction.onerror = () => reject(

            transaction.error

        );

        transaction.onabort = () => reject(

            transaction.error ||

            new Error("Transaction aborted.")

        );

    });

}


/* =====================================================
   8. GET ALL PROJECTS
===================================================== */

async function getAll(options = {}) {

    try {

        const {

            includeArchived = true,

            sort = true

        } = options;

        const store = getStore(

            PROJECT_CONFIG.storeName

        );

        let projects = await requestResult(

            store.getAll()

        );

        if (!includeArchived) {

            projects = projects.filter(

                project => project.status !== "archived"

            );

        }

        if (sort) {

            projects.sort((a, b) => {

                return (

                    new Date(b.updatedAt) -

                    new Date(a.updatedAt)

                );

            });

        }

        ProjectState.projects = projects;

        ProjectState.totalProjects = projects.length;

        ProjectState.lastUpdated = now();

        return projects;

    } catch (error) {

        Logger.error(error);

        throw error;

    }

}


/* =====================================================
   9. GET PROJECT BY ID
===================================================== */

async function get(id) {

    if (!id) return null;

    const store = getStore(

        PROJECT_CONFIG.storeName

    );

    return requestResult(

        store.get(id)

    );

}


/* =====================================================
   10. CREATE PROJECT
===================================================== */

async function create(data = {}) {

    const project = {

        id: generateId(),

        title: normalizeText(data.title),

        subtitle: normalizeText(data.subtitle),

        description: normalizeText(data.description),

        category: normalizeText(data.category),

        tags: Array.isArray(data.tags)

            ? [...new Set(data.tags.map(normalizeText).filter(Boolean))]

            : [],

        status: data.status || PROJECT_CONFIG.defaultStatus,

        favorite: Boolean(data.favorite),

        cover: data.cover || null,

        objectives: Array.isArray(data.objectives)

            ? data.objectives

            : [],

        requirements: Array.isArray(data.requirements)

            ? data.requirements

            : [],

        commandIds: Array.isArray(data.commandIds)

            ? [...new Set(data.commandIds)]

            : [],

        stepIds: [],

        notes: normalizeText(data.notes),

        results: normalizeText(data.results),

        experiences: normalizeText(data.experiences),

        startDate: data.startDate || null,

        completionDate: data.completionDate || null,

        createdAt: now(),

        updatedAt: now()

    };

    const validation = validateProject(project);

    if (!validation.valid) {

        throw new ProjectError(

            validation.errors.join(" "),

            "VALIDATION_ERROR"

        );

    }

    const store = getStore(

        PROJECT_CONFIG.storeName,

        "readwrite"

    );

    const transaction = store.transaction;

    const completion = transactionResult(transaction);

    store.add(project);

    await completion;

    ProjectState.projects.push(project);

    ProjectState.totalProjects++;

    emit("projects:created", {

        project

    });

    Logger.log("Project created:", project.id);

    return project;

}


/* =====================================================
   11. UPDATE PROJECT
===================================================== */

async function update(id, changes = {}) {

    const existing = await get(id);

    if (!existing) {

        throw new ProjectError(

            "پروژه پیدا نشد.",

            "PROJECT_NOT_FOUND"

        );

    }

    const updated = {

        ...existing,

        title: changes.title !== undefined

            ? normalizeText(changes.title)

            : existing.title,

        subtitle: changes.subtitle !== undefined

            ? normalizeText(changes.subtitle)

            : existing.subtitle,

        description: changes.description !== undefined

            ? normalizeText(changes.description)

            : existing.description,

        category: changes.category !== undefined

            ? normalizeText(changes.category)

            : existing.category,

        tags: changes.tags !== undefined

            ? [...new Set(changes.tags.map(normalizeText).filter(Boolean))]

            : existing.tags,

        status: changes.status ?? existing.status,

        favorite: changes.favorite !== undefined

            ? Boolean(changes.favorite)

            : existing.favorite,

        cover: changes.cover !== undefined

            ? changes.cover

            : existing.cover,

        objectives: changes.objectives ?? existing.objectives,

        requirements: changes.requirements ?? existing.requirements,

        commandIds: changes.commandIds !== undefined

            ? [...new Set(changes.commandIds)]

            : existing.commandIds,

        notes: changes.notes !== undefined

            ? normalizeText(changes.notes)

            : existing.notes,

        results: changes.results !== undefined

            ? normalizeText(changes.results)

            : existing.results,

        experiences: changes.experiences !== undefined

            ? normalizeText(changes.experiences)

            : existing.experiences,

        startDate: changes.startDate !== undefined

            ? changes.startDate

            : existing.startDate,

        completionDate: changes.completionDate !== undefined

            ? changes.completionDate

            : existing.completionDate,

        updatedAt: now()

    };

    const validation = validateProject(updated);

    if (!validation.valid) {

        throw new ProjectError(

            validation.errors.join(" "),

            "VALIDATION_ERROR"

        );

    }

    const store = getStore(

        PROJECT_CONFIG.storeName,

        "readwrite"

    );

    const transaction = store.transaction;

    const completion = transactionResult(transaction);

    store.put(updated);

    await completion;

    const index = ProjectState.projects.findIndex(

        item => item.id === id

    );

    if (index !== -1) {

        ProjectState.projects[index] = updated;

    }

    emit("projects:updated", {

        project: updated

    });

    return updated;

}


/* =====================================================
   12. DELETE PROJECT
===================================================== */

async function remove(id, options = {}) {

    const {

        deleteRelatedSteps = true,

        deleteRelatedMedia = true

    } = options;

    const project = await get(id);

    if (!project) {

        throw new ProjectError(

            "پروژه پیدا نشد.",

            "PROJECT_NOT_FOUND"

        );

    }

    const storeNames = [PROJECT_CONFIG.storeName];

    if (deleteRelatedSteps) {

        storeNames.push(PROJECT_CONFIG.stepStore);

    }

    if (deleteRelatedMedia) {

        storeNames.push(PROJECT_CONFIG.mediaStore);

    }

    const transaction = db.transaction(

        storeNames,

        "readwrite"

    );

    const completion = transactionResult(transaction);

    transaction.objectStore(

        PROJECT_CONFIG.storeName

    ).delete(id);

    if (deleteRelatedSteps) {

        const stepsStore = transaction.objectStore(

            PROJECT_CONFIG.stepStore

        );

        const steps = await requestResult(

            stepsStore.getAll()

        );

        for (const step of steps) {

            if (step.projectId === id) {

                stepsStore.delete(step.id);

            }

        }

    }

    if (deleteRelatedMedia) {

        const mediaStore = transaction.objectStore(

            PROJECT_CONFIG.mediaStore

        );

        const media = await requestResult(

            mediaStore.getAll()

        );

        for (const item of media) {

            if (item.projectId === id) {

                mediaStore.delete(item.id);

            }

        }

    }

    await completion;

    ProjectState.projects = ProjectState.projects.filter(

        item => item.id !== id

    );

    ProjectState.totalProjects = Math.max(

        0,

        ProjectState.totalProjects - 1

    );

    emit("projects:deleted", {

        id,

        project

    });

    return true;

}


/* =====================================================
   13. SEARCH PROJECTS
===================================================== */

async function search(query = "") {

    const normalized = normalizeText(query)

        .toLocaleLowerCase();

    const projects = await getAll();

    if (!normalized) return projects;

    return projects.filter(project => {

        const searchable = [

            project.title,

            project.subtitle,

            project.description,

            project.category,

            project.notes,

            project.results,

            project.experiences,

            ...(project.tags || []),

            ...(project.objectives || []),

            ...(project.requirements || [])

        ];

        return searchable.some(value => {

            return String(value ?? "")

                .toLocaleLowerCase()

                .includes(normalized);

        });

    });

}


/* =====================================================
   14. FILTER PROJECTS
===================================================== */

async function filter(filters = {}) {

    const projects = await getAll();

    return projects.filter(project => {

        if (

            filters.category &&

            project.category !== filters.category

        ) {

            return false;

        }

        if (

            filters.status &&

            project.status !== filters.status

        ) {

            return false;

        }

        if (

            filters.favorite !== undefined &&

            Boolean(project.favorite) !== filters.favorite

        ) {

            return false;

        }

        if (filters.tags?.length) {

            const hasTags = filters.tags.every(tag =>

                project.tags.includes(tag)

            );

            if (!hasTags) return false;

        }

        return true;

    });

}


/* =====================================================
   15. GET PROJECT WITH DETAILS
===================================================== */

async function getDetails(id) {

    const project = await get(id);

    if (!project) return null;

    const transaction = db.transaction(

        [

            PROJECT_CONFIG.stepStore,

            PROJECT_CONFIG.mediaStore

        ],

        "readonly"

    );

    const stepsRequest = transaction

        .objectStore(PROJECT_CONFIG.stepStore)

        .getAll();

    const mediaRequest = transaction

        .objectStore(PROJECT_CONFIG.mediaStore)

        .getAll();

    const [steps, media] = await Promise.all([

        requestResult(stepsRequest),

        requestResult(mediaRequest)

    ]);

    return {

        ...project,

        steps: steps.filter(

            step => step.projectId === id

        ),

        media: media.filter(

            item => item.projectId === id

        )

    };

}


/* =====================================================
   16. COUNT STEPS
===================================================== */

async function countSteps(projectId) {

    const store = getStore(

        PROJECT_CONFIG.stepStore

    );

    const steps = await requestResult(

        store.getAll()

    );

    return steps.filter(

        step => step.projectId === projectId

    ).length;

}


/* =====================================================
   17. GET PROJECTS WITH STEP COUNTS
===================================================== */

async function getAllWithCounts() {

    const projects = await getAll();

    const store = getStore(

        PROJECT_CONFIG.stepStore

    );

    const steps = await requestResult(

        store.getAll()

    );

    return projects.map(project => {

        const count = steps.filter(

            step => step.projectId === project.id

        ).length;

        return {

            ...project,

            stepCount: count

        };

    });

}


/* =====================================================
   18. TOGGLE FAVORITE
===================================================== */

async function toggleFavorite(id) {

    const project = await get(id);

    if (!project) {

        throw new ProjectError(

            "پروژه پیدا نشد."

        );

    }

    return update(id, {

        favorite: !project.favorite

    });

}


/* =====================================================
   19. UPDATE STATUS
===================================================== */

async function updateStatus(id, status) {

    if (!PROJECT_CONFIG.statuses.includes(status)) {

        throw new ProjectError(

            "وضعیت انتخاب‌شده معتبر نیست."

        );

    }

    const changes = {

        status

    };

    if (status === "completed") {

        changes.completionDate = now();

    }

    return update(id, changes);

}


/* =====================================================
   20. DUPLICATE PROJECT
===================================================== */

async function duplicate(id) {

    const original = await get(id);

    if (!original) {

        throw new ProjectError(

            "پروژه پیدا نشد."

        );

    }

    const {

        id: oldId,

        createdAt,

        updatedAt,

        ...data

    } = original;

    const copy = await create({

        ...data,

        title: `${original.title} - نسخه کپی`,

        status: "draft",

        favorite: false,

        stepIds: [],

        commandIds: [...(original.commandIds || [])]

    });

    emit("projects:duplicated", {

        originalId: oldId,

        project: copy

    });

    return copy;

}


/* =====================================================
   21. GET FAVORITES
===================================================== */

async function getFavorites() {

    const projects = await getAll();

    return projects.filter(

        project => project.favorite

    );

}


/* =====================================================
   22. GET STATISTICS
===================================================== */

async function getStatistics() {

    const projects = await getAll();

    const statistics = {

        total: projects.length,

        draft: 0,

        planning: 0,

        inProgress: 0,

        completed: 0,

        paused: 0,

        archived: 0,

        favorites: 0

    };

    for (const project of projects) {

        if (project.status === "draft") {

            statistics.draft++;

        }

        if (project.status === "planning") {

            statistics.planning++;

        }

        if (project.status === "in-progress") {

            statistics.inProgress++;

        }

        if (project.status === "completed") {

            statistics.completed++;

        }

        if (project.status === "paused") {

            statistics.paused++;

        }

        if (project.status === "archived") {

            statistics.archived++;

        }

        if (project.favorite) {

            statistics.favorites++;

        }

    }

    return statistics;

}


/* =====================================================
   23. REORDER PROJECTS
===================================================== */

async function reorder(ids = []) {

    const projects = await getAll();

    const knownIds = new Set(

        projects.map(project => project.id)

    );

    const uniqueIds = [...new Set(ids)];

    if (uniqueIds.some(id => !knownIds.has(id))) {

        throw new ProjectError(

            "شناسه یکی از پروژه‌ها معتبر نیست."

        );

    }

    const transaction = db.transaction(

        PROJECT_CONFIG.storeName,

        "readwrite"

    );

    const store = transaction.objectStore(

        PROJECT_CONFIG.storeName

    );

    const completion = transactionResult(transaction);

    uniqueIds.forEach((id, index) => {

        const project = projects.find(

            item => item.id === id

        );

        store.put({

            ...project,

            order: index,

            updatedAt: now()

        });

    });

    await completion;

    return getAll();

}


/* =====================================================
   24. INITIALIZE
===================================================== */

async function initProjects() {

    if (ProjectState.initialized) {

        return true;

    }

    try {

        ProjectState.loading = true;

        await getAll();

        ProjectState.initialized = true;

        Logger.log("Projects initialized.");

        return true;

    } finally {

        ProjectState.loading = false;

    }

}


/* =====================================================
   25. PUBLIC API
===================================================== */

const Projects = {

    init: initProjects,

    create,

    update,

    delete: remove,

    get,

    getAll,

    getDetails,

    getAllWithCounts,

    search,

    filter,

    countSteps,

    toggleFavorite,

    updateStatus,

    duplicate,

    getFavorites,

    getStatistics,

    reorder,

    getState() {

        return clone(ProjectState);

    }

};


/* =====================================================
   26. EXPORTS
===================================================== */

export {

    PROJECT_CONFIG,

    ProjectState,

    ProjectError,

    Projects,

    initProjects,

    create,

    update,

    remove,

    get,

    getAll,

    getDetails,

    getAllWithCounts,

    search,

    filter,

    countSteps,

    toggleFavorite,

    updateStatus,

    duplicate,

    getFavorites,

    getStatistics,

    reorder

};


/* =====================================================
   END OF PROJECTS.JS
===================================================== */