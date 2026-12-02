/* =====================================================
   TERMINAL-COMMANDS V5
   PROJECT DATABASE LAYER

   File:
   assets/js/projects/project-db.js

   Version: 5.0.0
===================================================== */

import { db } from "../database/db.js";


/* =====================================================
   1. CONFIGURATION
===================================================== */

const PROJECT_DB_CONFIG = {

    stores: {

        projects: "projects",

        steps: "projectSteps",

        media: "media",

        commands: "commands"

    },

    debug: false

};


/* =====================================================
   2. ERROR CLASS
===================================================== */

class ProjectDBError extends Error {

    constructor(message, code = "PROJECT_DB_ERROR") {

        super(message);

        this.name = "ProjectDBError";

        this.code = code;

    }

}


/* =====================================================
   3. LOGGER
===================================================== */

const Logger = {

    log(...args) {

        if (PROJECT_DB_CONFIG.debug) {

            console.log("[TCV5 ProjectDB]", ...args);

        }

    },

    error(...args) {

        console.error("[TCV5 ProjectDB]", ...args);

    }

};


/* =====================================================
   4. DATABASE VALIDATION
===================================================== */

function validateDatabase() {

    if (!db?.transaction) {

        throw new ProjectDBError(

            "IndexedDB connection is unavailable.",

            "DATABASE_UNAVAILABLE"

        );

    }

}


/* =====================================================
   5. STORE VALIDATION
===================================================== */

function validateStore(storeName) {

    validateDatabase();

    if (!db.objectStoreNames.contains(storeName)) {

        throw new ProjectDBError(

            `Object Store "${storeName}" does not exist.`,

            "STORE_NOT_FOUND"

        );

    }

}


/* =====================================================
   6. TRANSACTION HELPER
===================================================== */

function createTransaction(storeNames, mode = "readonly") {

    validateDatabase();

    for (const name of storeNames) {

        validateStore(name);

    }

    return db.transaction(

        storeNames,

        mode

    );

}


/* =====================================================
   7. REQUEST HELPER
===================================================== */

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


/* =====================================================
   8. TRANSACTION COMPLETION
===================================================== */

function transactionResult(transaction) {

    return new Promise((resolve, reject) => {

        transaction.oncomplete = () => {

            resolve(true);

        };

        transaction.onerror = () => {

            reject(

                transaction.error ||

                new Error("Transaction failed.")

            );

        };

        transaction.onabort = () => {

            reject(

                transaction.error ||

                new Error("Transaction aborted.")

            );

        };

    });

}


/* =====================================================
   9. BASIC STORE OPERATIONS
===================================================== */

async function getAllFromStore(storeName) {

    const transaction = createTransaction(

        [storeName],

        "readonly"

    );

    const completion = transactionResult(transaction);

    const request = transaction

        .objectStore(storeName)

        .getAll();

    const result = await requestResult(request);

    await completion;

    return result;

}


async function getFromStore(storeName, id) {

    if (!id) return null;

    const transaction = createTransaction(

        [storeName],

        "readonly"

    );

    const completion = transactionResult(transaction);

    const request = transaction

        .objectStore(storeName)

        .get(id);

    const result = await requestResult(request);

    await completion;

    return result ?? null;

}


async function putInStore(storeName, data) {

    const transaction = createTransaction(

        [storeName],

        "readwrite"

    );

    const completion = transactionResult(transaction);

    const request = transaction

        .objectStore(storeName)

        .put(data);

    const result = await requestResult(request);

    await completion;

    return result;

}


async function deleteFromStore(storeName, id) {

    const transaction = createTransaction(

        [storeName],

        "readwrite"

    );

    const completion = transactionResult(transaction);

    transaction

        .objectStore(storeName)

        .delete(id);

    await completion;

    return true;

}


/* =====================================================
   10. PROJECT OPERATIONS
===================================================== */

