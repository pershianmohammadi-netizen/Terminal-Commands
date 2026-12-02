/* =====================================================
   TERMINAL-COMMANDS V5
   COMMAND EDITOR

   File:
   assets/js/commands/command-editor.js

   Version: 5.0.0
===================================================== */

import {
    Commands,
    CommandError
} from "./commands.js";


/* =====================================================
   1. CONFIGURATION
===================================================== */

const EDITOR_CONFIG = {

    formId: "command-form",

    modalId: "command-editor-modal",

    titleInput: "command-title",

    commandInput: "command-text",

    environmentInput: "command-environment",

    categoryInput: "command-category",

    tagsInput: "command-tags",

    descriptionInput: "command-description",

    exampleInput: "command-example",

    notesInput: "command-notes",

    warningsInput: "command-warnings",

    favoriteInput: "command-favorite",

    saveButton: "command-save",

    cancelButton: "command-cancel",

    closeButton: "command-close",

    maxTitleLength: 150,

    maxCommandLength: 10000,

    maxDescriptionLength: 10000,

    debug: false

};


/* =====================================================
   2. EDITOR STATE
===================================================== */

const EditorState = {

    mode: "create",

    editingId: null,

    initialized: false,

    submitting: false,

    tags: [],

    warnings: [],

    errors: []

};


/* =====================================================
   3. LOGGER
===================================================== */

const EditorLogger = {

    log(...args) {

        if (EDITOR_CONFIG.debug) {

            console.log("[TCV5 Command Editor]", ...args);

        }

    },

    error(...args) {

        console.error("[TCV5 Command Editor]", ...args);

    }

};


/* =====================================================
   4. ERROR CLASS
===================================================== */

class CommandEditorError extends Error {

    constructor(message, code = "EDITOR_ERROR") {

        super(message);

        this.name = "CommandEditorError";

        this.code = code;

    }

}


/* =====================================================
   5. DOM HELPERS
===================================================== */

function getElement(id) {

    return document.getElementById(id);

}


function getForm() {

    const form = getElement(EDITOR_CONFIG.formId);

    if (!form) {

        throw new CommandEditorError(

            "فرم مدیریت دستور پیدا نشد.",

            "FORM_NOT_FOUND"

        );

    }

    return form;

}


function getValue(id) {

    const element = getElement(id);

    return element ? element.value.trim() : "";

}


function setValue(id, value = "") {

    const element = getElement(id);

    if (element) {

        element.value = value ?? "";

    }

}


function setChecked(id, checked = false) {

    const element = getElement(id);

    if (element) {

        element.checked = Boolean(checked);

    }

}


function isChecked(id) {

    const element = getElement(id);

    return element ? element.checked : false;

}


/* =====================================================
   6. UTILITIES
===================================================== */

function normalizeText(value) {

    return String(value ?? "")

        .trim()

        .normalize("NFC");

}


function normalizeArray(value) {

    if (Array.isArray(value)) {

        return [...new Set(

            value

                .map(normalizeText)

                .filter(Boolean)

        )];

    }

    return [];

}


function escapeHTML(value) {

    return String(value ?? "")

        .replaceAll("&", "&amp;")

        .replaceAll("<", "&lt;")

        .replaceAll(">", "&gt;")

        .replaceAll('"', "&quot;")

        .replaceAll("'", "&#039;");

}


/* =====================================================
   7. NOTIFICATIONS
===================================================== */

function notify(message, type = "info") {

    const notification = document.createElement("div");

    notification.className = `notification notification-${type}`;

    notification.textContent = message;

    notification.setAttribute("role", "status");

    notification.setAttribute("aria-live", "polite");

    document.body.appendChild(notification);

    requestAnimationFrame(() => {

        notification.classList.add("show");

    });

    setTimeout(() => {

        notification.classList.remove("show");

        setTimeout(() => {

            notification.remove();

        }, 300);

    }, 3000);

}


/* =====================================================
   8. FORM DATA
===================================================== */

