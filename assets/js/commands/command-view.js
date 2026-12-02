/* =====================================================
   TERMINAL-COMMANDS V5
   COMMAND VIEW MODULE

   File:
   assets/js/commands/command-view.js

   Version: 5.0.0
===================================================== */

import {
    Commands
} from "./commands.js";

import {
    CommandEditor
} from "./command-editor.js";


/* =====================================================
   1. CONFIGURATION
===================================================== */

const VIEW_CONFIG = {

    containerId: "command-view",

    modalId: "command-view-modal",

    titleId: "command-view-title",

    commandId: "command-view-code",

    descriptionId: "command-view-description",

    environmentId: "command-view-environment",

    categoryId: "command-view-category",

    tagsId: "command-view-tags",

    exampleId: "command-view-example",

    notesId: "command-view-notes",

    warningsId: "command-view-warnings",

    createdAtId: "command-view-created",

    updatedAtId: "command-view-updated",

    favoriteButtonId: "command-view-favorite",

    copyButtonId: "command-view-copy",

    editButtonId: "command-view-edit",

    deleteButtonId: "command-view-delete",

    closeButtonId: "command-view-close",

    debug: false

};


/* =====================================================
   2. VIEW STATE
===================================================== */

const ViewState = {

    currentCommand: null,

    currentId: null,

    visible: false,

    loading: false,

    initialized: false

};


/* =====================================================
   3. LOGGER
===================================================== */

const ViewLogger = {

    log(...args) {

        if (VIEW_CONFIG.debug) {

            console.log("[TCV5 Command View]", ...args);

        }

    },

    error(...args) {

        console.error("[TCV5 Command View]", ...args);

    }

};


/* =====================================================
   4. ERROR CLASS
===================================================== */

class CommandViewError extends Error {

    constructor(message, code = "VIEW_ERROR") {

        super(message);

        this.name = "CommandViewError";

        this.code = code;

    }

}


/* =====================================================
   5. DOM HELPERS
===================================================== */

function getElement(id) {

    return document.getElementById(id);

}


function setText(id, value = "") {

    const element = getElement(id);

    if (element) {

        element.textContent = value ?? "";

    }

}


function clearElement(id) {

    const element = getElement(id);

    if (element) {

        element.replaceChildren();

    }

}


function createElement(tag, className = "", text = "") {

    const element = document.createElement(tag);

    if (className) {

        element.className = className;

    }

    element.textContent = text;

    return element;

}


/* =====================================================
   6. UTILITIES
===================================================== */

function formatDate(value) {

    if (!value) return "ثبت نشده";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {

        return "تاریخ نامعتبر";

    }

    return new Intl.DateTimeFormat("fa-IR", {

        dateStyle: "medium",

        timeStyle: "short"

    }).format(date);

}


function normalizeText(value) {

    return String(value ?? "")

        .trim()

        .normalize("NFC");

}


/* =====================================================
   7. NOTIFICATIONS
===================================================== */

function notify(message, type = "info") {

    let container = getElement("notification-container");

    if (!container) {

        container = createElement(

            "div",

            "notification-container"

        );

        container.id = "notification-container";

        document.body.appendChild(container);

    }

    const notification = createElement(

        "div",

        `notification notification-${type}`,

        message

    );

    notification.setAttribute("role", "status");

    notification.setAttribute("aria-live", "polite");

    container.appendChild(notification);

    requestAnimationFrame(() => {

        notification.classList.add("show");

    });

    setTimeout(() => {

        notification.classList.remove("show");

        setTimeout(() => notification.remove(), 300);

    }, 3000);

}


/* =====================================================
   8. LOAD COMMAND
===================================================== */

async function loadCommand(id) {

    if (!id) {

        throw new CommandViewError(

            "شناسه دستور مشخص نشده است.",

            "INVALID_ID"

        );

    }

    ViewState.loading = true;

    try {

        const command = await Commands.get(id);

        if (!command) {

            throw new CommandViewError(

                "دستور موردنظر پیدا نشد.",

                "COMMAND_NOT_FOUND"

            );

        }

        ViewState.currentCommand = command;

        ViewState.currentId = id;

        return command;

    } finally {

        ViewState.loading = false;

    }

}


/* =====================================================
   9. RENDER TITLE
===================================================== */

function renderTitle(command) {

    setText(

        VIEW_CONFIG.titleId,

        command.title || "بدون عنوان"

    );

}