async function createProject(project) {

    if (!project?.id) {

        throw new ProjectDBError(

            "Project ID is required.",

            "INVALID_PROJECT"

        );

    }

    const transaction = createTransaction(

        [PROJECT_DB_CONFIG.stores.projects],

        "readwrite"

    );

    const completion = transactionResult(transaction);

    const request = transaction

        .objectStore(PROJECT_DB_CONFIG.stores.projects)

        .add(project);

    await requestResult(request);

    await completion;

    Logger.log("Project created:", project.id);

    return project;

}


async function getProject(id) {

    return getFromStore(

        PROJECT_DB_CONFIG.stores.projects,

        id

    );

}


async function getAllProjects() {

    return getAllFromStore(

        PROJECT_DB_CONFIG.stores.projects

    );

}


async function updateProject(project) {

    if (!project?.id) {

        throw new ProjectDBError(

            "Project ID is required.",

            "INVALID_PROJECT"

        );

    }

    const existing = await getProject(project.id);

    if (!existing) {

        throw new ProjectDBError(

            "Project not found.",

            "PROJECT_NOT_FOUND"

        );

    }

    return putInStore(

        PROJECT_DB_CONFIG.stores.projects,

        project

    );

}


/* =====================================================
   11. PROJECT STEPS
===================================================== */

async function createStep(step) {

    if (!step?.id || !step?.projectId) {

        throw new ProjectDBError(

            "Step ID and Project ID are required.",

            "INVALID_STEP"

        );

    }

    const transaction = createTransaction(

        [

            PROJECT_DB_CONFIG.stores.projects,

            PROJECT_DB_CONFIG.stores.steps

        ],

        "readwrite"

    );

    const completion = transactionResult(transaction);

    const projectsStore = transaction.objectStore(

        PROJECT_DB_CONFIG.stores.projects

    );

    const stepsStore = transaction.objectStore(

        PROJECT_DB_CONFIG.stores.steps

    );

    const projectRequest = projectsStore.get(step.projectId);

    const project = await requestResult(projectRequest);

    if (!project) {

        transaction.abort();

        throw new ProjectDBError(

            "Parent project not found.",

            "PROJECT_NOT_FOUND"

        );

    }

    const stepRequest = stepsStore.add(step);

    await requestResult(stepRequest);

    project.stepIds = [

        ...(project.stepIds || []),

        step.id

    ];

    project.updatedAt = new Date().toISOString();

    projectsStore.put(project);

    await completion;

    return step;

}


async function getStep(id) {

    return getFromStore(

        PROJECT_DB_CONFIG.stores.steps,

        id

    );

}


async function getProjectSteps(projectId) {

    const transaction = createTransaction(

        [PROJECT_DB_CONFIG.stores.steps],

        "readonly"

    );

    const completion = transactionResult(transaction);

    const index = transaction

        .objectStore(PROJECT_DB_CONFIG.stores.steps)

        .index("projectId");

    const request = index.getAll(projectId);

    const steps = await requestResult(request);

    await completion;

    return steps.sort(

        (a, b) => (a.order ?? 0) - (b.order ?? 0)

    );

}


async function updateStep(step) {

    if (!step?.id) {

        throw new ProjectDBError(

            "Step ID is required."

        );

    }

    const existing = await getStep(step.id);

    if (!existing) {

        throw new ProjectDBError(

            "Step not found.",

            "STEP_NOT_FOUND"

        );

    }

    if (existing.projectId !== step.projectId) {

        throw new ProjectDBError(

            "Changing a step's parent project is not supported.",

            "PROJECT_MISMATCH"

        );

    }

    return putInStore(

        PROJECT_DB_CONFIG.stores.steps,

        step

    );

}


async function deleteStep(id) {

    const step = await getStep(id);

    if (!step) return false;

    const transaction = createTransaction(

        [

            PROJECT_DB_CONFIG.stores.projects,

            PROJECT_DB_CONFIG.stores.steps

        ],

        "readwrite"

    );

    const completion = transactionResult(transaction);

    const projectsStore = transaction.objectStore(

        PROJECT_DB_CONFIG.stores.projects

    );

    const stepsStore = transaction.objectStore(

        PROJECT_DB_CONFIG.stores.steps

    );

    const project = await requestResult(

        projectsStore.get(step.projectId)

    );

    stepsStore.delete(id);

    if (project) {

        project.stepIds = (project.stepIds || []).filter(

            stepId => stepId !== id

        );

        project.updatedAt = new Date().toISOString();

        projectsStore.put(project);

    }

    await completion;

    return true;

}