function collectFormData() {

    return {

        title: getValue(EDITOR_CONFIG.titleInput),

        command: getValue(EDITOR_CONFIG.commandInput),

        environmentId: getValue(EDITOR_CONFIG.environmentInput),

        categoryId: getValue(EDITOR_CONFIG.categoryInput),

        tags: [...EditorState.tags],

        description: getValue(EDITOR_CONFIG.descriptionInput),

        example: getValue(EDITOR_CONFIG.exampleInput),

        notes: getValue(EDITOR_CONFIG.notesInput),

        warnings: [...EditorState.warnings],

        favorite: isChecked(EDITOR_CONFIG.favoriteInput)

    };

}


/* =====================================================
   9. VALIDATION
===================================================== */

function validateForm(data = collectFormData()) {

    const errors = [];

    if (!data.title) {

        errors.push({

            field: EDITOR_CONFIG.titleInput,

            message: "عنوان دستور الزامی است."

        });

    }

    if (data.title.length > EDITOR_CONFIG.maxTitleLength) {

        errors.push({

            field: EDITOR_CONFIG.titleInput,

            message: "عنوان بیش از حد طولانی است."

        });

    }

    if (!data.command) {

        errors.push({

            field: EDITOR_CONFIG.commandInput,

            message: "متن دستور الزامی است."

        });

    }

    if (data.command.length > EDITOR_CONFIG.maxCommandLength) {

        errors.push({

            field: EDITOR_CONFIG.commandInput,

            message: "متن دستور بیش از حد طولانی است."

        });

    }

    if (

        data.description.length >

        EDITOR_CONFIG.maxDescriptionLength

    ) {

        errors.push({

            field: EDITOR_CONFIG.descriptionInput,

            message: "توضیحات بیش از حد طولانی است."

        });

    }

    if (!data.environmentId) {

        errors.push({

            field: EDITOR_CONFIG.environmentInput,

            message: "انتخاب محیط اجرا الزامی است."

        });

    }

    if (!data.categoryId) {

        errors.push({

            field: EDITOR_CONFIG.categoryInput,

            message: "انتخاب دسته‌بندی الزامی است."

        });

    }

    return {

        valid: errors.length === 0,

        errors

    };

}


/* =====================================================
   10. DISPLAY VALIDATION ERRORS
===================================================== */

function clearValidationErrors() {

    document.querySelectorAll(".field-error").forEach(element => {

        element.classList.remove("field-error");

    });

    document.querySelectorAll(".validation-message").forEach(element => {

        element.remove();

    });

}


function displayValidationErrors(errors) {

    clearValidationErrors();

    errors.forEach(error => {

        const field = getElement(error.field);

        if (!field) return;

        field.classList.add("field-error");

        const message = document.createElement("small");

        message.className = "validation-message";

        message.textContent = error.message;

        field.insertAdjacentElement("afterend", message);

    });

    if (errors.length > 0) {

        getElement(errors[0].field)?.focus();

    }

}


/* =====================================================
   11. TAG MANAGEMENT
===================================================== */

function addTag(value) {

    const tag = normalizeText(value);

    if (!tag) return false;

    if (EditorState.tags.includes(tag)) {

        return false;

    }

    EditorState.tags.push(tag);

    renderTags();

    return true;

}


function removeTag(tag) {

    EditorState.tags = EditorState.tags.filter(

        item => item !== tag

    );

    renderTags();

}


function renderTags() {

    const container = getElement("command-tags-container");

    if (!container) return;

    container.replaceChildren();

    EditorState.tags.forEach(tag => {

        const item = document.createElement("span");

        item.className = "tag-item";

        const label = document.createElement("span");

        label.textContent = tag;

        const button = document.createElement("button");

        button.type = "button";

        button.textContent = "×";

        button.setAttribute("aria-label", `حذف تگ ${tag}`);

        button.addEventListener("click", () => {

            removeTag(tag);

        });

        item.append(label, button);

        container.appendChild(item);

    });

}


/* =====================================================
   12. WARNING MANAGEMENT
===================================================== */

function addWarning(value) {

    const warning = normalizeText(value);

    if (!warning) return false;

    if (EditorState.warnings.includes(warning)) {

        return false;

    }

    EditorState.warnings.push(warning);

    renderWarnings();

    return true;

}


function removeWarning(warning) {

    EditorState.warnings = EditorState.warnings.filter(

        item => item !== warning

    );

    renderWarnings();

}


