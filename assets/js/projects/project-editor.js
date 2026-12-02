/* =====================================================
   TERMINAL-COMMANDS V5
   PROJECT EDITOR

   File:
   assets/js/projects/project-editor.js

   Version: 5.0.0
===================================================== */

import { Projects } from "./projects.js";


/* =====================================================
   1. CONFIGURATION
===================================================== */

const EDITOR_CONFIG = {

    formId: "projectEditorForm",

    containerId: "projectEditor",

    titleMaxLength: 200,

    descriptionMaxLength: 5000,

    tagMaxLength: 50,

    maxTags: 30,

    maxObjectives: 50,

    maxRequirements: 50,

    statuses: {

        draft: "پیش‌نویس",

        planning: "در حال برنامه‌ریزی",

        "in-progress": "در حال انجام",

        completed: "تکمیل‌شده",

        paused: "متوقف‌شده",

        archived: "بایگانی‌شده"

    },

    events: {

        created: "projects:created",

        updated: "projects:updated",

        cancelled: "project-editor:cancelled",

        error: "project-editor:error"

    }

};


/* =====================================================
   2. EDITOR STATE
===================================================== */

const EditorState = {

    initialized: false,

    mode: "create",

    editingId: null,

    currentProject: null,

    tags: [],

    objectives: [],

    requirements: [],

    saving: false,

    dirty: false

};


/* =====================================================
   3. UTILITIES
===================================================== */

function $(selector, root = document) {

    return root.querySelector(selector);

}


function $all(selector, root = document) {

    return [...root.querySelectorAll(selector)];

}


function normalizeText(value) {

    return String(value ?? "")

        .trim()

        .normalize("NFC");

}


function generateId() {

    return crypto.randomUUID();

}


function emit(eventName, detail = {}) {

    document.dispatchEvent(

        new CustomEvent(eventName, {

            detail

        })

    );

}


