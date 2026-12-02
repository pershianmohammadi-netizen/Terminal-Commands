/* =====================================================
   TERMINAL-COMMANDS V5
   PROJECT MEDIA MANAGER

   File:
   assets/js/projects/project-media.js

   Version: 5.0.0

   Storage: IndexedDB
   Mode: Offline
===================================================== */


/* =====================================================
   1. CONFIGURATION
===================================================== */

const MEDIA_CONFIG = {

    containerId: "projectMedia",

    maxFileSize: 20 * 1024 * 1024,

    maxTotalSize: 200 * 1024 * 1024,

    allowedTypes: {

        image: [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif"
        ],

        document: [
            "application/pdf",
            "text/plain",
            "text/markdown"
        ]

    },

    categories: {

        screenshot: "اسکرین‌شات",

        tutorial: "تصویر آموزشی",

        diagram: "نمودار",

        document: "سند",

        other: "سایر"

    }

};


/* =====================================================
   2. STATE
===================================================== */

const MediaState = {

    initialized: false,

    projectId: null,

    stepId: null,

    media: [],

    uploading: false,

    selectedMedia: null,

    totalSize: 0

};


/* =====================================================
   3. UTILITIES
===================================================== */

function generateId() {

    return crypto.randomUUID();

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


function notify(message, type = "info") {

    document.dispatchEvent(

        new CustomEvent("app:notification", {

            detail: {

                message,

                type

            }

        })

    );

}


function formatSize(bytes) {

    if (bytes < 1024) {

        return `${bytes} B`;

    }

    if (bytes < 1024 * 1024) {

        return `${(bytes / 1024).toFixed(1)} KB`;

    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

}


function formatDate(value) {

    return new Intl.DateTimeFormat("fa-IR", {

        dateStyle: "medium"

    }).format(new Date(value));

}


function getFileCategory(file) {

    if (MEDIA_CONFIG.allowedTypes.image.includes(file.type)) {

        return "image";

    }

    if (MEDIA_CONFIG.allowedTypes.document.includes(file.type)) {

        return "document";

    }

    return null;

}


function getCategoryLabel(category) {

    return MEDIA_CONFIG.categories[category] || "سایر";

}


/* =====================================================
   4. DATABASE ACCESS
===================================================== */

function getDatabase() {

    return new Promise((resolve, reject) => {

        const request = indexedDB.open("TerminalCommandsV5");

        request.onsuccess = () => {

            const db = request.result;

            if (!db.objectStoreNames.contains("media")) {

                db.close();

                reject(

                    new Error("Media object store does not exist.")

                );

                return;

            }

            resolve(db);

        };

        request.onerror = () => {

            reject(request.error);

        };

    });

}


/* =====================================================
   5. DATABASE TRANSACTION
===================================================== */

async function databaseRequest(mode, callback) {

    const db = await getDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(

            ["media"],

            mode

        );

        const store = transaction.objectStore("media");

        let result;

        try {

            result = callback(store);

        } catch (error) {

            db.close();

            reject(error);

            return;

        }

        transaction.oncomplete = () => {

            db.close();

            resolve(result?.result);

        };

        transaction.onerror = () => {

            db.close();

            reject(transaction.error);

        };

        transaction.onabort = () => {

            db.close();

            reject(transaction.error);

        };

    });

}


/* =====================================================
   6. VALIDATE FILE
===================================================== */

function validateFile(file) {

    if (!(file instanceof File)) {

        throw new Error("فایل معتبر نیست.");

    }

    if (file.size === 0) {

        throw new Error("فایل خالی است.");

    }

    if (file.size > MEDIA_CONFIG.maxFileSize) {

        throw new Error(

            "حجم فایل بیشتر از ۲۰ مگابایت است."

        );

    }

    const category = getFileCategory(file);

    if (!category) {

        throw new Error(

            "فرمت فایل پشتیبانی نمی‌شود."

        );

    }

    return category;

}


/* =====================================================
   7. CREATE MEDIA RECORD
===================================================== */

function createMediaRecord(file, options = {}) {

    const category = validateFile(file);

    return {

        id: generateId(),

        projectId: options.projectId || MediaState.projectId,

        stepId: options.stepId || MediaState.stepId || null,

        name: file.name,

        title: options.title || file.name,

        description: options.description || "",

        mimeType: file.type,

        size: file.size,

        category,

        tag: options.tag || "other",

        blob: file,

        createdAt: new Date().toISOString(),

        updatedAt: new Date().toISOString()

    };

}


/* =====================================================
   8. SAVE MEDIA
===================================================== */

