/* =====================================================
   TERMINAL-COMMANDS V5
   PROJECT VIEW MODULE

   File:
   assets/js/projects/project-view.js

   Version: 5.0.0
===================================================== */

import { Projects } from "./projects.js";

import ProjectEditor from "./project-editor.js";

import { ProjectDB } from "./project-db.js";


/* =====================================================
   1. CONFIGURATION
===================================================== */

const VIEW_CONFIG = {

    containerId: "projectsView",

    gridId: "projectsGrid",

    detailsId: "projectDetails",

    searchId: "projectSearch",

    statusFilterId: "projectStatusFilter",

    categoryFilterId: "projectCategoryFilter",

    sortId: "projectSort",

    events: {

        opened: "project-view:opened",

        closed: "project-view:closed",

        deleted: "project-view:deleted",

        refreshed: "project-view:refreshed",

        error: "project-view:error"

    }

};


/* =====================================================
   2. VIEW STATE
===================================================== */

const ViewState = {

    initialized: false,

    projects: [],

    filteredProjects: [],

    currentProject: null,

    searchQuery: "",

    statusFilter: "all",

    categoryFilter: "all",

    sortBy: "updatedAt",

    favoritesOnly: false,

    viewMode: "grid"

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


function formatDate(value) {

    if (!value) return "ثبت نشده";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {

        return "نامشخص";

    }

    return new Intl.DateTimeFormat("fa-IR", {

        year: "numeric",

        month: "long",

        day: "numeric"

    }).format(date);

}


function getStatusLabel(status) {

    const statuses = {

        draft: "پیش‌نویس",

        planning: "در حال برنامه‌ریزی",

        "in-progress": "در حال انجام",

        completed: "تکمیل‌شده",

        paused: "متوقف‌شده",

        archived: "بایگانی‌شده"

    };

    return statuses[status] || "نامشخص";

}


function getStatusClass(status) {

    const classes = {

        draft: "draft",

        planning: "planning",

        "in-progress": "in-progress",

        completed: "completed",

        paused: "paused",

        archived: "archived"

    };

    return classes[status] || "unknown";

}


function truncate(text, length = 120) {

    const value = String(text || "");

    if (value.length <= length) return value;

    return value.slice(0, length) + "...";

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

        if (type === "error") console.error(message);

        return;

    }

    const element = document.createElement("div");

    element.className = `notification notification-${type}`;

    element.textContent = message;

    container.appendChild(element);

    setTimeout(() => element.remove(), 3500);

}


/* =====================================================
   5. MAIN VIEW HTML
===================================================== */