function escapeHTML(value) {

    return String(value ?? "").replace(

        /[&<>"']/g,

        character => ({

            "&": "&amp;",

            "<": "&lt;",

            ">": "&gt;",

            '"': "&quot;",

            "'": "&#039;"

        })[character]

    );

}


/* =====================================================
   4. NOTIFICATIONS
===================================================== */

function notify(message, type = "info") {

    emit("app:notification", {

        message,

        type

    });

    const container = $("#notificationContainer");

    if (!container) {

        if (type === "error") {

            console.error(message);

        }

        return;

    }

    const notification = document.createElement("div");

    notification.className = `notification notification-${type}`;

    notification.textContent = message;

    container.appendChild(notification);

    setTimeout(() => {

        notification.remove();

    }, 3500);

}


/* =====================================================
   5. FORM HTML
===================================================== */

function renderEditor(container) {

    container.innerHTML = `

        <section class="project-editor-panel" dir="rtl">

            <header class="editor-header">

                <div>

                    <h2 id="projectEditorTitle">

                        ایجاد پروژه آموزشی

                    </h2>

                    <p>

                        اطلاعات پروژه آموزشی خود را ثبت کنید.

                    </p>

                </div>

                <button

                    type="button"

                    class="btn btn-secondary"

                    id="cancelProjectEditor"

                >

                    انصراف

                </button>

            </header>


            <form

                id="projectEditorForm"

                autocomplete="off"

                novalidate

            >

                <!-- BASIC INFORMATION -->

                <section class="editor-section">

                    <h3>اطلاعات اصلی</h3>


                    <div class="form-group">

                        <label for="projectTitle">

                            عنوان پروژه *

                        </label>

                        <input

                            type="text"

                            id="projectTitle"

                            name="title"

                            maxlength="200"

                            placeholder="عنوان پروژه را وارد کنید"

                            required

                        >

                        <small class="field-error" data-error="title"></small>

                    </div>


                    <div class="form-group">

                        <label for="projectSubtitle">

                            عنوان فرعی

                        </label>

                        <input

                            type="text"

                            id="projectSubtitle"

                            name="subtitle"

                            placeholder="عنوان فرعی پروژه"

                        >

                    </div>


                    <div class="form-group">

                        <label for="projectDescription">

                            توضیحات پروژه

                        </label>

                        <textarea

                            id="projectDescription"

                            name="description"

                            rows="5"

                            maxlength="5000"

                            placeholder="درباره پروژه توضیح دهید..."

                        ></textarea>

                        <small class="field-error" data-error="description"></small>

                    </div>

                </section>


                <!-- CATEGORY -->

                <section class="editor-section">

                    <h3>دسته‌بندی و وضعیت</h3>


                    <div class="form-group">

                        <label for="projectCategory">

                            دسته‌بندی

                        </label>

                        <input

                            type="text"

                            id="projectCategory"

                            name="category"

                            list="projectCategories"

                            placeholder="مثلاً برنامه‌نویسی"

                        >

                        <datalist id="projectCategories">

                            <option value="برنامه‌نویسی">

                            <option value="هوش مصنوعی">

                            <option value="شبکه">

                            <option value="امنیت">

                            <option value="لینوکس">

                            <option value="ویندوز">

                            <option value="اندروید">

                            <option value="طراحی وب">

                            <option value="سایر">

                        </datalist>

                    </div>


                    <div class="form-group">

                        <label for="projectStatus">

                            وضعیت پروژه

                        </label>

                        <select

                            id="projectStatus"

                            name="status"

                        >

                            ${Object.entries(EDITOR_CONFIG.statuses)

                                .map(([value, label]) => `

                                    <option value="${value}">

                                        ${label}

                                    </option>

                                `).join("")}

                        </select>

                    </div>


                    <label class="checkbox-group">

                        <input

                            type="checkbox"

                            id="projectFavorite"

                            name="favorite"

                        >

                        <span>افزودن به علاقه‌مندی‌ها</span>

                    </label>

                </section>


                <!-- TAGS -->

                <section class="editor-section">

                    <h3>تگ‌ها</h3>


                    <div class="tag-input-wrapper">

                        <input

                            type="text"

                            id="projectTagInput"

                            placeholder="تگ جدید را وارد کنید"

                        >

                        <button

                            type="button"

                            id="addProjectTag"

                            class="btn btn-secondary"

                        >

                            افزودن تگ

                        </button>

                    </div>


                    <div

                        id="projectTags"

                        class="tag-list"

                    ></div>

                </section>


                <!-- OBJECTIVES -->

                <section class="editor-section">

                    <h3>اهداف پروژه</h3>


                    <div class="list-input-wrapper">

                        <input

                            type="text"

                            id="objectiveInput"

                            placeholder="هدف جدید"

                        >

                        <button

                            type="button"

                            id="addObjective"

                            class="btn btn-secondary"

                        >

                            افزودن

                        </button>

                    </div>


                    <ul

                        id="objectiveList"

                        class="editor-list"

                    ></ul>

                </section>


                <!-- REQUIREMENTS -->

                <section class="editor-section">

                    <h3>پیش‌نیازها</h3>


                    <div class="list-input-wrapper">

                        <input

                            type="text"

                            id="requirementInput"

                            placeholder="ابزار یا پیش‌نیاز جدید"

                        >

                        <button

                            type="button"

                            id="addRequirement"

                            class="btn btn-secondary"

                        >

                            افزودن

                        </button>

                    </div>


                    <ul

                        id="requirementList"

                        class="editor-list"

                    ></ul>

                </section>


                <!-- DATES -->

                <section class="editor-section">

                    <h3>زمان‌بندی</h3>


                    <div class="form-row">

                        <div class="form-group">

                            <label for="projectStartDate">

                                تاریخ شروع

                            </label>

                            <input

                                type="date"

                                id="projectStartDate"

                                name="startDate"

                            >

                        </div>


                        <div class="form-group">

                            <label for="projectCompletionDate">

                                تاریخ پایان

                            </label>

                            <input

                                type="date"

                                id="projectCompletionDate"

                                name="completionDate"

                            >

                        </div>

                    </div>

                </section>


                <!-- NOTES -->

                <section class="editor-section">

                    <h3>یادداشت‌های اولیه</h3>


                    <div class="form-group">

                        <label for="projectNotes">

                            یادداشت‌ها

                        </label>

                        <textarea

                            id="projectNotes"

                            name="notes"

                            rows="4"

                            placeholder="نکات مهم پروژه..."

                        ></textarea>

                    </div>

                </section>


                <!-- ACTIONS -->

                <footer class="editor-actions">

                    <button

                        type="submit"

                        id="saveProject"

                        class="btn btn-primary"

                    >

                        ذخیره پروژه

                    </button>


                    <button

                        type="button"

                        id="resetProjectEditor"

                        class="btn btn-secondary"

                    >

                        پاک‌کردن فرم

                    </button>

                </footer>


                <div

                    id="projectEditorError"

                    class="editor-error"

                    role="alert"

                    hidden

                ></div>

            </form>

        </section>

    `;

}


/* =====================================================
   6. TAG MANAGEMENT
===================================================== */

function addTag(value) {

    const tag = normalizeText(value);

    if (!tag) return false;

    if (tag.length > EDITOR_CONFIG.tagMaxLength) {

        notify("طول تگ بیش از حد مجاز است.", "error");

        return false;

    }

    if (EditorState.tags.length >= EDITOR_CONFIG.maxTags) {

        notify("تعداد تگ‌ها به حداکثر رسیده است.", "error");

        return false;

    }

    const exists = EditorState.tags.some(

        item => item.toLowerCase() === tag.toLowerCase()

    );

    if (exists) return false;

    EditorState.tags.push(tag);

    EditorState.dirty = true;

    renderTags();

    return true;

}


function removeTag(index) {

    EditorState.tags.splice(index, 1);

    EditorState.dirty = true;

    renderTags();

}


function renderTags() {

    const container = $("#projectTags");

    if (!container) return;

    container.innerHTML = EditorState.tags.map((tag, index) => `

        <span class="tag-item">

            ${escapeHTML(tag)}

            <button

                type="button"

                data-remove-tag="${index}"

                aria-label="حذف تگ"

            >

                ×

            </button>

        </span>

    `).join("");

}


/* =====================================================
   7. OBJECTIVES MANAGEMENT
===================================================== */

function addObjective(value) {

    const text = normalizeText(value);

    if (!text) return false;

    if (EditorState.objectives.length >= EDITOR_CONFIG.maxObjectives) {

        notify("تعداد اهداف به حداکثر رسیده است.", "error");

        return false;

    }

    if (EditorState.objectives.includes(text)) {

        return false;

    }

    EditorState.objectives.push(text);

    EditorState.dirty = true;

    renderObjectives();

    return true;

}


function removeObjective(index) {

    EditorState.objectives.splice(index, 1);

    EditorState.dirty = true;

    renderObjectives();

}


function renderObjectives() {

    const container = $("#objectiveList");

    if (!container) return;

    container.innerHTML = EditorState.objectives.map((item, index) => `

        <li>

            <span>${escapeHTML(item)}</span>

            <button

                type="button"

                data-remove-objective="${index}"

                aria-label="حذف هدف"

            >

                ×

            </button>

        </li>

    `).join("");

}


/* =====================================================
   8. REQUIREMENTS MANAGEMENT
===================================================== */

function addRequirement(value) {

    const text = normalizeText(value);

    if (!text) return false;

    if (EditorState.requirements.length >= EDITOR_CONFIG.maxRequirements) {

        notify("تعداد پیش‌نیازها به حداکثر رسیده است.", "error");

        return false;

    }

    if (EditorState.requirements.includes(text)) {

        return false;

    }

    EditorState.requirements.push(text);

    EditorState.dirty = true;

    renderRequirements();

    return true;

}


function removeRequirement(index) {

    EditorState.requirements.splice(index, 1);

    EditorState.dirty = true;

    renderRequirements();

}


function renderRequirements() {

    const container = $("#requirementList");

    if (!container) return;

    container.innerHTML = EditorState.requirements.map((item, index) => `

        <li>

            <span>${escapeHTML(item)}</span>

            <button

                type="button"

                data-remove-requirement="${index}"

                aria-label="حذف پیش‌نیاز"

            >

                ×

            </button>

        </li>

    `).join("");

}


/* =====================================================
   9. RENDER COLLECTIONS
===================================================== */

function renderCollections() {

    renderTags();

    renderObjectives();

    renderRequirements();

}


/* =====================================================
   10. READ FORM DATA
===================================================== */

function readForm() {

    const form = $("#projectEditorForm");

    if (!form) {

        throw new Error("Project editor form not found.");

    }

    const formData = new FormData(form);

    return {

        title: normalizeText(formData.get("title")),

        subtitle: normalizeText(formData.get("subtitle")),

        description: normalizeText(formData.get("description")),

        category: normalizeText(formData.get("category")),

        status: formData.get("status"),

        favorite: $("#projectFavorite").checked,

        tags: [...EditorState.tags],

        objectives: [...EditorState.objectives],

        requirements: [...EditorState.requirements],

        startDate: formData.get("startDate") || null,

        completionDate: formData.get("completionDate") || null,

        notes: normalizeText(formData.get("notes"))

    };

}


/* =====================================================
   11. VALIDATION
===================================================== */

function validateForm(data) {

    const errors = {};

    if (!data.title) {

        errors.title = "عنوان پروژه الزامی است.";

    }

    if (data.title.length > EDITOR_CONFIG.titleMaxLength) {

        errors.title = "عنوان پروژه بیش از حد طولانی است.";

    }

    if (

        data.description.length >

        EDITOR_CONFIG.descriptionMaxLength

    ) {

        errors.description = "توضیحات بیش از حد طولانی است.";

    }

    if (!Object.hasOwn(EDITOR_CONFIG.statuses, data.status)) {

        errors.status = "وضعیت پروژه نامعتبر است.";

    }

    if (

        data.startDate &&

        data.completionDate &&

        data.completionDate < data.startDate

    ) {

        errors.completionDate = "تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد.";

    }

    return {

        valid: Object.keys(errors).length === 0,

        errors

    };

}


/* =====================================================
   12. SHOW VALIDATION ERRORS
===================================================== */

function showErrors(errors = {}) {

    $all(".field-error").forEach(element => {

        element.textContent = "";

    });

    Object.entries(errors).forEach(([field, message]) => {

        const element = $(`[data-error="${field}"]`);

        if (element) {

            element.textContent = message;

        }

    });

    const errorBox = $("#projectEditorError");

    if (errorBox) {

        const messages = Object.values(errors);

        errorBox.hidden = messages.length === 0;

        errorBox.textContent = messages.join(" ");

    }

}


/* =====================================================
   13. POPULATE FORM
===================================================== */

function populateForm(project) {

    const form = $("#projectEditorForm");

    if (!form) return;

    form.elements.title.value = project.title || "";

    form.elements.subtitle.value = project.subtitle || "";

    form.elements.description.value = project.description || "";

    form.elements.category.value = project.category || "";

    form.elements.status.value = project.status || "draft";

    form.elements.favorite.checked = Boolean(project.favorite);

    form.elements.startDate.value = project.startDate || "";

    form.elements.completionDate.value = project.completionDate || "";

    form.elements.notes.value = project.notes || "";

    EditorState.tags = [...(project.tags || [])];

    EditorState.objectives = [...(project.objectives || [])];

    EditorState.requirements = [...(project.requirements || [])];

    renderCollections();

}


/* =====================================================
   14. RESET FORM
===================================================== */

function resetEditor() {

    const form = $("#projectEditorForm");

    form?.reset();

    EditorState.tags = [];

    EditorState.objectives = [];

    EditorState.requirements = [];

    EditorState.dirty = false;

    showErrors({});

    renderCollections();

}


/* =====================================================
   15. SET EDITOR MODE
===================================================== */

function setMode(mode, project = null) {

    EditorState.mode = mode;

    EditorState.currentProject = project;

    EditorState.editingId = project?.id || null;

    const title = $("#projectEditorTitle");

    const saveButton = $("#saveProject");

    if (mode === "edit") {

        title.textContent = "ویرایش پروژه آموزشی";

        saveButton.textContent = "ذخیره تغییرات";

        populateForm(project);

    } else {

        title.textContent = "ایجاد پروژه آموزشی";

        saveButton.textContent = "ذخیره پروژه";

        resetEditor();

    }

}


/* =====================================================
   16. SAVE PROJECT
===================================================== */

async function saveProject(event) {

    event?.preventDefault();

    if (EditorState.saving) return;

    try {

        EditorState.saving = true;

        const saveButton = $("#saveProject");

        saveButton.disabled = true;

        saveButton.textContent = "در حال ذخیره...";

        const data = readForm();

        const validation = validateForm(data);

        if (!validation.valid) {

            showErrors(validation.errors);

            notify("لطفاً اطلاعات فرم را بررسی کنید.", "error");

            return;

        }

        let project;

        if (EditorState.mode === "edit") {

            project = await Projects.update(

                EditorState.editingId,

                data

            );

            emit("project-editor:updated", {

                project

            });

            notify("پروژه با موفقیت ویرایش شد.", "success");

        } else {

            project = await Projects.create(data);

            emit("project-editor:created", {

                project

            });

            notify("پروژه جدید با موفقیت ایجاد شد.", "success");

        }

        EditorState.currentProject = project;

        EditorState.editingId = project.id;

        EditorState.mode = "edit";

        EditorState.dirty = false;

        setMode("edit", project);

        emit("project-editor:saved", {

            project

        });

        return project;

    } catch (error) {

        console.error("[ProjectEditor]", error);

        notify(

            error.message || "ذخیره پروژه ناموفق بود.",

            "error"

        );

        emit(EDITOR_CONFIG.events.error, {

            error

        });

        throw error;

    } finally {

        EditorState.saving = false;

        const saveButton = $("#saveProject");

        if (saveButton) {

            saveButton.disabled = false;

            saveButton.textContent =

                EditorState.mode === "edit"

                    ? "ذخیره تغییرات"

                    : "ذخیره پروژه";

        }

    }

}


/* =====================================================
   17. OPEN EDITOR
===================================================== */

async function openEditor(projectId = null) {

    if (projectId) {

        const project = await Projects.get(projectId);

        if (!project) {

            notify("پروژه موردنظر پیدا نشد.", "error");

            return false;

        }

        setMode("edit", project);

    } else {

        setMode("create");

    }

    const container = $("#projectEditor");

    if (container) {

        container.hidden = false;

        container.scrollIntoView({

            behavior: "smooth",

            block: "start"

        });

    }

    emit("project-editor:opened", {

        mode: EditorState.mode,

        projectId

    });

    return true;

}


/* =====================================================
   18. CLOSE EDITOR
===================================================== */

function closeEditor(force = false) {

    if (

        EditorState.dirty &&

        !force &&

        !confirm("تغییرات ذخیره‌نشده هستند. آیا خارج می‌شوید؟")

    ) {

        return false;

    }

    const container = $("#projectEditor");

    if (container) {

        container.hidden = true;

    }

    resetEditor();

    EditorState.mode = "create";

    EditorState.editingId = null;

    EditorState.currentProject = null;

    emit(EDITOR_CONFIG.events.cancelled);

    return true;

}


/* =====================================================
   19. EVENT BINDINGS
===================================================== */

function bindEvents(container) {

    container.addEventListener("submit", event => {

        if (event.target.id === EDITOR_CONFIG.formId) {

            saveProject(event);

        }

    });


    container.addEventListener("click", event => {

        const target = event.target;


        if (target.closest("#cancelProjectEditor")) {

            closeEditor();

            return;

        }


        if (target.closest("#resetProjectEditor")) {

            if (confirm("تمام اطلاعات فرم پاک شود؟")) {

                resetEditor();

            }

            return;

        }


        if (target.closest("#addProjectTag")) {

            const input = $("#projectTagInput", container);

            if (addTag(input.value)) {

                input.value = "";

            }

            return;

        }


        if (target.closest("#addObjective")) {

            const input = $("#objectiveInput", container);

            if (addObjective(input.value)) {

                input.value = "";

            }

            return;

        }


        if (target.closest("#addRequirement")) {

            const input = $("#requirementInput", container);

            if (addRequirement(input.value)) {

                input.value = "";

            }

            return;

        }


        const removeTagButton = target.closest("[data-remove-tag]");

        if (removeTagButton) {

            removeTag(Number(removeTagButton.dataset.removeTag));

            return;

        }


        const removeObjectiveButton = target.closest("[data-remove-objective]");

        if (removeObjectiveButton) {

            removeObjective(Number(

                removeObjectiveButton.dataset.removeObjective

            ));

            return;

        }


        const removeRequirementButton = target.closest("[data-remove-requirement]");

        if (removeRequirementButton) {

            removeRequirement(Number(

                removeRequirementButton.dataset.removeRequirement

            ));

        }

    });


    container.addEventListener("input", event => {

        if (event.target.closest("#projectEditorForm")) {

            EditorState.dirty = true;

        }

    });


    container.addEventListener("change", event => {

        if (event.target.closest("#projectEditorForm")) {

            EditorState.dirty = true;

        }

    });


    container.addEventListener("keydown", event => {

        if (event.key !== "Enter") return;

        const target = event.target;

        if (

            target.id === "projectTagInput" ||

            target.id === "objectiveInput" ||

            target.id === "requirementInput"

        ) {

            event.preventDefault();

            if (target.id === "projectTagInput") {

                addTag(target.value);

            }

            if (target.id === "objectiveInput") {

                addObjective(target.value);

            }

            if (target.id === "requirementInput") {

                addRequirement(target.value);

            }

            target.value = "";

        }

    });

}


/* =====================================================
   20. INITIALIZATION
===================================================== */

function initProjectEditor(options = {}) {

    if (EditorState.initialized) {

        return EditorAPI;

    }

    const container = document.getElementById(

        options.containerId || EDITOR_CONFIG.containerId

    );

    if (!container) {

        throw new Error(

            "Project editor container not found."

        );

    }

    renderEditor(container);

    bindEvents(container);

    EditorState.initialized = true;

    return EditorAPI;

}


/* =====================================================
   21. PUBLIC API
===================================================== */

const EditorAPI = {

    init: initProjectEditor,

    open: openEditor,

    close: closeEditor,

    save: saveProject,

    reset: resetEditor,

    addTag,

    removeTag,

    addObjective,

    removeObjective,

    addRequirement,

    removeRequirement,

    getState() {

        return structuredClone(EditorState);

    }

};


/* =====================================================
   22. EXPORTS
===================================================== */

export {

    EDITOR_CONFIG,

    EditorState,

    initProjectEditor,

    openEditor,

    closeEditor,

    saveProject,

    resetEditor,

    addTag,

    removeTag,

    addObjective,

    removeObjective,

    addRequirement,

    removeRequirement

};

export default EditorAPI;


/* =====================================================
   END OF PROJECT-EDITOR.JS
===================================================== */