function renderWarnings() {

    const container = getElement("command-warnings-container");

    if (!container) return;

    container.replaceChildren();

    EditorState.warnings.forEach(warning => {

        const item = document.createElement("div");

        item.className = "warning-item";

        const text = document.createElement("span");

        text.textContent = warning;

        const button = document.createElement("button");

        button.type = "button";

        button.textContent = "×";

        button.setAttribute("aria-label", "حذف هشدار");

        button.addEventListener("click", () => {

            removeWarning(warning);

        });

        item.append(text, button);

        container.appendChild(item);

    });

}


/* =====================================================
   13. ADD TAG FROM INPUT
===================================================== */

function handleTagInput(event) {

    const input = event.target;

    if (event.key !== "Enter") return;

    event.preventDefault();

    if (addTag(input.value)) {

        input.value = "";

    }

}


/* =====================================================
   14. ADD WARNING FROM INPUT
===================================================== */

function handleWarningInput(event) {

    const input = event.target;

    if (event.key !== "Enter") return;

    event.preventDefault();

    if (addWarning(input.value)) {

        input.value = "";

    }

}


/* =====================================================
   15. LOAD ENVIRONMENTS
===================================================== */

async function loadEnvironments() {

    const select = getElement(

        EDITOR_CONFIG.environmentInput

    );

    if (!select) return;

    const environments = await Commands.getEnvironments();

    const currentValue = select.value;

    select.replaceChildren();

    const placeholder = document.createElement("option");

    placeholder.value = "";

    placeholder.textContent = "انتخاب محیط اجرا";

    select.appendChild(placeholder);

    environments.forEach(environment => {

        const option = document.createElement("option");

        option.value = environment.id;

        option.textContent = environment.name;

        select.appendChild(option);

    });

    select.value = currentValue;

}


/* =====================================================
   16. LOAD CATEGORIES
===================================================== */

async function loadCategories() {

    const select = getElement(

        EDITOR_CONFIG.categoryInput

    );

    if (!select) return;

    const categories = await Commands.getCategories();

    const currentValue = select.value;

    select.replaceChildren();

    const placeholder = document.createElement("option");

    placeholder.value = "";

    placeholder.textContent = "انتخاب دسته‌بندی";

    select.appendChild(placeholder);

    categories.forEach(category => {

        const option = document.createElement("option");

        option.value = category.id;

        option.textContent = category.name;

        select.appendChild(option);

    });

    select.value = currentValue;

}


/* =====================================================
   17. LOAD EDIT DATA
===================================================== */

async function loadCommand(id) {

    const command = await Commands.get(id);

    if (!command) {

        throw new CommandEditorError(

            "دستور موردنظر پیدا نشد.",

            "COMMAND_NOT_FOUND"

        );

    }

    await loadEnvironments();

    await loadCategories();

    setValue(

        EDITOR_CONFIG.titleInput,

        command.title

    );

    setValue(

        EDITOR_CONFIG.commandInput,

        command.command

    );

    setValue(

        EDITOR_CONFIG.environmentInput,

        command.environmentId

    );

    setValue(

        EDITOR_CONFIG.categoryInput,

        command.categoryId

    );

    setValue(

        EDITOR_CONFIG.descriptionInput,

        command.description

    );

    setValue(

        EDITOR_CONFIG.exampleInput,

        command.example

    );

    setValue(

        EDITOR_CONFIG.notesInput,

        command.notes

    );

    setChecked(

        EDITOR_CONFIG.favoriteInput,

        command.favorite

    );

    EditorState.tags = normalizeArray(command.tags);

    EditorState.warnings = normalizeArray(command.warnings);

    renderTags();

    renderWarnings();

    EditorState.mode = "edit";

    EditorState.editingId = id;

    updateEditorTitle();

    return command;

}


/* =====================================================
   18. EDITOR TITLE
===================================================== */

function updateEditorTitle() {

    const title = getElement("command-editor-title");

    if (!title) return;

    title.textContent = EditorState.mode === "edit"

        ? "ویرایش دستور"

        : "افزودن دستور جدید";

}


/* =====================================================
   19. RESET FORM
===================================================== */