async function saveMedia(record) {

    if (!record.projectId) {

        throw new Error("پروژه مشخص نشده است.");

    }

    await databaseRequest("readwrite", store => {

        return store.add(record);

    });

    document.dispatchEvent(

        new CustomEvent("project-media:created", {

            detail: record

        })

    );

    return record;

}


/* =====================================================
   9. UPLOAD FILE
===================================================== */

async function uploadFile(file, options = {}) {

    if (MediaState.uploading) {

        throw new Error("یک عملیات بارگذاری در حال انجام است.");

    }

    try {

        MediaState.uploading = true;

        const category = validateFile(file);

        if (!MediaState.projectId && !options.projectId) {

            throw new Error("ابتدا یک پروژه انتخاب کنید.");

        }

        const record = createMediaRecord(file, {

            ...options,

            projectId: options.projectId || MediaState.projectId,

            stepId: options.stepId || MediaState.stepId

        });

        await saveMedia(record);

        await loadMedia(record.projectId);

        notify("فایل با موفقیت ذخیره شد.", "success");

        return record;

    } catch (error) {

        notify(error.message, "error");

        throw error;

    } finally {

        MediaState.uploading = false;

    }

}


/* =====================================================
   10. LOAD MEDIA
===================================================== */

async function loadMedia(projectId = MediaState.projectId) {

    if (!projectId) return [];

    const db = await getDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(

            ["media"],

            "readonly"

        );

        const store = transaction.objectStore("media");

        const request = store.getAll();

        request.onsuccess = () => {

            MediaState.media = request.result

                .filter(item => item.projectId === projectId)

                .sort((a, b) =>

                    new Date(b.createdAt) -

                    new Date(a.createdAt)

                );

            MediaState.totalSize = MediaState.media.reduce(

                (total, item) => total + item.size,

                0

            );

            renderMedia();

            resolve(MediaState.media);

        };

        request.onerror = () => {

            reject(request.error);

        };

        transaction.oncomplete = () => db.close();

        transaction.onerror = () => {

            db.close();

        };

    });

}


/* =====================================================
   11. GET MEDIA
===================================================== */

async function getMedia(mediaId) {

    return databaseRequest("readonly", store => {

        return store.get(mediaId);

    });

}


/* =====================================================
   12. UPDATE MEDIA
===================================================== */

async function updateMedia(mediaId, changes = {}) {

    const current = await getMedia(mediaId);

    if (!current) {

        throw new Error("فایل پیدا نشد.");

    }

    const updated = {

        ...current,

        title: changes.title ?? current.title,

        description: changes.description ?? current.description,

        tag: changes.tag ?? current.tag,

        updatedAt: new Date().toISOString()

    };

    await databaseRequest("readwrite", store => {

        return store.put(updated);

    });

    await loadMedia(current.projectId);

    document.dispatchEvent(

        new CustomEvent("project-media:updated", {

            detail: updated

        })

    );

    return updated;

}


/* =====================================================
   13. DELETE MEDIA
===================================================== */

async function deleteMedia(mediaId) {

    const media = await getMedia(mediaId);

    if (!media) return false;

    const confirmed = confirm(

        `فایل «${media.name}» حذف شود؟`

    );

    if (!confirmed) return false;

    await databaseRequest("readwrite", store => {

        return store.delete(mediaId);

    });

    await loadMedia(media.projectId);

    document.dispatchEvent(

        new CustomEvent("project-media:deleted", {

            detail: {

                id: mediaId,

                projectId: media.projectId,

                stepId: media.stepId

            }

        })

    );

    notify("فایل حذف شد.", "success");

    return true;

}


/* =====================================================
   14. CREATE OBJECT URL
===================================================== */

function createObjectURL(blob) {

    return URL.createObjectURL(blob);

}


/* =====================================================
   15. IMAGE PREVIEW
===================================================== */

function previewImage(mediaId) {

    const media = MediaState.media.find(

        item => item.id === mediaId

    );

    if (!media || !media.mimeType.startsWith("image/")) {

        return false;

    }

    const url = createObjectURL(media.blob);

    const overlay = document.createElement("div");

    overlay.className = "media-lightbox";

    overlay.innerHTML = `

        <div class="media-lightbox-content">

            <button

                type="button"

                class="media-lightbox-close"

                aria-label="بستن"

            >

                ×

            </button>

            <img

                src="${url}"

                alt="${escapeHTML(media.title)}"

            >

            <p>${escapeHTML(media.title)}</p>

        </div>

    `;

    document.body.appendChild(overlay);

    const close = () => {

        URL.revokeObjectURL(url);

        overlay.remove();

    };

    overlay.querySelector("button").addEventListener(

        "click",

        close

    );

    overlay.addEventListener("click", event => {

        if (event.target === overlay) close();

    });

    return true;

}


