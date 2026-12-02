/* =====================================================
   TERMINAL COMMANDS V5
   DATABASE SCHEMA
   File: assets/js/database/schema.js
   Version: 5.0.0
===================================================== */


/* =====================================================
   1. SCHEMA CONFIGURATION
===================================================== */

const SCHEMA_CONFIG = {

    databaseName: "TerminalCommandsDB",

    databaseVersion: 1,

    schemaVersion: "5.0.0",

    primaryKey: "id",

    autoIncrement: false,

    timestamps: true

};


/* =====================================================
   2. ENVIRONMENTS
===================================================== */

const ENVIRONMENTS_SCHEMA = {

    name: "environments",

    keyPath: "id",

    autoIncrement: false,

    indexes: [

        {
            name: "name",
            keyPath: "name",
            unique: true
        },

        {
            name: "platform",
            keyPath: "platform",
            unique: false
        }

    ],

    fields: {

        id: "string",

        name: "string",

        platform: "string",

        description: "string",

        icon: "string",

        createdAt: "string",

        updatedAt: "string"

    }

};


/* =====================================================
   3. CATEGORIES
===================================================== */

const CATEGORIES_SCHEMA = {

    name: "categories",

    keyPath: "id",

    autoIncrement: false,

    indexes: [

        {
            name: "name",
            keyPath: "name",
            unique: false
        },

        {
            name: "type",
            keyPath: "type",
            unique: false
        },

        {
            name: "parentId",
            keyPath: "parentId",
            unique: false
        }

    ],

    fields: {

        id: "string",

        name: "string",

        type: "string",

        parentId: "string|null",

        description: "string",

        color: "string",

        icon: "string",

        createdAt: "string",

        updatedAt: "string"

    }

};


/* =====================================================
   4. TAGS
===================================================== */

const TAGS_SCHEMA = {

    name: "tags",

    keyPath: "id",

    autoIncrement: false,

    indexes: [

        {
            name: "name",
            keyPath: "name",
            unique: true
        }

    ],

    fields: {

        id: "string",

        name: "string",

        color: "string",

        createdAt: "string"

    }

};


/* =====================================================
   5. COMMANDS
===================================================== */

const COMMANDS_SCHEMA = {

    name: "commands",

    keyPath: "id",

    autoIncrement: false,

    indexes: [

        {
            name: "title",
            keyPath: "title",
            unique: false
        },

        {
            name: "environmentId",
            keyPath: "environmentId",
            unique: false
        },

        {
            name: "categoryId",
            keyPath: "categoryId",
            unique: false
        },

        {
            name: "favorite",
            keyPath: "favorite",
            unique: false
        },

        {
            name: "createdAt",
            keyPath: "createdAt",
            unique: false
        },

        {
            name: "updatedAt",
            keyPath: "updatedAt",
            unique: false
        }

    ],

    fields: {

        id: "string",

        title: "string",

        command: "string",

        environmentId: "string",

        categoryId: "string",

        tags: "array",

        description: "string",

        example: "string",

        notes: "string",

        warnings: "array",

        favorite: "boolean",

        createdAt: "string",

        updatedAt: "string"

    }

};


/* =====================================================
   6. LISTS
===================================================== */

const LISTS_SCHEMA = {

    name: "lists",

    keyPath: "id",

    autoIncrement: false,

    indexes: [

        {
            name: "name",
            keyPath: "name",
            unique: false
        },

        {
            name: "createdAt",
            keyPath: "createdAt",
            unique: false
        }

    ],

    fields: {

        id: "string",

        name: "string",

        description: "string",

        commandIds: "array",

        createdAt: "string",

        updatedAt: "string"

    }

};


/* =====================================================
   7. PROJECTS
===================================================== */