/* =====================================================
   10. RENDER COMMAND CODE
===================================================== */

function renderCommandCode(command) {

    const container = getElement(VIEW_CONFIG.commandId);

    if (!container) return;

    container.replaceChildren();

    const code = createElement(

        "code",

        "command-code",

        command.command || ""

    );

    const pre = createElement(

        "pre",

        "command-code-block"

    );

    pre.appendChild(code);

    container.appendChild(pre);

}


/* =====================================================
   11. RENDER DESCRIPTION
===================================================== */

function renderDescription(command) {

    setText(

        VIEW_CONFIG.descriptionId,

        command.description || "توضیحاتی ثبت نشده است."

    );

}


/* =====================================================
   12. RENDER ENVIRONMENT
===================================================== */

async function renderEnvironment(command) {

    const element = getElement(VIEW_CONFIG.environmentId);

    if (!element) return;

    if (!command.environmentId) {

        element.textContent = "مشخص نشده";

        return;

    }

    try {

        const environment = await Commands.getEnvironment(

            command.environmentId

        );

        element.textContent = environment?.name || "نامشخص";

    } catch {

        element.textContent = "نامشخص";

    }

}


/* =====================================================
   13. RENDER CATEGORY
===================================================== */

async function renderCategory(command) {

    const element = getElement(VIEW_CONFIG.categoryId);

    if (!element) return;

    if (!command.categoryId) {

        element.textContent = "مشخص نشده";

        return;

    }

    try {

        const category = await Commands.getCategory(

            command.categoryId

        );

        element.textContent = category?.name || "نامشخص";

    } catch {

        element.textContent = "نامشخص";

    }

}


/* =====================================================
   14. RENDER TAGS
===================================================== */

function renderTags(command) {

    const container = getElement(VIEW_CONFIG.tagsId);

    if (!container) return;

    container.replaceChildren();

    const tags = Array.isArray(command.tags)

        ? command.tags

        : [];

    if (!tags.length) {

        container.appendChild(

            createElement(

                "span",

                "empty-state",

                "تگی ثبت نشده است."

            )

        );

        return;

    }

    tags.forEach(tag => {

        const element = createElement(

            "span",

            "tag-badge",

            tag

        );

        container.appendChild(element);

    });

}


/* =====================================================
   15. RENDER EXAMPLE
===================================================== */

function renderExample(command) {

    const container = getElement(VIEW_CONFIG.exampleId);

    if (!container) return;

    container.replaceChildren();

    if (!command.example) {

        container.textContent = "مثالی ثبت نشده است.";

        return;

    }

    const pre = createElement("pre", "example-block");

    const code = createElement("code", "", command.example);

    pre.appendChild(code);

    container.appendChild(pre);

}


/* =====================================================
   16. RENDER NOTES
===================================================== */

function renderNotes(command) {

    setText(

        VIEW_CONFIG.notesId,

        command.notes || "نکته‌ای ثبت نشده است."

    );

}


/* =====================================================
   17. RENDER WARNINGS
===================================================== */

function renderWarnings(command) {

    const container = getElement(VIEW_CONFIG.warningsId);

    if (!container) return;

    container.replaceChildren();

    const warnings = Array.isArray(command.warnings)

        ? command.warnings

        : [];

    if (!warnings.length) {

        container.appendChild(

            createElement(

                "p",

                "empty-state",

                "هشداری ثبت نشده است."

            )

        );

        return;

    }

    warnings.forEach(warning => {

        const item = createElement(

            "div",

            "warning-box",

            warning

        );

        container.appendChild(item);

    });

}


/* =====================================================
   18. RENDER DATES
===================================================== */

function renderDates(command) {

    setText(

        VIEW_CONFIG.createdAtId,

        formatDate(command.createdAt)

    );

    setText(

        VIEW_CONFIG.updatedAtId,

        formatDate(command.updatedAt)

    );

}


/* =====================================================
   19. RENDER FAVORITE
===================================================== */

function renderFavorite(command) {

    const button = getElement(

        VIEW_CONFIG.favoriteButtonId

    );

    if (!button) return;

    button.textContent = command.favorite

        ? "★ حذف از علاقه‌مندی‌ها"

        : "☆ افزودن به علاقه‌مندی‌ها";

    button.setAttribute(

        "aria-pressed",

        String(Boolean(command.favorite))

    );

}


/* =====================================================
   20. RENDER COMPLETE VIEW
===================================================== */