function renderView(container) {

    container.innerHTML = `

        <section class="projects-page" dir="rtl">

            <header class="projects-header">

                <div class="projects-heading">

                    <h2>پروژه‌های آموزشی</h2>

                    <p>

                        مدیریت و مستندسازی تجربیات آموزشی

                    </p>

                </div>

                <button

                    type="button"

                    class="btn btn-primary"

                    id="createProjectButton"

                >

                    + پروژه جدید

                </button>

            </header>


            <!-- STATISTICS -->

            <section class="project-statistics">

                <div class="stat-card">

                    <span>کل پروژه‌ها</span>

                    <strong id="totalProjects">0</strong>

                </div>

                <div class="stat-card">

                    <span>در حال انجام</span>

                    <strong id="activeProjects">0</strong>

                </div>

                <div class="stat-card">

                    <span>تکمیل‌شده</span>

                    <strong id="completedProjects">0</strong>

                </div>

                <div class="stat-card">

                    <span>علاقه‌مندی‌ها</span>

                    <strong id="favoriteProjects">0</strong>

                </div>

            </section>


            <!-- FILTERS -->

            <section class="projects-toolbar">

                <div class="project-search">

                    <input

                        type="search"

                        id="projectSearch"

                        placeholder="جستجوی پروژه..."

                        aria-label="جستجوی پروژه‌ها"

                    >

                </div>


                <select id="projectStatusFilter">

                    <option value="all">تمام وضعیت‌ها</option>

                    <option value="draft">پیش‌نویس</option>

                    <option value="planning">برنامه‌ریزی</option>

                    <option value="in-progress">در حال انجام</option>

                    <option value="completed">تکمیل‌شده</option>

                    <option value="paused">متوقف‌شده</option>

                    <option value="archived">بایگانی‌شده</option>

                </select>


                <select id="projectCategoryFilter">

                    <option value="all">تمام دسته‌بندی‌ها</option>

                </select>


                <select id="projectSort">

                    <option value="updatedAt">آخرین ویرایش</option>

                    <option value="createdAt">تاریخ ایجاد</option>

                    <option value="title">عنوان</option>

                </select>


                <button

                    type="button"

                    id="favoritesOnlyButton"

                    class="btn btn-secondary"

                    aria-pressed="false"

                >

                    ★ علاقه‌مندی‌ها

                </button>


                <div class="view-mode">

                    <button

                        type="button"

                        data-view-mode="grid"

                        class="active"

                    >

                        ▦

                    </button>

                    <button

                        type="button"

                        data-view-mode="list"

                    >

                        ☰

                    </button>

                </div>

            </section>


            <!-- PROJECT COUNT -->

            <div class="projects-result-info">

                <span id="projectsResultCount">

                    ۰ پروژه

                </span>

            </div>


            <!-- PROJECT GRID -->

            <section

                id="projectsGrid"

                class="projects-grid"

                aria-live="polite"

            ></section>


            <!-- PROJECT DETAILS -->

            <section

                id="projectDetails"

                class="project-details"

                hidden

            ></section>


        </section>

    `;

}


/* =====================================================
   6. PROJECT STATISTICS
===================================================== */

function renderStatistics() {

    const projects = ViewState.projects;

    const total = projects.length;

    const active = projects.filter(

        project => project.status === "in-progress"

    ).length;

    const completed = projects.filter(

        project => project.status === "completed"

    ).length;

    const favorites = projects.filter(

        project => project.favorite

    ).length;


    $("#totalProjects").textContent = total;

    $("#activeProjects").textContent = active;

    $("#completedProjects").textContent = completed;

    $("#favoriteProjects").textContent = favorites;

}


/* =====================================================
   7. CATEGORY FILTER
===================================================== */

function renderCategoryFilter() {

    const select = $("#projectCategoryFilter");

    if (!select) return;

    const currentValue = ViewState.categoryFilter;

    const categories = [

        ...new Set(

            ViewState.projects

                .map(project => project.category)

                .filter(Boolean)

        )

    ].sort((a, b) => a.localeCompare(b, "fa"));


    select.innerHTML = `

        <option value="all">تمام دسته‌بندی‌ها</option>

        ${categories.map(category => `

            <option value="${escapeHTML(category)}">

                ${escapeHTML(category)}

            </option>

        `).join("")}

    `;

    select.value = categories.includes(currentValue)

        ? currentValue

        : "all";

    ViewState.categoryFilter = select.value;

}


/* =====================================================
   8. PROJECT CARD
===================================================== */