/* =====================================================
   16. DOWNLOAD MEDIA
===================================================== */

async function downloadMedia(mediaId) {

    const media = await getMedia(mediaId);

    if (!media) {

        notify("فایل پیدا نشد.", "error");

        return false;

    }

    const url = URL.createObjectURL(media.blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = media.name;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    return true;

}


/* =====================================================
   17. MEDIA CARD
===================================================== */

function renderMediaCard(media) {

    const isImage = media.mimeType.startsWith("image/");

    return `

        <article

            class="media-card"

            data-media-id="${escapeHTML(media.id)}"

        >

            <div class="media-card-preview">

                ${isImage

                    ? `

                        <div class="media-image-placeholder">

                            🖼️

                        </div>

                    `

                    : `

                        <div class="media-document-icon">

                            📄

                        </div>

                    `

                }

            </div>


            <div class="media-card-content">

                <h4>${escapeHTML(media.title)}</h4>

                <p>${escapeHTML(media.description || "بدون توضیحات")}</p>

                <div class="media-card-meta">

                    <span>${formatSize(media.size)}</span>

                    <span>${getCategoryLabel(media.tag)}</span>

                </div>

            </div>


            <footer class="media-card-actions">

                ${isImage

                    ? `

                        <button

                            data-media-action="preview"

                            data-id="${escapeHTML(media.id)}"

                        >

                            مشاهده

                        </button>

                    `

                    : ""

                }

                <button

                    data-media-action="download"

                    data-id="${escapeHTML(media.id)}"

                >

                    دانلود

                </button>

                <button

                    data-media-action="edit"

                    data-id="${escapeHTML(media.id)}"

                >

                    ویرایش

                </button>

                <button

                    data-media-action="delete"

                    data-id="${escapeHTML(media.id)}"

                >

                    حذف

                </button>

            </footer>

        </article>

    `;

}


/* =====================================================
   18. RENDER MEDIA
===================================================== */

function renderMedia() {

    const container = document.getElementById(

        "mediaList"

    );

    if (!container) return;

    if (!MediaState.media.length) {

        container.innerHTML = `

            <div class="media-empty">

                <div>📁</div>

                <h4>هنوز فایلی ثبت نشده است.</h4>

                <p>تصاویر و مستندات پروژه را اضافه کنید.</p>

            </div>

        `;

    } else {

        container.innerHTML = MediaState.media

            .map(renderMediaCard)

            .join("");

    }

    const sizeElement = document.getElementById(

        "mediaTotalSize"

    );

    if (sizeElement) {

        sizeElement.textContent = formatSize(

            MediaState.totalSize

        );

    }

    const countElement = document.getElementById(

        "mediaCount"

    );

    if (countElement) {

        countElement.textContent =

            MediaState.media.length.toLocaleString("fa-IR");

    }

}


/* =====================================================
   19. MEDIA EDITOR
===================================================== */

function editMedia(mediaId) {

    const media = MediaState.media.find(

        item => item.id === mediaId

    );

    if (!media) return false;

    const title = prompt(

        "عنوان فایل:",

        media.title

    );

    if (title === null) return false;

    const description = prompt(

        "توضیحات:",

        media.description

    );

    if (description === null) return false;

    return updateMedia(mediaId, {

        title,

        description

    });

}


/* =====================================================
   20. FILE INPUT
===================================================== */

function openFilePicker(options = {}) {

    const input = document.createElement("input");

    input.type = "file";

    input.multiple = options.multiple !== false;

    input.accept = [

        ...MEDIA_CONFIG.allowedTypes.image,

        ...MEDIA_CONFIG.allowedTypes.document

    ].join(",");

    input.addEventListener("change", async () => {

        for (const file of input.files) {

            try {

                await uploadFile(file, options);

            } catch (error) {

                console.error(error);

            }

        }

    });

    input.click();

}


/* =====================================================
   21. DRAG AND DROP
===================================================== */

function setupDragAndDrop(element) {

    if (!element) return;

    element.addEventListener("dragover", event => {

        event.preventDefault();

        element.classList.add("drag-over");

    });

    element.addEventListener("dragleave", () => {

        element.classList.remove("drag-over");

    });

    element.addEventListener("drop", async event => {

        event.preventDefault();

        element.classList.remove("drag-over");

        const files = [...event.dataTransfer.files];

        for (const file of files) {

            try {

                await uploadFile(file);

            } catch (error) {

                console.error(error);

            }

        }

    });

}


/* =====================================================
   22. MAIN RENDER
===================================================== */

function renderMain() {

    const container = document.getElementById(

        MEDIA_CONFIG.containerId

    );

    if (!container) {

        throw new Error("Media container not found.");

    }

    container.innerHTML = `

        <section class="project-media-module" dir="rtl">

            <header class="media-header">

                <div>

                    <h3>فایل‌های پروژه</h3>

                    <p>مدیریت تصاویر و مستندات آموزشی</p>

                </div>

                <button

                    type="button"

                    class="btn btn-primary"

                    data-media-action="upload"

                >

                    + افزودن فایل

                </button>

            </header>


            <div class="media-statistics">

                <div>

                    <span>تعداد فایل‌ها</span>

                    <strong id="mediaCount">۰</strong>

                </div>

                <div>

                    <span>حجم مصرف‌شده</span>

                    <strong id="mediaTotalSize">۰ B</strong>

                </div>

            </div>


            <div class="media-upload-zone" id="mediaDropZone">

                <div>📤</div>

                <p>فایل‌ها را اینجا رها کنید</p>

                <small>حداکثر حجم هر فایل: ۲۰ مگابایت</small>

            </div>


            <div class="media-grid" id="mediaList"></div>

        </section>

    `;

    setupDragAndDrop(

        document.getElementById("mediaDropZone")

    );

}


/* =====================================================
   23. EVENTS
===================================================== */

function handleClick(event) {

    const button = event.target.closest(

        "[data-media-action]"

    );

    if (!button) return;

    const action = button.dataset.mediaAction;

    const id = button.dataset.id;

    switch (action) {

        case "upload":

            openFilePicker({

                projectId: MediaState.projectId,

                stepId: MediaState.stepId

            });

            break;


        case "preview":

            previewImage(id);

            break;


        case "download":

            downloadMedia(id);

            break;


        case "edit":

            editMedia(id);

            break;


        case "delete":

            deleteMedia(id);

            break;

    }

}


/* =====================================================
   24. INITIALIZATION
===================================================== */

function initProjectMedia(options = {}) {

    if (MediaState.initialized) {

        return ProjectMedia;

    }

    const container = document.getElementById(

        options.containerId || MEDIA_CONFIG.containerId

    );

    if (!container) {

        throw new Error("Media container not found.");

    }

    renderMain();

    container.addEventListener("click", handleClick);

    MediaState.initialized = true;

    return ProjectMedia;

}


/* =====================================================
   25. OPEN PROJECT MEDIA
===================================================== */

async function openProjectMedia(projectId, stepId = null) {

    if (!projectId) {

        throw new Error("Project ID is required.");

    }

    MediaState.projectId = projectId;

    MediaState.stepId = stepId;

    return loadMedia(projectId);

}


/* =====================================================
   26. GET STEP MEDIA
===================================================== */

async function getStepMedia(stepId) {

    const db = await getDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(

            ["media"],

            "readonly"

        );

        const store = transaction.objectStore("media");

        const request = store.getAll();

        request.onsuccess = () => {

            resolve(

                request.result.filter(

                    item => item.stepId === stepId

                )

            );

        };

        request.onerror = () => {

            reject(request.error);

        };

        transaction.oncomplete = () => db.close();

    });

}


/* =====================================================
   27. CLEANUP
===================================================== */

function cleanup() {

    MediaState.projectId = null;

    MediaState.stepId = null;

    MediaState.media = [];

    MediaState.totalSize = 0;

    renderMedia();

}


/* =====================================================
   28. PUBLIC API
===================================================== */

const ProjectMedia = {

    init: initProjectMedia,

    open: openProjectMedia,

    upload: uploadFile,

    load: loadMedia,

    get: getMedia,

    getStepMedia,

    update: updateMedia,

    delete: deleteMedia,

    preview: previewImage,

    download: downloadMedia,

    selectFiles: openFilePicker,

    cleanup,

    getState() {

        return structuredClone({

            ...MediaState,

            media: MediaState.media.map(

                ({ blob, ...item }) => item

            )

        });

    }

};


/* =====================================================
   29. EXPORTS
===================================================== */

export {

    MEDIA_CONFIG,

    MediaState,

    initProjectMedia,

    openProjectMedia,

    uploadFile,

    loadMedia,

    getMedia,

    getStepMedia,

    updateMedia,

    deleteMedia,

    previewImage,

    downloadMedia,

    cleanup

};

export default ProjectMedia;


/* =====================================================
   END OF PROJECT-MEDIA.JS
===================================================== */