const PROJECTS_SCHEMA = {

    name: "projects",

    keyPath: "id",

    autoIncrement: false,

    indexes: [

        {
            name: "title",
            keyPath: "title",
            unique: false
        },

        {
            name: "categoryId",
            keyPath: "categoryId",
            unique: false
        },

        {
            name: "status",
            keyPath: "status",
            unique: false
        },

        {
            name: "createdAt",
            keyPath: "createdAt",
            unique: false
        },

        {
            name: "updatedAt",
            keyPath: "updatedAt",
            unique: false
        }

    ],

    fields: {

        id: "string",

        title: "string",

        description: "string",

        introduction: "string",

        objectives: "array",

        requirements: "array",

        categoryId: "string",

        status: "string",

        workflow: "array",

        stepIds: "array",

        commandIds: "array",

        notes: "string",

        warnings: "array",

        problems: "array",

        solutions: "array",

        results: "string",

        experiences: "string",

        imageIds: "array",

        createdAt: "string",

        updatedAt: "string"

    }

};


/* =====================================================
   8. PROJECT STEPS
===================================================== */

const PROJECT_STEPS_SCHEMA = {

    name: "projectSteps",

    keyPath: "id",

    autoIncrement: false,

    indexes: [

        {
            name: "projectId",
            keyPath: "projectId",
            unique: false
        },

        {
            name: "order",
            keyPath: ["projectId", "order"],
            unique: false
        },

        {
            name: "status",
            keyPath: "status",
            unique: false
        }

    ],

    fields: {

        id: "string",

        projectId: "string",

        title: "string",

        description: "string",

        order: "number",

        commandIds: "array",

        notes: "string",

        warnings: "array",

        problems: "array",

        solutions: "array",

        result: "string",

        imageIds: "array",

        createdAt: "string",

        updatedAt: "string"

    }

};


/* =====================================================
   9. MEDIA
===================================================== */

const MEDIA_SCHEMA = {

    name: "media",

    keyPath: "id",

    autoIncrement: false,

    indexes: [

        {
            name: "projectId",
            keyPath: "projectId",
            unique: false
        },

        {
            name: "stepId",
            keyPath: "stepId",
            unique: false
        },

        {
            name: "type",
            keyPath: "type",
            unique: false
        }

    ],

    fields: {

        id: "string",

        projectId: "string",

        stepId: "string|null",

        name: "string",

        type: "string",

        mimeType: "string",

        size: "number",

        blob: "Blob",

        createdAt: "string"

    }

};


/* =====================================================
   10. SETTINGS
===================================================== */

const SETTINGS_SCHEMA = {

    name: "settings",

    keyPath: "id",

    autoIncrement: false,

    indexes: [

        {
            name: "key",
            keyPath: "key",
            unique: true
        }

    ],

    fields: {

        id: "string",

        key: "string",

        value: "any",

        updatedAt: "string"

    }

};


/* =====================================================
   11. METADATA
===================================================== */

const METADATA_SCHEMA = {

    name: "metadata",

    keyPath: "id",

    autoIncrement: false,

    indexes: [

        {
            name: "key",
            keyPath: "key",
            unique: true
        }

    ],

    fields: {

        id: "string",

        key: "string",

        value: "any",

        version: "string",

        updatedAt: "string"

    }

};


/* =====================================================
   12. COMPLETE DATABASE SCHEMA
===================================================== */

const DATABASE_SCHEMA = {

    environments: ENVIRONMENTS_SCHEMA,

    categories: CATEGORIES_SCHEMA,

    tags: TAGS_SCHEMA,

    commands: COMMANDS_SCHEMA,

    lists: LISTS_SCHEMA,

    projects: PROJECTS_SCHEMA,

    projectSteps: PROJECT_STEPS_SCHEMA,

    media: MEDIA_SCHEMA,

    settings: SETTINGS_SCHEMA,

    metadata: METADATA_SCHEMA

};


/* =====================================================
   13. STORE NAMES
===================================================== */

const SCHEMA_STORE_NAMES = Object.keys(

    DATABASE_SCHEMA

);


/* =====================================================
   14. GET STORE SCHEMA
===================================================== */

function getStoreSchema(storeName) {

    return DATABASE_SCHEMA[storeName] || null;

}


/* =====================================================
   15. GET STORE INDEXES
===================================================== */