/* =====================================================
   12. PROJECT MEDIA
===================================================== */

async function addMedia(media) {

    if (!media?.id || !media?.projectId) {

        throw new ProjectDBError(

            "Media ID and Project ID are required.",

            "INVALID_MEDIA"

        );

    }

    const project = await getProject(media.projectId);

    if (!project) {

        throw new ProjectDBError(

            "Project not found.",

            "PROJECT_NOT_FOUND"

        );

    }

    return putInStore(

        PROJECT_DB_CONFIG.stores.media,

        media

    );

}


async function getProjectMedia(projectId) {

    const transaction = createTransaction(

        [PROJECT_DB_CONFIG.stores.media],

        "readonly"

    );

    const completion = transactionResult(transaction);

    const index = transaction

        .objectStore(PROJECT_DB_CONFIG.stores.media)

        .index("projectId");

    const request = index.getAll(projectId);

    const result = await requestResult(request);

    await completion;

    return result;

}


async function deleteMedia(id) {

    return deleteFromStore(

        PROJECT_DB_CONFIG.stores.media,

        id

    );

}


/* =====================================================
   13. PROJECT DETAILS
===================================================== */

async function getProjectDetails(projectId) {

    const transaction = createTransaction(

        [

            PROJECT_DB_CONFIG.stores.projects,

            PROJECT_DB_CONFIG.stores.steps,

            PROJECT_DB_CONFIG.stores.media

        ],

        "readonly"

    );

    const completion = transactionResult(transaction);

    const projectsStore = transaction.objectStore(

        PROJECT_DB_CONFIG.stores.projects

    );

    const stepsStore = transaction.objectStore(

        PROJECT_DB_CONFIG.stores.steps

    );

    const mediaStore = transaction.objectStore(

        PROJECT_DB_CONFIG.stores.media

    );

    const projectRequest = projectsStore.get(projectId);

    const stepsRequest = stepsStore

        .index("projectId")

        .getAll(projectId);

    const mediaRequest = mediaStore

        .index("projectId")

        .getAll(projectId);

    const [project, steps, media] = await Promise.all([

        requestResult(projectRequest),

        requestResult(stepsRequest),

        requestResult(mediaRequest)

    ]);

    await completion;

    if (!project) return null;

    return {

        ...project,

        steps: steps.sort(

            (a, b) => (a.order ?? 0) - (b.order ?? 0)

        ),

        media

    };

}


/* =====================================================
   14. DELETE PROJECT WITH RELATIONS
===================================================== */

async function deleteProject(id, options = {}) {

    const {

        deleteSteps = true,

        deleteMedia = true

    } = options;

    const storeNames = [

        PROJECT_DB_CONFIG.stores.projects

    ];

    if (deleteSteps) {

        storeNames.push(

            PROJECT_DB_CONFIG.stores.steps

        );

    }

    if (deleteMedia) {

        storeNames.push(

            PROJECT_DB_CONFIG.stores.media

        );

    }

    const transaction = createTransaction(

        storeNames,

        "readwrite"

    );

    const completion = transactionResult(transaction);

    const projectsStore = transaction.objectStore(

        PROJECT_DB_CONFIG.stores.projects

    );

    const project = await requestResult(

        projectsStore.get(id)

    );

    if (!project) {

        transaction.abort();

        throw new ProjectDBError(

            "Project not found.",

            "PROJECT_NOT_FOUND"

        );

    }

    projectsStore.delete(id);

    if (deleteSteps) {

        const stepsStore = transaction.objectStore(

            PROJECT_DB_CONFIG.stores.steps

        );

        const steps = await requestResult(

            stepsStore.index("projectId").getAll(id)

        );

        for (const step of steps) {

            stepsStore.delete(step.id);

        }

    }

    if (deleteMedia) {

        const mediaStore = transaction.objectStore(

            PROJECT_DB_CONFIG.stores.media

        );

        const media = await requestResult(

            mediaStore.index("projectId").getAll(id)

        );

        for (const item of media) {

            mediaStore.delete(item.id);

        }

    }

    await completion;

    Logger.log("Project deleted:", id);

    return true;

}