function resetForm() {

    const form = getElement(EDITOR_CONFIG.formId);

    if (form) {

        form.reset();

    }

    EditorState.tags = [];

    EditorState.warnings = [];

    EditorState.errors = [];

    EditorState.mode = "create";

    EditorState.editingId = null;

    clearValidationErrors();

    renderTags();

    renderWarnings();

    updateEditorTitle();

}


/* =====================================================
   20. OPEN EDITOR
===================================================== */

async function openEditor(id = null) {

    resetForm();

    await loadEnvironments();

    await loadCategories();

    if (id) {

        await loadCommand(id);

    }

    const modal = getElement(EDITOR_CONFIG.modalId);

    if (modal) {

        modal.hidden = false;

        modal.classList.add("active");

        modal.setAttribute("aria-hidden", "false");

    }

    setTimeout(() => {

        getElement(EDITOR_CONFIG.titleInput)?.focus();

    }, 50);

}


/* =====================================================
   21. CLOSE EDITOR
===================================================== */

function closeEditor() {

    if (EditorState.submitting) return;

    const modal = getElement(EDITOR_CONFIG.modalId);

    if (modal) {

        modal.classList.remove("active");

        modal.hidden = true;

        modal.setAttribute("aria-hidden", "true");

    }

    resetForm();

}


/* =====================================================
   22. SET LOADING
===================================================== */

function setLoading(loading) {

    const button = getElement(EDITOR_CONFIG.saveButton);

    if (!button) return;

    button.disabled = loading;

    button.textContent = loading

        ? "در حال ذخیره..."

        : "ذخیره دستور";

}


/* =====================================================
   23. SAVE COMMAND
===================================================== */

async function saveCommand() {

    if (EditorState.submitting) return null;

    clearValidationErrors();

    const data = collectFormData();

    const validation = validateForm(data);

    if (!validation.valid) {

        EditorState.errors = validation.errors;

        displayValidationErrors(validation.errors);

        return null;

    }

    EditorState.submitting = true;

    setLoading(true);

    try {

        let result;

        if (EditorState.mode === "edit") {

            result = await Commands.update(

                EditorState.editingId,

                data

            );

            notify(

                "دستور با موفقیت ویرایش شد.",

                "success"

            );

        } else {

            result = await Commands.create(data);

            notify(

                "دستور جدید با موفقیت ثبت شد.",

                "success"

            );

        }

        closeEditor();

        document.dispatchEvent(

            new CustomEvent("commands:updated", {

                detail: {

                    command: result,

                    mode: EditorState.mode

                }

            })

        );

        return result;

    } catch (error) {

        EditorLogger.error(error);

        notify(

            error.message || "خطا در ذخیره دستور.",

            "error"

        );

        return null;

    } finally {

        EditorState.submitting = false;

        setLoading(false);

    }

}


/* =====================================================
   24. EVENT LISTENERS
===================================================== */

function bindEvents() {

    const form = getElement(EDITOR_CONFIG.formId);

    if (form) {

        form.addEventListener("submit", event => {

            event.preventDefault();

            saveCommand();

        });

    }

    const cancelButton = getElement(

        EDITOR_CONFIG.cancelButton

    );

    cancelButton?.addEventListener("click", closeEditor);

    const closeButton = getElement(

        EDITOR_CONFIG.closeButton

    );

    closeButton?.addEventListener("click", closeEditor);

    const tagInput = getElement(EDITOR_CONFIG.tagsInput);

    tagInput?.addEventListener("keydown", handleTagInput);

    const warningInput = getElement(

        EDITOR_CONFIG.warningsInput

    );

    warningInput?.addEventListener(

        "keydown",

        handleWarningInput

    );

    const modal = getElement(EDITOR_CONFIG.modalId);

    modal?.addEventListener("click", event => {

        if (event.target === modal) {

            closeEditor();

        }

    });

    document.addEventListener("keydown", event => {

        if (event.key === "Escape" && modal?.classList.contains("active")) {

            closeEditor();

        }

    });

}


/* =====================================================
   25. INITIALIZE EDITOR
===================================================== */

async function initCommandEditor() {

    if (EditorState.initialized) {

        return true;

    }

    try {

        bindEvents();

        await loadEnvironments();

        await loadCategories();

        EditorState.initialized = true;

        EditorLogger.log("Command editor initialized.");

        return true;

    } catch (error) {

        EditorLogger.error(error);

        throw error;

    }

}