function renderProjectCard(project) {

    const tags = (project.tags || [])

        .slice(0, 5)

        .map(tag => `

            <span class="project-tag">

                ${escapeHTML(tag)}

            </span>

        `)

        .join("");


    const description = truncate(

        project.description,

        130

    );


    return `

        <article

            class="project-card"

            data-project-id="${escapeHTML(project.id)}"

        >

            <div class="project-card-header">

                <span class="project-category">

                    ${escapeHTML(project.category || "بدون دسته‌بندی")}

                </span>

                <button

                    type="button"

                    class="favorite-button ${project.favorite ? "active" : ""}"

                    data-action="favorite"

                    data-id="${escapeHTML(project.id)}"

                    aria-label="تغییر علاقه‌مندی"

                    aria-pressed="${Boolean(project.favorite)}"

                >

                    ${project.favorite ? "★" : "☆"}

                </button>

            </div>


            <div class="project-card-body">

                <h3>

                    ${escapeHTML(project.title)}

                </h3>

                ${project.subtitle ? `

                    <p class="project-subtitle">

                        ${escapeHTML(project.subtitle)}

                    </p>

                ` : ""}

                <p class="project-description">

                    ${escapeHTML(description)}

                </p>

            </div>


            <div class="project-tags">

                ${tags}

            </div>


            <div class="project-card-meta">

                <span class="project-status status-${getStatusClass(project.status)}">

                    ${getStatusLabel(project.status)}

                </span>

                <span class="project-date">

                    ${formatDate(project.updatedAt || project.createdAt)}

                </span>

            </div>


            <footer class="project-card-actions">

                <button

                    type="button"

                    class="btn btn-primary"

                    data-action="view"

                    data-id="${escapeHTML(project.id)}"

                >

                    مشاهده

                </button>


                <button

                    type="button"

                    class="btn btn-secondary"

                    data-action="edit"

                    data-id="${escapeHTML(project.id)}"

                >

                    ویرایش

                </button>

            </footer>

        </article>

    `;

}


/* =====================================================
   9. EMPTY STATE
===================================================== */

function renderEmptyState() {

    const grid = $("#projectsGrid");

    grid.innerHTML = `

        <div class="projects-empty-state">

            <div class="empty-icon">📚</div>

            <h3>پروژه‌ای پیدا نشد</h3>

            <p>

                هنوز پروژه‌ای ثبت نشده یا نتیجه‌ای مطابق جستجو وجود ندارد.

            </p>

            <button

                type="button"

                class="btn btn-primary"

                id="emptyCreateProject"

            >

                ایجاد اولین پروژه

            </button>

        </div>

    `;

}


/* =====================================================
   10. FILTER PROJECTS
===================================================== */

function filterProjects() {

    let projects = [...ViewState.projects];

    const query = ViewState.searchQuery

        .trim()

        .toLocaleLowerCase();


    if (query) {

        projects = projects.filter(project => {

            const values = [

                project.title,

                project.subtitle,

                project.description,

                project.category,

                project.notes,

                ...(project.tags || []),

                ...(project.objectives || [])

            ];

            return values.some(value =>

                String(value ?? "")

                    .toLocaleLowerCase()

                    .includes(query)

            );

        });

    }


    if (ViewState.statusFilter !== "all") {

        projects = projects.filter(

            project => project.status === ViewState.statusFilter

        );

    }


    if (ViewState.categoryFilter !== "all") {

        projects = projects.filter(

            project => project.category === ViewState.categoryFilter

        );

    }


    if (ViewState.favoritesOnly) {

        projects = projects.filter(

            project => project.favorite

        );

    }


    projects.sort((a, b) => {

        if (ViewState.sortBy === "title") {

            return String(a.title || "").localeCompare(

                String(b.title || ""),

                "fa"

            );

        }

        return String(b[ViewState.sortBy] || "")

            .localeCompare(String(a[ViewState.sortBy] || ""));

    });


    ViewState.filteredProjects = projects;

    return projects;

}


/* =====================================================
   11. RENDER PROJECTS
===================================================== */

function renderProjects() {

    const grid = $("#projectsGrid");

    if (!grid) return;

    const projects = filterProjects();

    $("#projectsResultCount").textContent =

        `${projects.length.toLocaleString("fa-IR")} پروژه`;


    if (!projects.length) {

        renderEmptyState();

        return;

    }


    grid.classList.toggle(

        "projects-list-view",

        ViewState.viewMode === "list"

    );


    grid.innerHTML = projects

        .map(renderProjectCard)

        .join("");

}


/* =====================================================
   12. LOAD PROJECTS
===================================================== */