function getStoreIndexes(storeName) {

    const schema = getStoreSchema(storeName);

    return schema

        ? schema.indexes

        : [];

}


/* =====================================================
   16. GET STORE FIELDS
===================================================== */

function getStoreFields(storeName) {

    const schema = getStoreSchema(storeName);

    return schema

        ? schema.fields

        : {};

}


/* =====================================================
   17. SCHEMA VALIDATION
===================================================== */

function validateSchemaRecord(storeName, record) {

    const schema = getStoreSchema(storeName);

    if (!schema) {

        return {

            valid: false,

            errors: [

                `Unknown store: ${storeName}`

            ]

        };

    }

    if (!record || typeof record !== "object" || Array.isArray(record)) {

        return {

            valid: false,

            errors: ["Record must be an object."]

        };

    }

    const errors = [];

    const fields = schema.fields;

    for (const [field, type] of Object.entries(fields)) {

        if (!(field in record)) {

            errors.push(`Missing field: ${field}`);

            continue;

        }

        const value = record[field];

        if (type === "any") continue;

        if (type === "string|null") {

            if (value !== null && typeof value !== "string") {

                errors.push(`Invalid type for ${field}`);

            }

            continue;

        }

        if (type === "Blob") {

            if (!(value instanceof Blob)) {

                errors.push(`Invalid Blob field: ${field}`);

            }

            continue;

        }

        if (type === "array") {

            if (!Array.isArray(value)) {

                errors.push(`Invalid array field: ${field}`);

            }

            continue;

        }

        if (type === "number") {

            if (typeof value !== "number" || !Number.isFinite(value)) {

                errors.push(`Invalid number field: ${field}`);

            }

            continue;

        }

        if (typeof value !== type) {

            errors.push(`Invalid type for ${field}`);

        }

    }

    if (!record.id) {

        errors.push("Record ID is required.");

    }

    return {

        valid: errors.length === 0,

        errors

    };

}


/* =====================================================
   18. SCHEMA SUMMARY
===================================================== */

function getSchemaSummary() {

    return SCHEMA_STORE_NAMES.map(storeName => {

        const schema = DATABASE_SCHEMA[storeName];

        return {

            name: storeName,

            keyPath: schema.keyPath,

            fields: Object.keys(schema.fields),

            indexes: schema.indexes.map(index => index.name)

        };

    });

}


/* =====================================================
   19. EXPORT SCHEMA
===================================================== */

function exportSchema() {

    return {

        database: SCHEMA_CONFIG.databaseName,

        databaseVersion: SCHEMA_CONFIG.databaseVersion,

        schemaVersion: SCHEMA_CONFIG.schemaVersion,

        stores: DATABASE_SCHEMA

    };

}


/* =====================================================
   20. PUBLIC SCHEMA API
===================================================== */

const SchemaManager = {

    config: SCHEMA_CONFIG,

    stores: DATABASE_SCHEMA,

    storeNames: SCHEMA_STORE_NAMES,

    getStoreSchema,

    getStoreIndexes,

    getStoreFields,

    validate: validateSchemaRecord,

    getSummary: getSchemaSummary,

    export: exportSchema

};


/* =====================================================
   21. EXPORTS
===================================================== */

export {

    SCHEMA_CONFIG,

    DATABASE_SCHEMA,

    SCHEMA_STORE_NAMES,

    ENVIRONMENTS_SCHEMA,

    CATEGORIES_SCHEMA,

    TAGS_SCHEMA,

    COMMANDS_SCHEMA,

    LISTS_SCHEMA,

    PROJECTS_SCHEMA,

    PROJECT_STEPS_SCHEMA,

    MEDIA_SCHEMA,

    SETTINGS_SCHEMA,

    METADATA_SCHEMA,

    getStoreSchema,

    getStoreIndexes,

    getStoreFields,

    validateSchemaRecord,

    getSchemaSummary,

    exportSchema,

    SchemaManager

};


/* =====================================================
   END OF SCHEMA.JS
===================================================== */