async function renderCommand(command) {

    renderTitle(command);

    renderCommandCode(command);

    renderDescription(command);

    renderTags(command);

    renderExample(command);

    renderNotes(command);

    renderWarnings(command);

    renderDates(command);

    renderFavorite(command);

    await Promise.all([

        renderEnvironment(command),

        renderCategory(command)

    ]);

}


/* =====================================================
   21. COPY COMMAND
===================================================== */

async function copyCommand() {

    const command = ViewState.currentCommand;

    if (!command) return false;

    try {

        if (!navigator.clipboard?.writeText) {

            throw new Error("Clipboard API unavailable.");

        }

        await navigator.clipboard.writeText(

            command.command

        );

        notify(

            "دستور با موفقیت کپی شد.",

            "success"

        );

        return true;

    } catch (error) {

        ViewLogger.error(error);

        notify(

            "کپی دستور انجام نشد. دسترسی Clipboard را بررسی کنید.",

            "error"

        );

        return false;

    }

}


/* =====================================================
   22. TOGGLE FAVORITE
===================================================== */

async function toggleFavorite() {

    if (!ViewState.currentId) return null;

    try {

        const updated = await Commands.toggleFavorite(

            ViewState.currentId

        );

        ViewState.currentCommand = updated;

        renderFavorite(updated);

        notify(

            updated.favorite

                ? "به علاقه‌مندی‌ها اضافه شد."

                : "از علاقه‌مندی‌ها حذف شد.",

            "success"

        );

        document.dispatchEvent(

            new CustomEvent("commands:updated", {

                detail: {

                    command: updated,

                    action: "favorite"

                }

            })

        );

        return updated;

    } catch (error) {

        ViewLogger.error(error);

        notify("خطا در تغییر علاقه‌مندی.", "error");

        return null;

    }

}


/* =====================================================
   23. EDIT COMMAND
===================================================== */

async function editCommand() {

    if (!ViewState.currentId) return false;

    const id = ViewState.currentId;

    try {

        await CommandEditor.open(id);

        return true;

    } catch (error) {

        ViewLogger.error(error);

        notify("بازکردن فرم ویرایش ناموفق بود.", "error");

        return false;

    }

}


/* =====================================================
   24. DELETE COMMAND
===================================================== */

async function deleteCommand() {

    if (!ViewState.currentId) return false;

    const confirmed = window.confirm(

        "آیا از حذف این دستور اطمینان دارید؟"

    );

    if (!confirmed) return false;

    try {

        await Commands.delete(ViewState.currentId);

        notify(

            "دستور با موفقیت حذف شد.",

            "success"

        );

        const deletedId = ViewState.currentId;

        closeView();

        document.dispatchEvent(

            new CustomEvent("commands:deleted", {

                detail: {

                    id: deletedId

                }

            })

        );

        return true;

    } catch (error) {

        ViewLogger.error(error);

        notify(

            error.message || "حذف دستور ناموفق بود.",

            "error"

        );

        return false;

    }

}


/* =====================================================
   25. OPEN VIEW
===================================================== */

async function openView(id) {

    try {

        const command = await loadCommand(id);

        await renderCommand(command);

        const modal = getElement(VIEW_CONFIG.modalId);

        if (modal) {

            modal.hidden = false;

            modal.classList.add("active");

            modal.setAttribute("aria-hidden", "false");

        }

        ViewState.visible = true;

        ViewLogger.log("Command opened:", id);

        document.dispatchEvent(

            new CustomEvent("command:viewed", {

                detail: {

                    command

                }

            })

        );

        return command;

    } catch (error) {

        ViewLogger.error(error);

        notify(

            error.message || "نمایش دستور ناموفق بود.",

            "error"

        );

        throw error;

    }

}


/* =====================================================
   26. CLOSE VIEW
===================================================== */

function closeView() {

    const modal = getElement(VIEW_CONFIG.modalId);

    if (modal) {

        modal.classList.remove("active");

        modal.hidden = true;

        modal.setAttribute("aria-hidden", "true");

    }

    ViewState.currentCommand = null;

    ViewState.currentId = null;

    ViewState.visible = false;

}


/* =====================================================
   27. EVENT LISTENERS
===================================================== */