/* =====================================================
   26. PUBLIC API
===================================================== */

const CommandEditor = {

    init: initCommandEditor,

    open: openEditor,

    close: closeEditor,

    save: saveCommand,

    reset: resetForm,

    load: loadCommand,

    addTag,

    removeTag,

    addWarning,

    removeWarning,

    validate: validateForm,

    getState() {

        return structuredClone(EditorState);

    }

};


/* =====================================================
   27. EXPORTS
===================================================== */

export {

    EDITOR_CONFIG,

    EditorState,

    CommandEditorError,

    CommandEditor,

    initCommandEditor,

    openEditor,

    closeEditor,

    saveCommand,

    resetForm,

    loadCommand,

    validateForm,

    addTag,

    removeTag,

    addWarning,

    removeWarning

};


/* =====================================================
   END OF COMMAND-EDITOR.JS
===================================================== */


---

۲. ساختار HTML موردنیاز

برای عملکرد صحیح این فایل، باید فرم زیر در index.html وجود داشته باشد.

<!-- COMMAND EDITOR MODAL -->

<div
    id="command-editor-modal"
    class="modal"
    hidden
    aria-hidden="true"
>

    <div class="modal-content">

        <div class="modal-header">

            <h2 id="command-editor-title">
                افزودن دستور جدید
            </h2>

            <button
                type="button"
                id="command-close"
            >
                ×
            </button>

        </div>


        <form id="command-form">

            <!-- TITLE -->

            <div class="form-group">

                <label for="command-title">
                    عنوان دستور
                </label>

                <input
                    type="text"
                    id="command-title"
                    maxlength="150"
                    required
                >

            </div>


            <!-- COMMAND -->

            <div class="form-group">

                <label for="command-text">
                    دستور ترمینال
                </label>

                <textarea
                    id="command-text"
                    rows="4"
                    required
                ></textarea>

            </div>


            <!-- ENVIRONMENT -->

            <div class="form-group">

                <label for="command-environment">
                    محیط اجرا
                </label>

                <select
                    id="command-environment"
                    required
                ></select>

            </div>


            <!-- CATEGORY -->

            <div class="form-group">

                <label for="command-category">
                    دسته‌بندی
                </label>

                <select
                    id="command-category"
                    required
                ></select>

            </div>


            <!-- TAGS -->

            <div class="form-group">

                <label for="command-tags">
                    تگ‌ها
                </label>

                <input
                    type="text"
                    id="command-tags"
                    placeholder="تگ را وارد کنید و Enter بزنید"
                >

                <div id="command-tags-container"></div>

            </div>


            <!-- DESCRIPTION -->

            <div class="form-group">

                <label for="command-description">
                    توضیحات
                </label>

                <textarea
                    id="command-description"
                    rows="4"
                ></textarea>

            </div>


            <!-- EXAMPLE -->

            <div class="form-group">

                <label for="command-example">
                    مثال کاربردی
                </label>

                <textarea
                    id="command-example"
                    rows="3"
                ></textarea>

            </div>


            <!-- NOTES -->

            <div class="form-group">

                <label for="command-notes">
                    نکات جانبی
                </label>

                <textarea
                    id="command-notes"
                    rows="3"
                ></textarea>

            </div>


            <!-- WARNINGS -->

            <div class="form-group">

                <label for="command-warnings">
                    هشدارها
                </label>

                <input
                    type="text"
                    id="command-warnings"
                    placeholder="هشدار را وارد کنید و Enter بزنید"
                >

                <div id="command-warnings-container"></div>

            </div>


            <!-- FAVORITE -->

            <div class="form-group">

                <label>

                    <input
                        type="checkbox"
                        id="command-favorite"
                    >

                    افزودن به علاقه‌مندی‌ها

                </label>

            </div>


            <!-- ACTIONS -->

            <div class="form-actions">

                <button
                    type="submit"
                    id="command-save"
                >
                    ذخیره دستور
                </button>

                <button
                    type="button"
                    id="command-cancel"
                >
                    انصراف
                </button>

            </div>

        </form>

    </div>

</div>