async function loadProjects() {

    try {

        ViewState.projects = await Projects.getAll();

        renderStatistics();

        renderCategoryFilter();

        renderProjects();

        emit(VIEW_CONFIG.events.refreshed, {

            count: ViewState.projects.length

        });

        return ViewState.projects;

    } catch (error) {

        console.error("[ProjectView]", error);

        notify("دریافت پروژه‌ها ناموفق بود.", "error");

        emit(VIEW_CONFIG.events.error, {

            error

        });

        throw error;

    }

}


/* =====================================================
   13. PROJECT DETAILS
===================================================== */

function renderProjectDetails(project) {

    const container = $("#projectDetails");

    const tags = (project.tags || [])

        .map(tag => `

            <span class="project-tag">

                ${escapeHTML(tag)}

            </span>

        `)

        .join("");


    const objectives = (project.objectives || [])

        .map(item => `

            <li>${escapeHTML(item)}</li>

        `)

        .join("");


    const requirements = (project.requirements || [])

        .map(item => `

            <li>${escapeHTML(item)}</li>

        `)

        .join("");


    const steps = (project.steps || [])

        .map((step, index) => `

            <article class="project-step-item">

                <span class="step-number">

                    ${index + 1}

                </span>

                <div>

                    <h4>${escapeHTML(step.title)}</h4>

                    <p>${escapeHTML(step.description || "")}</p>

                </div>

            </article>

        `)

        .join("");


    const media = (project.media || [])

        .map(item => {

            if (item.type?.startsWith("image/")) {

                return `

                    <div class="project-media-item">

                        <span>🖼️ ${escapeHTML(item.name)}</span>

                    </div>

                `;

            }

            return `

                <div class="project-media-item">

                    <span>📎 ${escapeHTML(item.name)}</span>

                </div>

            `;

        })

        .join("");


    container.innerHTML = `

        <div class="project-details-header">

            <button

                type="button"

                class="btn btn-secondary"

                data-action="back"

            >

                ← بازگشت

            </button>

            <div class="project-details-actions">

                <button

                    type="button"

                    class="btn btn-secondary"

                    data-action="edit"

                    data-id="${escapeHTML(project.id)}"

                >

                    ویرایش پروژه

                </button>

                <button

                    type="button"

                    class="btn btn-danger"

                    data-action="delete"

                    data-id="${escapeHTML(project.id)}"

                >

                    حذف پروژه

                </button>

            </div>

        </div>


        <header class="project-details-title">

            <div>

                <span class="project-category">

                    ${escapeHTML(project.category || "بدون دسته‌بندی")}

                </span>

                <h2>${escapeHTML(project.title)}</h2>

                ${project.subtitle ? `

                    <p>${escapeHTML(project.subtitle)}</p>

                ` : ""}

            </div>

            <span class="project-status status-${getStatusClass(project.status)}">

                ${getStatusLabel(project.status)}

            </span>

        </header>


        <section class="project-details-section">

            <h3>معرفی پروژه</h3>

            <p>${escapeHTML(project.description || "توضیحاتی ثبت نشده است.")}</p>

        </section>


        <section class="project-details-section">

            <h3>اطلاعات زمانی</h3>

            <div class="project-info-grid">

                <div>

                    <span>تاریخ ایجاد</span>

                    <strong>${formatDate(project.createdAt)}</strong>

                </div>

                <div>

                    <span>آخرین ویرایش</span>

                    <strong>${formatDate(project.updatedAt)}</strong>

                </div>

                <div>

                    <span>تاریخ شروع</span>

                    <strong>${formatDate(project.startDate)}</strong>

                </div>

                <div>

                    <span>تاریخ پایان</span>

                    <strong>${formatDate(project.completionDate)}</strong>

                </div>

            </div>

        </section>


        <section class="project-details-section">

            <h3>اهداف پروژه</h3>

            ${objectives

                ? `<ul>${objectives}</ul>`

                : "<p>هدفی ثبت نشده است.</p>"}

        </section>


        <section class="project-details-section">

            <h3>پیش‌نیازها</h3>

            ${requirements

                ? `<ul>${requirements}</ul>`

                : "<p>پیش‌نیازی ثبت نشده است.</p>"}

        </section>


        <section class="project-details-section">

            <h3>مراحل پروژه</h3>

            <div class="project-steps-list">

                ${steps || "<p>هنوز مرحله‌ای ثبت نشده است.</p>"}

            </div>

        </section>


        <section class="project-details-section">

            <h3>فایل‌ها و تصاویر</h3>

            <div class="project-media-list">

                ${media || "<p>فایلی ثبت نشده است.</p>"}

            </div>

        </section>


        <section class="project-details-section">

            <h3>یادداشت‌ها</h3>

            <p>${escapeHTML(project.notes || "یادداشتی ثبت نشده است.")}</p>

        </section>


        <section class="project-details-section">

            <h3>تگ‌ها</h3>

            <div class="project-tags">

                ${tags || "<span>بدون تگ</span>"}

            </div>

        </section>

    `;

    container.hidden = false;

    $("#projectsGrid").hidden = true;

    emit(VIEW_CONFIG.events.opened, {

        project

    });

}