function bindEvents() {

    getElement(VIEW_CONFIG.copyButtonId)

        ?.addEventListener("click", copyCommand);

    getElement(VIEW_CONFIG.favoriteButtonId)

        ?.addEventListener("click", toggleFavorite);

    getElement(VIEW_CONFIG.editButtonId)

        ?.addEventListener("click", editCommand);

    getElement(VIEW_CONFIG.deleteButtonId)

        ?.addEventListener("click", deleteCommand);

    getElement(VIEW_CONFIG.closeButtonId)

        ?.addEventListener("click", closeView);

    const modal = getElement(VIEW_CONFIG.modalId);

    modal?.addEventListener("click", event => {

        if (event.target === modal) {

            closeView();

        }

    });

    document.addEventListener("keydown", event => {

        if (

            event.key === "Escape" &&

            ViewState.visible

        ) {

            closeView();

        }

    });

}


/* =====================================================
   28. INITIALIZE VIEW
===================================================== */

function initCommandView() {

    if (ViewState.initialized) {

        return true;

    }

    bindEvents();

    ViewState.initialized = true;

    ViewLogger.log("Command view initialized.");

    return true;

}


/* =====================================================
   29. PUBLIC API
===================================================== */

const CommandView = {

    init: initCommandView,

    open: openView,

    close: closeView,

    load: loadCommand,

    render: renderCommand,

    copy: copyCommand,

    edit: editCommand,

    delete: deleteCommand,

    toggleFavorite,

    getCurrent() {

        return ViewState.currentCommand;

    },

    getState() {

        return structuredClone(ViewState);

    }

};


/* =====================================================
   30. EXPORTS
===================================================== */

export {

    VIEW_CONFIG,

    ViewState,

    CommandViewError,

    CommandView,

    initCommandView,

    openView,

    closeView,

    loadCommand,

    renderCommand,

    copyCommand,

    editCommand,

    deleteCommand,

    toggleFavorite

};


/* =====================================================
   END OF COMMAND-VIEW.JS
===================================================== */


---

۲. ساختار HTML موردنیاز

این ساختار را داخل index.html قرار بده:

<!-- COMMAND VIEW MODAL -->

<div
    id="command-view-modal"
    class="modal"
    hidden
    aria-hidden="true"
>

    <div class="modal-content command-view-content">

        <!-- HEADER -->

        <header class="modal-header">

            <h2 id="command-view-title">
                جزئیات دستور
            </h2>

            <button
                type="button"
                id="command-view-close"
                aria-label="بستن"
            >
                ×
            </button>

        </header>


        <!-- COMMAND CODE -->

        <section class="view-section">

            <h3>دستور ترمینال</h3>

            <div id="command-view-code"></div>

            <button
                type="button"
                id="command-view-copy"
            >
                کپی دستور
            </button>

        </section>


        <!-- DESCRIPTION -->

        <section class="view-section">

            <h3>توضیحات</h3>

            <p id="command-view-description"></p>

        </section>


        <!-- ENVIRONMENT -->

        <section class="view-section">

            <h3>محیط اجرا</h3>

            <p id="command-view-environment"></p>

        </section>


        <!-- CATEGORY -->

        <section class="view-section">

            <h3>دسته‌بندی</h3>

            <p id="command-view-category"></p>

        </section>


        <!-- TAGS -->

        <section class="view-section">

            <h3>تگ‌ها</h3>

            <div id="command-view-tags"></div>

        </section>


        <!-- EXAMPLE -->

        <section class="view-section">

            <h3>مثال کاربردی</h3>

            <div id="command-view-example"></div>

        </section>


        <!-- NOTES -->

        <section class="view-section">

            <h3>نکات جانبی</h3>

            <p id="command-view-notes"></p>

        </section>


        <!-- WARNINGS -->

        <section class="view-section">

            <h3>هشدارها</h3>

            <div id="command-view-warnings"></div>

        </section>


        <!-- DATES -->

        <section class="view-section metadata-section">

            <div>

                <strong>تاریخ ایجاد:</strong>

                <span id="command-view-created"></span>

            </div>

            <div>

                <strong>آخرین ویرایش:</strong>

                <span id="command-view-updated"></span>

            </div>

        </section>


        <!-- ACTIONS -->

        <footer class="command-view-actions">

            <button
                type="button"
                id="command-view-favorite"
            >
                ☆ علاقه‌مندی
            </button>

            <button
                type="button"
                id="command-view-edit"
            >
                ویرایش
            </button>

            <button
                type="button"
                id="command-view-delete"
            >
                حذف
            </button>

        </footer>

    </div>

</div>