/* =====================================================
   15. SEARCH PROJECTS
===================================================== */

async function searchProjects(query = "") {

    const normalized = String(query)

        .trim()

        .toLocaleLowerCase();

    const projects = await getAllProjects();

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

            ...(project.tags || [])

        ];

        return searchable.some(value =>

            String(value ?? "")

                .toLocaleLowerCase()

                .includes(normalized)

        );

    });

}


/* =====================================================
   16. COUNT OPERATIONS
===================================================== */

async function countProjects() {

    const transaction = createTransaction(

        [PROJECT_DB_CONFIG.stores.projects],

        "readonly"

    );

    const completion = transactionResult(transaction);

    const count = await requestResult(

        transaction

            .objectStore(PROJECT_DB_CONFIG.stores.projects)

            .count()

    );

    await completion;

    return count;

}


async function countProjectSteps(projectId) {

    const transaction = createTransaction(

        [PROJECT_DB_CONFIG.stores.steps],

        "readonly"

    );

    const completion = transactionResult(transaction);

    const count = await requestResult(

        transaction

            .objectStore(PROJECT_DB_CONFIG.stores.steps)

            .index("projectId")

            .count(projectId)

    );

    await completion;

    return count;

}


async function countProjectMedia(projectId) {

    const transaction = createTransaction(

        [PROJECT_DB_CONFIG.stores.media],

        "readonly"

    );

    const completion = transactionResult(transaction);

    const count = await requestResult(

        transaction

            .objectStore(PROJECT_DB_CONFIG.stores.media)

            .index("projectId")

            .count(projectId)

    );

    await completion;

    return count;

}


/* =====================================================
   17. PROJECT COMMAND REFERENCES
===================================================== */

async function getProjectCommands(projectId) {

    const project = await getProject(projectId);

    if (!project) return [];

    const commandIds = project.commandIds || [];

    if (!commandIds.length) return [];

    const transaction = createTransaction(

        [PROJECT_DB_CONFIG.stores.commands],

        "readonly"

    );

    const completion = transactionResult(transaction);

    const store = transaction.objectStore(

        PROJECT_DB_CONFIG.stores.commands

    );

    const results = await Promise.all(

        commandIds.map(id =>

            requestResult(store.get(id))

        )

    );

    await completion;

    return results.filter(Boolean);

}


/* =====================================================
   18. CLEAR PROJECT DATA
===================================================== */

async function clearProjectData(projectId) {

    return deleteProject(projectId, {

        deleteSteps: true,

        deleteMedia: true

    });

}


/* =====================================================
   19. PUBLIC API
===================================================== */

const ProjectDB = {

    createProject,

    getProject,

    getAllProjects,

    updateProject,

    deleteProject,

    createStep,

    getStep,

    getProjectSteps,

    updateStep,

    deleteStep,

    addMedia,

    getProjectMedia,

    deleteMedia,

    getProjectDetails,

    searchProjects,

    countProjects,

    countProjectSteps,

    countProjectMedia,

    getProjectCommands,

    clearProjectData

};


/* =====================================================
   20. EXPORTS
===================================================== */

export {

    PROJECT_DB_CONFIG,

    ProjectDBError,

    ProjectDB,

    createProject,

    getProject,

    getAllProjects,

    updateProject,

    deleteProject,

    createStep,

    getStep,

    getProjectSteps,

    updateStep,

    deleteStep,

    addMedia,

    getProjectMedia,

    deleteMedia,

    getProjectDetails,

    searchProjects,

    countProjects,

    countProjectSteps,

    countProjectMedia,

    getProjectCommands,

    clearProjectData

};


/* =====================================================
   END OF PROJECT-DB.JS
===================================================== */