/* =====================================================
   14. OPEN PROJECT DETAILS
===================================================== */

async function openProject(projectId) {

    try {

        const project = await ProjectDB.getProjectDetails(projectId);

        if (!project) {

            notify("پروژه موردنظر پیدا نشد.", "error");

            return false;

        }

        ViewState.currentProject = project;

        renderProjectDetails(project);

        return true;

    } catch (error) {

        notify("نمایش پروژه ناموفق بود.", "error");

        emit(VIEW_CONFIG.events.error, {

            error

        });

        return false;

    }

}


/* =====================================================
   15. CLOSE PROJECT DETAILS
===================================================== */

function closeProjectDetails() {

    const details = $("#projectDetails");

    const grid = $("#projectsGrid");

    if (details) {

        details.hidden = true;

        details.innerHTML = "";

    }

    if (grid) {

        grid.hidden = false;

    }

    ViewState.currentProject = null;

    emit(VIEW_CONFIG.events.closed);

    renderProjects();

}


/* =====================================================
   16. EDIT PROJECT
===================================================== */

async function editProject(projectId) {

    try {

        await ProjectEditor.open(projectId);

        return true;

    } catch (error) {

        notify("بازکردن ویرایشگر ناموفق بود.", "error");

        return false;

    }

}


/* =====================================================
   17. DELETE PROJECT
===================================================== */

async function deleteProject(projectId) {

    const confirmed = confirm(

        "آیا از حذف پروژه و اطلاعات وابسته آن مطمئن هستید؟"

    );

    if (!confirmed) return false;

    try {

        await ProjectDB.deleteProject(projectId);

        ViewState.currentProject = null;

        notify("پروژه حذف شد.", "success");

        emit(VIEW_CONFIG.events.deleted, {

            projectId

        });

        await loadProjects();

        const details = $("#projectDetails");

        if (details) {

            details.hidden = true;

        }

        $("#projectsGrid").hidden = false;

        return true;

    } catch (error) {

        notify("حذف پروژه ناموفق بود.", "error");

        return false;

    }

}


/* =====================================================
   18. FAVORITE TOGGLE
===================================================== */

async function toggleFavorite(projectId) {

    try {

        const project = await Projects.get(projectId);

        if (!project) return false;

        await Projects.update(projectId, {

            favorite: !project.favorite

        });

        await loadProjects();

        if (ViewState.currentProject?.id === projectId) {

            await openProject(projectId);

        }

        return true;

    } catch (error) {

        notify("تغییر علاقه‌مندی ناموفق بود.", "error");

        return false;

    }

}


/* =====================================================
   19. VIEW MODE
===================================================== */

function setViewMode(mode) {

    if (!["grid", "list"].includes(mode)) return;

    ViewState.viewMode = mode;

    $all("[data-view-mode]").forEach(button => {

        button.classList.toggle(

            "active",

            button.dataset.viewMode === mode

        );

    });

    renderProjects();

}


