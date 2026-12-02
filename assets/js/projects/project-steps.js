/* =====================================================
   TERMINAL-COMMANDS V5
   PROJECT STEPS MANAGER

   File:
   assets/js/projects/project-steps.js

   Version: 5.0.0
===================================================== */

import { ProjectDB } from "./project-db.js";


/* =====================================================
   1. CONFIGURATION
===================================================== */

const STEPS_CONFIG = {

    containerId: "projectSteps",

    maxTitleLength: 200,

    maxDescriptionLength: 10000,

    maxCommands: 100,

    maxNotes: 100,

    statuses: {

        pending: "در انتظار",

        "in-progress": "در حال انجام",

        completed: "تکمیل‌شده",

        skipped: "ردشده"

    },

    events: {

        created: "project-step:created",

        updated: "project-step:updated",

        deleted: "project-step:deleted",

        reordered: "project-step:reordered",

        selected: "project-step:selected",

        error: "project-step:error"

    }

};


/* =====================================================
   2. STATE
===================================================== */

const StepsState = {

    initialized: false,

    projectId: null,

    steps: [],

    currentStep: null,

    editingId: null,

    loading: false,

    saving: false,

    viewMode: "timeline"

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


function generateId() {

    return crypto.randomUUID();

}


function normalizeText(value) {

    return String(value ?? "")

        .trim()

        .normalize("NFC");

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


function emit(eventName, detail = {}) {

    document.dispatchEvent(

        new CustomEvent(eventName, {

            detail

        })

    );

}


function notify(message, type = "info") {

    emit("app:notification", {

        message,

        type

    });

    const container = $("#notificationContainer");

    if (!container) {

        if (type === "error") console.error(message);

        return;

    }

    const element = document.createElement("div");

    element.className = `notification notification-${type}`;

    element.textContent = message;

    container.appendChild(element);

    setTimeout(() => element.remove(), 3500);

}


function formatDate(value) {

    if (!value) return "ثبت نشده";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {

        return "نامشخص";

    }

    return new Intl.DateTimeFormat("fa-IR", {

        dateStyle: "medium",

        timeStyle: "short"

    }).format(date);

}


/* =====================================================
   4. VALIDATION
===================================================== */

function validateStep(data) {

    const errors = {};

    if (!data.title) {

        errors.title = "عنوان مرحله الزامی است.";

    }

    if (data.title.length > STEPS_CONFIG.maxTitleLength) {

        errors.title = "عنوان مرحله بیش از حد طولانی است.";

    }

    if (

        data.description.length >

        STEPS_CONFIG.maxDescriptionLength

    ) {

        errors.description = "توضیحات بیش از حد طولانی است.";

    }

    if (!Object.hasOwn(STEPS_CONFIG.statuses, data.status)) {

        errors.status = "وضعیت مرحله نامعتبر است.";

    }

    if (data.commands.length > STEPS_CONFIG.maxCommands) {

        errors.commands = "تعداد دستورات بیش از حد مجاز است.";

    }

    return {

        valid: Object.keys(errors).length === 0,

        errors

    };

}


/* =====================================================
   5. EDITOR HTML
===================================================== */

function renderStepEditor() {

    return `

        <section class="step-editor" dir="rtl">

            <header class="step-editor-header">

                <h3 id="stepEditorTitle">

                    افزودن مرحله جدید

                </h3>

                <button

                    type="button"

                    class="btn btn-secondary"

                    data-step-action="close-editor"

                >

                    بستن

                </button>

            </header>


            <form id="projectStepForm" novalidate>

                <div class="form-group">

                    <label for="stepTitle">

                        عنوان مرحله *

                    </label>

                    <input

                        id="stepTitle"

                        name="title"

                        type="text"

                        maxlength="200"

                        required

                    >

                    <small data-error="title"></small>

                </div>


                <div class="form-group">

                    <label for="stepDescription">

                        توضیحات

                    </label>

                    <textarea

                        id="stepDescription"

                        name="description"

                        rows="5"

                    ></textarea>

                </div>


                <div class="form-group">

                    <label for="stepStatus">

                        وضعیت مرحله

                    </label>

                    <select id="stepStatus" name="status">

                        ${Object.entries(STEPS_CONFIG.statuses)

                            .map(([value, label]) => `

                                <option value="${value}">

                                    ${label}

                                </option>

                            `).join("")}

                    </select>

                </div>


                <div class="form-group">

                    <label for="stepCommands">

                        دستورات ترمینال

                    </label>

                    <textarea

                        id="stepCommands"

                        name="commands"

                        rows="5"

                        dir="ltr"

                        placeholder="دستورات استفاده‌شده را ثبت کنید..."

                    ></textarea>

                    <small>

                        هر دستور را در یک خط وارد کنید.

                        این دستورات اجرا نمی‌شوند.

                    </small>

                </div>


                <div class="form-group">

                    <label for="stepCommandReferences">

                        شناسه دستورات Command Library

                    </label>

                    <textarea

                        id="stepCommandReferences"

                        name="commandReferences"

                        rows="3"

                        dir="ltr"

                        placeholder="شناسه هر دستور در یک خط"

                    ></textarea>

                </div>


                <div class="form-group">

                    <label for="stepNotes">

                        نکات جانبی

                    </label>

                    <textarea

                        id="stepNotes"

                        name="notes"

                        rows="3"

                    ></textarea>

                </div>


                <div class="form-group">

                    <label for="stepWarnings">

                        هشدارها و محدودیت‌ها

                    </label>

                    <textarea

                        id="stepWarnings"

                        name="warnings"

                        rows="3"

                    ></textarea>

                </div>


                <div class="form-group">

                    <label for="stepProblems">

                        مشکلات

                    </label>

                    <textarea

                        id="stepProblems"

                        name="problems"

                        rows="3"

                    ></textarea>

                </div>


                <div class="form-group">

                    <label for="stepSolutions">

                        راه‌حل‌ها

                    </label>

                    <textarea

                        id="stepSolutions"

                        name="solutions"

                        rows="3"

                    ></textarea>

                </div>


                <div class="form-group">

                    <label for="stepResult">

                        نتیجه مرحله

                    </label>

                    <textarea

                        id="stepResult"

                        name="result"

                        rows="3"

                    ></textarea>

                </div>


                <footer class="editor-actions">

                    <button

                        type="submit"

                        class="btn btn-primary"

                        id="saveStepButton"

                    >

                        ذخیره مرحله

                    </button>

                    <button

                        type="button"

                        class="btn btn-secondary"

                        data-step-action="close-editor"

                    >

                        انصراف

                    </button>

                </footer>

            </form>

        </section>

    `;

}


/* =====================================================
   6. MAIN HTML
===================================================== */

function renderMain() {

    const container = document.getElementById(

        STEPS_CONFIG.containerId

    );

    if (!container) {

        throw new Error("Project steps container not found.");

    }

    container.innerHTML = `

        <section class="project-steps-module" dir="rtl">

            <header class="steps-header">

                <div>

                    <h3>مراحل پروژه</h3>

                    <p>مستندسازی مراحل انجام پروژه</p>

                </div>

                <button

                    type="button"

                    class="btn btn-primary"

                    data-step-action="add"

                >

                    + مرحله جدید

                </button>

            </header>


            <div class="steps-toolbar">

                <span id="stepsCount">۰ مرحله</span>

                <select id="stepsViewMode">

                    <option value="timeline">نمایش Timeline</option>

                    <option value="list">نمایش فهرستی</option>

                </select>

            </div>


            <div id="stepEditorContainer" hidden></div>


            <div

                id="stepsList"

                class="steps-timeline"

                aria-live="polite"

            ></div>


        </section>

    `;

}


/* =====================================================
   7. READ FORM
===================================================== */

function readStepForm() {

    const form = $("#projectStepForm");

    const data = new FormData(form);

    return {

        title: normalizeText(data.get("title")),

        description: normalizeText(data.get("description")),

        status: data.get("status"),

        commands: String(data.get("commands") || "")

            .split("\n")

            .map(normalizeText)

            .filter(Boolean),

        commandReferences: String(

            data.get("commandReferences") || ""

        )

            .split("\n")

            .map(normalizeText)

            .filter(Boolean),

        notes: normalizeText(data.get("notes")),

        warnings: normalizeText(data.get("warnings")),

        problems: normalizeText(data.get("problems")),

        solutions: normalizeText(data.get("solutions")),

        result: normalizeText(data.get("result"))

    };

}


/* =====================================================
   8. OPEN EDITOR
===================================================== */

function openStepEditor(step = null) {

    if (!StepsState.projectId) {

        notify("ابتدا یک پروژه انتخاب کنید.", "error");

        return false;

    }

    const container = $("#stepEditorContainer");

    if (!container) return false;

    container.innerHTML = renderStepEditor();

    container.hidden = false;

    StepsState.editingId = step?.id || null;

    if (step) {

        $("#stepEditorTitle").textContent = "ویرایش مرحله";

        const form = $("#projectStepForm");

        form.elements.title.value = step.title || "";

        form.elements.description.value = step.description || "";

        form.elements.status.value = step.status || "pending";

        form.elements.commands.value =

            (step.commands || []).join("\n");

        form.elements.commandReferences.value =

            (step.commandReferences || []).join("\n");

        form.elements.notes.value = step.notes || "";

        form.elements.warnings.value = step.warnings || "";

        form.elements.problems.value = step.problems || "";

        form.elements.solutions.value = step.solutions || "";

        form.elements.result.value = step.result || "";

    }

    container.scrollIntoView({

        behavior: "smooth",

        block: "nearest"

    });

    return true;

}


/* =====================================================
   9. CLOSE EDITOR
===================================================== */

function closeStepEditor() {

    const container = $("#stepEditorContainer");

    if (container) {

        container.hidden = true;

        container.innerHTML = "";

    }

    StepsState.editingId = null;

}


/* =====================================================
   10. SAVE STEP
===================================================== */

async function saveStep(event) {

    event.preventDefault();

    if (StepsState.saving) return;

    const button = $("#saveStepButton");

    try {

        StepsState.saving = true;

        button.disabled = true;

        button.textContent = "در حال ذخیره...";

        const data = readStepForm();

        const validation = validateStep(data);

        if (!validation.valid) {

            const errorElement = $('[data-error="title"]');

            if (errorElement) {

                errorElement.textContent =

                    validation.errors.title || "";

            }

            throw new Error(

                Object.values(validation.errors).join(" ")

            );

        }

        let step;

        if (StepsState.editingId) {

            const existing = StepsState.steps.find(

                item => item.id === StepsState.editingId

            );

            if (!existing) {

                throw new Error("مرحله موردنظر پیدا نشد.");

            }

            step = {

                ...existing,

                ...data,

                updatedAt: new Date().toISOString()

            };

            await ProjectDB.updateStep(step);

            emit(STEPS_CONFIG.events.updated, {

                step

            });

            notify("مرحله ویرایش شد.", "success");

        } else {

            step = {

                id: generateId(),

                projectId: StepsState.projectId,

                ...data,

                order: StepsState.steps.length + 1,

                createdAt: new Date().toISOString(),

                updatedAt: new Date().toISOString()

            };

            await ProjectDB.createStep(step);

            emit(STEPS_CONFIG.events.created, {

                step

            });

            notify("مرحله جدید اضافه شد.", "success");

        }

        closeStepEditor();

        await loadSteps();

        return step;

    } catch (error) {

        console.error("[ProjectSteps]", error);

        notify(error.message || "ذخیره مرحله ناموفق بود.", "error");

        emit(STEPS_CONFIG.events.error, {

            error

        });

        return null;

    } finally {

        StepsState.saving = false;

        if (button) {

            button.disabled = false;

            button.textContent = "ذخیره مرحله";

        }

    }

}


/* =====================================================
   11. STEP CARD
===================================================== */

function renderStep(step, index) {

    const status = STEPS_CONFIG.statuses[step.status] || "نامشخص";

    const commands = (step.commands || []).length;

    return `

        <article

            class="project-step-card"

            data-step-id="${escapeHTML(step.id)}"

        >

            <div class="step-indicator">

                <span>${index + 1}</span>

            </div>


            <div class="step-card-content">

                <header class="step-card-header">

                    <div>

                        <h4>${escapeHTML(step.title)}</h4>

                        <span class="step-status step-status-${escapeHTML(step.status)}">

                            ${status}

                        </span>

                    </div>

                    <div class="step-card-actions">

                        <button

                            type="button"

                            data-step-action="up"

                            data-id="${escapeHTML(step.id)}"

                            aria-label="انتقال به بالا"

                            ${index === 0 ? "disabled" : ""}

                        >

                            ↑

                        </button>

                        <button

                            type="button"

                            data-step-action="down"

                            data-id="${escapeHTML(step.id)}"

                            aria-label="انتقال به پایین"

                            ${index === StepsState.steps.length - 1 ? "disabled" : ""}

                        >

                            ↓

                        </button>

                        <button

                            type="button"

                            data-step-action="edit"

                            data-id="${escapeHTML(step.id)}"

                        >

                            ویرایش

                        </button>

                        <button

                            type="button"

                            data-step-action="delete"

                            data-id="${escapeHTML(step.id)}"

                        >

                            حذف

                        </button>

                    </div>

                </header>


                <p class="step-description">

                    ${escapeHTML(step.description || "توضیحاتی ثبت نشده است.")}

                </p>


                <div class="step-meta">

                    <span>دستورات: ${commands}</span>

                    <span>ترتیب: ${index + 1}</span>

                    <span>${formatDate(step.updatedAt || step.createdAt)}</span>

                </div>


                <button

                    type="button"

                    class="step-details-toggle"

                    data-step-action="details"

                    data-id="${escapeHTML(step.id)}"

                >

                    مشاهده جزئیات

                </button>


                <div

                    class="step-extra-details"

                    id="stepDetails-${escapeHTML(step.id)}"

                    hidden

                >

                    ${renderStepExtraDetails(step)}

                </div>

            </div>

        </article>

    `;

}


/* =====================================================
   12. STEP EXTRA DETAILS
===================================================== */

function renderStepExtraDetails(step) {

    const sections = [

        ["دستورات", (step.commands || []).join("\n")],

        ["شناسه دستورات مرتبط", (step.commandReferences || []).join("\n")],

        ["نکات", step.notes],

        ["هشدارها", step.warnings],

        ["مشکلات", step.problems],

        ["راه‌حل‌ها", step.solutions],

        ["نتیجه", step.result]

    ];

    return sections.map(([title, value]) => `

        <section class="step-detail-section">

            <h5>${title}</h5>

            <pre>${escapeHTML(value || "موردی ثبت نشده است.")}</pre>

        </section>

    `).join("");

}


/* =====================================================
   13. RENDER STEPS
===================================================== */

function renderSteps() {

    const container = $("#stepsList");

    if (!container) return;

    $("#stepsCount").textContent =

        `${StepsState.steps.length.toLocaleString("fa-IR")} مرحله`;


    if (!StepsState.steps.length) {

        container.innerHTML = `

            <div class="steps-empty">

                <div>📝</div>

                <h4>هنوز مرحله‌ای ثبت نشده است.</h4>

                <p>برای مستندسازی پروژه، اولین مرحله را ایجاد کنید.</p>

                <button

                    type="button"

                    class="btn btn-primary"

                    data-step-action="add"

                >

                    افزودن مرحله

                </button>

            </div>

        `;

        return;

    }


    container.classList.toggle(

        "steps-list-view",

        StepsState.viewMode === "list"

    );


    container.innerHTML = StepsState.steps

        .map(renderStep)

        .join("");

}


/* =====================================================
   14. LOAD STEPS
===================================================== */

async function loadSteps() {

    if (!StepsState.projectId) return [];

    StepsState.loading = true;

    try {

        StepsState.steps = await ProjectDB.getProjectSteps(

            StepsState.projectId

        );

        StepsState.steps.sort(

            (a, b) => (a.order ?? 0) - (b.order ?? 0)

        );

        renderSteps();

        return StepsState.steps;

    } catch (error) {

        console.error(error);

        notify("دریافت مراحل پروژه ناموفق بود.", "error");

        emit(STEPS_CONFIG.events.error, {

            error

        });

        return [];

    } finally {

        StepsState.loading = false;

    }

}


/* =====================================================
   15. DELETE STEP
===================================================== */

async function deleteStep(stepId) {

    const step = StepsState.steps.find(

        item => item.id === stepId

    );

    if (!step) return false;

    if (!confirm(`مرحله «${step.title}» حذف شود؟`)) {

        return false;

    }

    try {

        await ProjectDB.deleteStep(stepId);

        emit(STEPS_CONFIG.events.deleted, {

            stepId,

            projectId: StepsState.projectId

        });

        notify("مرحله حذف شد.", "success");

        await loadSteps();

        return true;

    } catch (error) {

        notify("حذف مرحله ناموفق بود.", "error");

        return false;

    }

}


/* =====================================================
   16. REORDER STEPS
===================================================== */

async function reorderSteps(fromIndex, toIndex) {

    if (

        fromIndex < 0 ||

        toIndex < 0 ||

        fromIndex >= StepsState.steps.length ||

        toIndex >= StepsState.steps.length

    ) {

        return false;

    }

    const reordered = [...StepsState.steps];

    const [moved] = reordered.splice(fromIndex, 1);

    reordered.splice(toIndex, 0, moved);


    const updated = reordered.map((step, index) => ({

        ...step,

        order: index + 1,

        updatedAt: new Date().toISOString()

    }));


    try {

        await Promise.all(

            updated.map(step => ProjectDB.updateStep(step))

        );

        StepsState.steps = updated;

        renderSteps();

        emit(STEPS_CONFIG.events.reordered, {

            projectId: StepsState.projectId,

            steps: updated

        });

        notify("ترتیب مراحل تغییر کرد.", "success");

        return true;

    } catch (error) {

        notify("تغییر ترتیب مراحل ناموفق بود.", "error");

        await loadSteps();

        return false;

    }

}


/* =====================================================
   17. MOVE STEP
===================================================== */

async function moveStep(stepId, direction) {

    const index = StepsState.steps.findIndex(

        step => step.id === stepId

    );

    if (index === -1) return false;

    const targetIndex = direction === "up"

        ? index - 1

        : index + 1;

    return reorderSteps(index, targetIndex);

}


/* =====================================================
   18. VIEW MODE
===================================================== */

function setViewMode(mode) {

    if (!["timeline", "list"].includes(mode)) return;

    StepsState.viewMode = mode;

    renderSteps();

}


/* =====================================================
   19. EVENT HANDLERS
===================================================== */

function handleClick(event) {

    const button = event.target.closest("[data-step-action]");

    if (!button) return;

    const action = button.dataset.stepAction;

    const id = button.dataset.id;


    switch (action) {

        case "add":

            openStepEditor();

            break;


        case "edit": {

            const step = StepsState.steps.find(

                item => item.id === id

            );

            if (step) openStepEditor(step);

            break;

        }


        case "delete":

            deleteStep(id);

            break;


        case "up":

            moveStep(id, "up");

            break;


        case "down":

            moveStep(id, "down");

            break;


        case "details": {

            const details = document.getElementById(

                `stepDetails-${CSS.escape(id)}`

            );

            if (details) {

                details.hidden = !details.hidden;

                button.textContent = details.hidden

                    ? "مشاهده جزئیات"

                    : "بستن جزئیات";

            }

            break;

        }


        case "close-editor":

            closeStepEditor();

            break;

    }

}


function handleSubmit(event) {

    if (event.target.id === "projectStepForm") {

        saveStep(event);

    }

}


function handleChange(event) {

    if (event.target.id === "stepsViewMode") {

        setViewMode(event.target.value);

    }

}


/* =====================================================
   20. EVENT BINDINGS
===================================================== */

function bindEvents(container) {

    container.addEventListener("click", handleClick);

    container.addEventListener("submit", handleSubmit);

    container.addEventListener("change", handleChange);

}


/* =====================================================
   21. OPEN PROJECT STEPS
===================================================== */

async function openProjectSteps(projectId) {

    if (!projectId) {

        throw new Error("Project ID is required.");

    }

    StepsState.projectId = projectId;

    StepsState.currentStep = null;

    StepsState.editingId = null;

    await loadSteps();

    return StepsState.steps;

}


/* =====================================================
   22. INITIALIZATION
===================================================== */

function initProjectSteps(options = {}) {

    if (StepsState.initialized) {

        return ProjectSteps;

    }

    const container = document.getElementById(

        options.containerId || STEPS_CONFIG.containerId

    );

    if (!container) {

        throw new Error("Project steps container not found.");

    }

    renderMain();

    bindEvents(container);

    StepsState.initialized = true;

    return ProjectSteps;

}


/* =====================================================
   23. PUBLIC API
===================================================== */

const ProjectSteps = {

    init: initProjectSteps,

    open: openProjectSteps,

    refresh: loadSteps,

    add: () => openStepEditor(),

    edit(id) {

        const step = StepsState.steps.find(

            item => item.id === id

        );

        return step ? openStepEditor(step) : false;

    },

    delete: deleteStep,

    reorder: reorderSteps,

    move: moveStep,

    setViewMode,

    closeEditor: closeStepEditor,

    getState() {

        return structuredClone(StepsState);

    }

};


/* =====================================================
   24. EXPORTS
===================================================== */

export {

    STEPS_CONFIG,

    StepsState,

    initProjectSteps,

    openProjectSteps,

    loadSteps,

    openStepEditor,

    closeStepEditor,

    saveStep,

    deleteStep,

    reorderSteps,

    moveStep,

    setViewMode

};

export default ProjectSteps;


/* =====================================================
   END OF PROJECT-STEPS.JS
===================================================== */