/* =====================================================
   20. EVENT HANDLERS
===================================================== */

function handleClick(event) {

    const button = event.target.closest("[data-action]");

    if (button) {

        const action = button.dataset.action;

        const id = button.dataset.id;


        if (action === "view") {

            openProject(id);

        }


        if (action === "edit") {

            editProject(id);

        }


        if (action === "delete") {

            deleteProject(id);

        }


        if (action === "favorite") {

            toggleFavorite(id);

        }


        if (action === "back") {

            closeProjectDetails();

        }

        return;

    }


    if (event.target.closest("#createProjectButton")) {

        ProjectEditor.open();

        return;

    }


    if (event.target.closest("#emptyCreateProject")) {

        ProjectEditor.open();

        return;

    }


    if (event.target.closest("#favoritesOnlyButton")) {

        ViewState.favoritesOnly = !ViewState.favoritesOnly;

        const button = $("#favoritesOnlyButton");

        button.classList.toggle("active", ViewState.favoritesOnly);

        button.setAttribute(

            "aria-pressed",

            String(ViewState.favoritesOnly)

        );

        renderProjects();

        return;

    }


    const modeButton = event.target.closest("[data-view-mode]");

    if (modeButton) {

        setViewMode(modeButton.dataset.viewMode);

    }

}


function handleInput(event) {

    if (event.target.id === VIEW_CONFIG.searchId) {

        ViewState.searchQuery = event.target.value;

        renderProjects();

    }

}


function handleChange(event) {

    if (event.target.id === VIEW_CONFIG.statusFilterId) {

        ViewState.statusFilter = event.target.value;

        renderProjects();

    }


    if (event.target.id === VIEW_CONFIG.categoryFilterId) {

        ViewState.categoryFilter = event.target.value;

        renderProjects();

    }


    if (event.target.id === VIEW_CONFIG.sortId) {

        ViewState.sortBy = event.target.value;

        renderProjects();

    }

}


/* =====================================================
   21. EXTERNAL EVENTS
===================================================== */

function bindExternalEvents() {

    document.addEventListener(

        "project-editor:saved",

        async () => {

            await loadProjects();

        }

    );

    document.addEventListener(

        "project-editor:created",

        async () => {

            await loadProjects();

        }

    );

    document.addEventListener(

        "project-editor:updated",

        async () => {

            await loadProjects();

        }

    );

}


/* =====================================================
   22. EVENT BINDINGS
===================================================== */

function bindEvents(container) {

    container.addEventListener("click", handleClick);

    container.addEventListener("input", handleInput);

    container.addEventListener("change", handleChange);

    bindExternalEvents();

}


/* =====================================================
   23. INITIALIZATION
===================================================== */

async function initProjectView(options = {}) {

    if (ViewState.initialized) {

        return ProjectView;

    }

    const container = document.getElementById(

        options.containerId || VIEW_CONFIG.containerId

    );

    if (!container) {

        throw new Error(

            "Projects view container not found."

        );

    }

    renderView(container);

    bindEvents(container);

    ViewState.initialized = true;

    await loadProjects();

    return ProjectView;

}


/* =====================================================
   24. PUBLIC API
===================================================== */

const ProjectView = {

    init: initProjectView,

    refresh: loadProjects,

    render: renderProjects,

    open: openProject,

    close: closeProjectDetails,

    edit: editProject,

    delete: deleteProject,

    filter: filterProjects,

    setViewMode,

    getState() {

        return structuredClone(ViewState);

    }

};


/* =====================================================
   25. EXPORTS
===================================================== */

export {

    VIEW_CONFIG,

    ViewState,

    initProjectView,

    loadProjects,

    renderProjects,

    openProject,

    closeProjectDetails,

    editProject,

    deleteProject,

    toggleFavorite,

    filterProjects,

    setViewMode

};

export default ProjectView;


/* =====================================================
   END OF PROJECT-VIEW.JS
===================================================== */