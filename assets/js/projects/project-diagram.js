/* =====================================================
   TERMINAL-COMMANDS V5
   PROJECT DIAGRAM MANAGER

   File:
   assets/js/projects/project-diagram.js

   Version: 5.0.0

   Storage: IndexedDB
   Mode: Offline

   Description:
   Visual Workflow Diagram Manager
===================================================== */


/* =====================================================
   1. CONFIGURATION
===================================================== */

const DIAGRAM_CONFIG = {

    containerId: "projectDiagram",

    maxNodes: 200,

    maxConnections: 500,

    maxTitleLength: 150,

    maxDescriptionLength: 2000,

    gridSize: 20,

    nodeWidth: 180,

    nodeHeight: 90,

    nodeTypes: {

        start: {
            label: "شروع",
            color: "#16a34a",
            shape: "start"
        },

        process: {
            label: "فرایند",
            color: "#2563eb",
            shape: "rectangle"
        },

        decision: {
            label: "تصمیم‌گیری",
            color: "#d97706",
            shape: "diamond"
        },

        input: {
            label: "ورودی",
            color: "#7c3aed",
            shape: "input"
        },

        output: {
            label: "خروجی",
            color: "#0891b2",
            shape: "output"
        },

        end: {
            label: "پایان",
            color: "#dc2626",
            shape: "end"
        }

    },

    events: {

        created: "project-diagram:created",

        updated: "project-diagram:updated",

        deleted: "project-diagram:deleted",

        nodeAdded: "project-diagram:node-added",

        nodeUpdated: "project-diagram:node-updated",

        nodeDeleted: "project-diagram:node-deleted",

        connectionAdded: "project-diagram:connection-added",

        error: "project-diagram:error"

    }

};


/* =====================================================
   2. STATE
===================================================== */

const DiagramState = {

    initialized: false,

    projectId: null,

    diagramId: null,

    title: "نمودار فرایند پروژه",

    description: "",

    nodes: [],

    connections: [],

    selectedNode: null,

    editingNode: null,

    connectingNode: null,

    scale: 1,

    offsetX: 0,

    offsetY: 0,

    dragging: false,

    dragNodeId: null,

    dragOffsetX: 0,

    dragOffsetY: 0,

    dirty: false,

    saving: false,

    loading: false

};


/* =====================================================
   3. UTILITIES
===================================================== */

function $(selector, root = document) {

    return root.querySelector(selector);

}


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


function emit(eventName, detail = {}) {

    document.dispatchEvent(

        new CustomEvent(eventName, {

            detail

        })

    );

}


function clamp(value, min, max) {

    return Math.max(min, Math.min(max, value));

}


function snapToGrid(value) {

    const grid = DIAGRAM_CONFIG.gridSize;

    return Math.round(value / grid) * grid;

}


/* =====================================================
   4. VALIDATION
===================================================== */

function validateNode(data) {

    const errors = [];

    if (!data.title?.trim()) {

        errors.push("عنوان گره الزامی است.");

    }

    if (data.title.length > DIAGRAM_CONFIG.maxTitleLength) {

        errors.push("عنوان گره بیش از حد طولانی است.");

    }

    if (!DIAGRAM_CONFIG.nodeTypes[data.type]) {

        errors.push("نوع گره معتبر نیست.");

    }

    if (

        data.description.length >

        DIAGRAM_CONFIG.maxDescriptionLength

    ) {

        errors.push("توضیحات بیش از حد طولانی است.");

    }

    return {

        valid: errors.length === 0,

        errors

    };

}


/* =====================================================
   5. NODE FACTORY
===================================================== */

function createNode(data = {}) {

    if (DiagramState.nodes.length >= DIAGRAM_CONFIG.maxNodes) {

        throw new Error("تعداد گره‌ها به حداکثر مجاز رسیده است.");

    }

    const node = {

        id: generateId(),

        title: data.title || "مرحله جدید",

        description: data.description || "",

        type: data.type || "process",

        x: snapToGrid(data.x ?? 100),

        y: snapToGrid(data.y ?? 100),

        width: data.width || DIAGRAM_CONFIG.nodeWidth,

        height: data.height || DIAGRAM_CONFIG.nodeHeight,

        stepId: data.stepId || null,

        createdAt: new Date().toISOString(),

        updatedAt: new Date().toISOString()

    };

    const validation = validateNode(node);

    if (!validation.valid) {

        throw new Error(validation.errors.join(" "));

    }

    return node;

}


/* =====================================================
   6. CONNECTION FACTORY
===================================================== */

function createConnection(from, to, label = "") {

    if (from === to) {

        throw new Error("اتصال یک گره به خودش مجاز نیست.");

    }

    if (

        !DiagramState.nodes.some(node => node.id === from) ||

        !DiagramState.nodes.some(node => node.id === to)

    ) {

        throw new Error("گره مبدأ یا مقصد وجود ندارد.");

    }

    if (DiagramState.connections.some(connection =>

        connection.from === from &&

        connection.to === to

    )) {

        throw new Error("این اتصال قبلاً ایجاد شده است.");

    }

    if (

        DiagramState.connections.length >=

        DIAGRAM_CONFIG.maxConnections

    ) {

        throw new Error("تعداد اتصالات به حداکثر مجاز رسیده است.");

    }

    return {

        id: generateId(),

        from,

        to,

        label,

        createdAt: new Date().toISOString()

    };

}


/* =====================================================
   7. DATABASE
===================================================== */

function getDatabase() {

    return new Promise((resolve, reject) => {

        const request = indexedDB.open("TerminalCommandsV5");

        request.onsuccess = () => {

            const db = request.result;

            if (!db.objectStoreNames.contains("projects")) {

                db.close();

                reject(new Error("Projects store not found."));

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
   8. LOAD DIAGRAM
===================================================== */

async function loadDiagram(projectId) {

    const db = await getDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(

            ["projects"],

            "readonly"

        );

        const store = transaction.objectStore("projects");

        const request = store.get(projectId);

        request.onsuccess = () => {

            const project = request.result;

            if (!project) {

                reject(new Error("پروژه پیدا نشد."));

                return;

            }

            const diagram = project.diagram || {};

            DiagramState.projectId = projectId;

            DiagramState.diagramId = diagram.id || generateId();

            DiagramState.title = diagram.title ||

                "نمودار فرایند پروژه";

            DiagramState.description =

                diagram.description || "";

            DiagramState.nodes = Array.isArray(diagram.nodes)

                ? diagram.nodes

                : [];

            DiagramState.connections = Array.isArray(

                diagram.connections

            )

                ? diagram.connections

                : [];

            DiagramState.dirty = false;

            resolve(DiagramState);

        };

        request.onerror = () => reject(request.error);

        transaction.oncomplete = () => db.close();

        transaction.onerror = () => db.close();

    });

}


/* =====================================================
   9. SAVE DIAGRAM
===================================================== */

async function saveDiagram() {

    if (!DiagramState.projectId) {

        throw new Error("پروژه انتخاب نشده است.");

    }

    if (DiagramState.saving) return false;

    DiagramState.saving = true;

    const db = await getDatabase();

    try {

        await new Promise((resolve, reject) => {

            const transaction = db.transaction(

                ["projects"],

                "readwrite"

            );

            const store = transaction.objectStore("projects");

            const request = store.get(DiagramState.projectId);

            request.onsuccess = () => {

                const project = request.result;

                if (!project) {

                    transaction.abort();

                    reject(new Error("پروژه پیدا نشد."));

                    return;

                }

                project.diagram = {

                    id: DiagramState.diagramId,

                    title: DiagramState.title,

                    description: DiagramState.description,

                    nodes: DiagramState.nodes,

                    connections: DiagramState.connections,

                    updatedAt: new Date().toISOString()

                };

                store.put(project);

            };

            transaction.oncomplete = resolve;

            transaction.onerror = () => reject(transaction.error);

            transaction.onabort = () => reject(transaction.error);

        });

        DiagramState.dirty = false;

        emit(DIAGRAM_CONFIG.events.updated, {

            projectId: DiagramState.projectId,

            diagramId: DiagramState.diagramId

        });

        notify("نمودار ذخیره شد.", "success");

        return true;

    } finally {

        db.close();

        DiagramState.saving = false;

    }

}


/* =====================================================
   10. ADD NODE
===================================================== */

function addNode(data = {}) {

    const node = createNode({

        ...data,

        x: data.x ?? 100 + DiagramState.nodes.length * 30,

        y: data.y ?? 100 + DiagramState.nodes.length * 30

    });

    DiagramState.nodes.push(node);

    DiagramState.selectedNode = node.id;

    DiagramState.dirty = true;

    renderDiagram();

    emit(DIAGRAM_CONFIG.events.nodeAdded, {

        node

    });

    return node;

}


/* =====================================================
   11. UPDATE NODE
===================================================== */

function updateNode(nodeId, changes = {}) {

    const index = DiagramState.nodes.findIndex(

        node => node.id === nodeId

    );

    if (index === -1) return false;

    const updated = {

        ...DiagramState.nodes[index],

        ...changes,

        updatedAt: new Date().toISOString()

    };

    const validation = validateNode(updated);

    if (!validation.valid) {

        throw new Error(validation.errors.join(" "));

    }

    DiagramState.nodes[index] = updated;

    DiagramState.dirty = true;

    renderDiagram();

    emit(DIAGRAM_CONFIG.events.nodeUpdated, {

        node: updated

    });

    return updated;

}


/* =====================================================
   12. DELETE NODE
===================================================== */

function deleteNode(nodeId) {

    const node = DiagramState.nodes.find(

        item => item.id === nodeId

    );

    if (!node) return false;

    DiagramState.nodes = DiagramState.nodes.filter(

        item => item.id !== nodeId

    );

    DiagramState.connections = DiagramState.connections.filter(

        connection =>

            connection.from !== nodeId &&

            connection.to !== nodeId

    );

    if (DiagramState.selectedNode === nodeId) {

        DiagramState.selectedNode = null;

    }

    DiagramState.dirty = true;

    renderDiagram();

    emit(DIAGRAM_CONFIG.events.nodeDeleted, {

        nodeId

    });

    return true;

}


/* =====================================================
   13. ADD CONNECTION
===================================================== */

function addConnection(from, to, label = "") {

    const connection = createConnection(from, to, label);

    DiagramState.connections.push(connection);

    DiagramState.dirty = true;

    renderDiagram();

    emit(DIAGRAM_CONFIG.events.connectionAdded, {

        connection

    });

    return connection;

}


/* =====================================================
   14. DELETE CONNECTION
===================================================== */

function deleteConnection(connectionId) {

    const initialLength = DiagramState.connections.length;

    DiagramState.connections = DiagramState.connections.filter(

        item => item.id !== connectionId

    );

    if (DiagramState.connections.length === initialLength) {

        return false;

    }

    DiagramState.dirty = true;

    renderDiagram();

    return true;

}


/* =====================================================
   15. NODE EDITOR
===================================================== */

function openNodeEditor(node = null) {

    const modal = $("#diagramNodeModal");

    if (!modal) return;

    DiagramState.editingNode = node?.id || null;

    modal.innerHTML = `

        <div class="diagram-modal-content" dir="rtl">

            <header>

                <h3>${node ? "ویرایش گره" : "افزودن گره"}</h3>

                <button

                    type="button"

                    data-diagram-action="close-modal"

                >

                    ×

                </button>

            </header>


            <form id="diagramNodeForm">

                <label>

                    عنوان

                    <input

                        name="title"

                        maxlength="150"

                        required

                        value="${escapeHTML(node?.title || "")}"

                    >

                </label>


                <label>

                    نوع گره

                    <select name="type">

                        ${Object.entries(DIAGRAM_CONFIG.nodeTypes)

                            .map(([value, item]) => `

                                <option

                                    value="${value}"

                                    ${node?.type === value ? "selected" : ""}

                                >

                                    ${item.label}

                                </option>

                            `).join("")}

                    </select>

                </label>


                <label>

                    توضیحات

                    <textarea name="description">${escapeHTML(

                        node?.description || ""

                    )}</textarea>

                </label>


                <footer>

                    <button type="submit">

                        ذخیره

                    </button>

                    <button

                        type="button"

                        data-diagram-action="close-modal"

                    >

                        انصراف

                    </button>

                </footer>

            </form>

        </div>

    `;

    modal.hidden = false;

}


/* =====================================================
   16. SAVE NODE EDITOR
===================================================== */

function saveNodeEditor(event) {

    event.preventDefault();

    const form = event.target;

    const data = new FormData(form);

    const changes = {

        title: String(data.get("title") || "").trim(),

        type: data.get("type"),

        description: String(

            data.get("description") || ""

        ).trim()

    };

    try {

        if (DiagramState.editingNode) {

            updateNode(DiagramState.editingNode, changes);

        } else {

            addNode(changes);

        }

        closeNodeEditor();

    } catch (error) {

        notify(error.message, "error");

    }

}


/* =====================================================
   17. CLOSE MODAL
===================================================== */

function closeNodeEditor() {

    const modal = $("#diagramNodeModal");

    if (modal) {

        modal.hidden = true;

        modal.innerHTML = "";

    }

    DiagramState.editingNode = null;

}


/* =====================================================
   18. NODE HTML
===================================================== */

function renderNode(node) {

    const config = DIAGRAM_CONFIG.nodeTypes[node.type];

    const selected = DiagramState.selectedNode === node.id;

    return `

        <div

            class="diagram-node diagram-node-${node.type}"

            data-node-id="${escapeHTML(node.id)}"

            style="

                left:${node.x}px;

                top:${node.y}px;

                width:${node.width}px;

                min-height:${node.height}px;

                --node-color:${config.color};

            "

        >

            <div class="diagram-node-content">

                <strong>${escapeHTML(node.title)}</strong>

                <small>${config.label}</small>

            </div>


            <div class="diagram-node-actions">

                <button

                    type="button"

                    data-diagram-action="edit-node"

                    data-id="${escapeHTML(node.id)}"

                    aria-label="ویرایش گره"

                >

                    ✎

                </button>

                <button

                    type="button"

                    data-diagram-action="connect-node"

                    data-id="${escapeHTML(node.id)}"

                    aria-label="اتصال گره"

                >

                    ↗

                </button>

                <button

                    type="button"

                    data-diagram-action="delete-node"

                    data-id="${escapeHTML(node.id)}"

                    aria-label="حذف گره"

                >

                    ×

                </button>

            </div>

        </div>

    `;

}


/* =====================================================
   19. SVG CONNECTIONS
===================================================== */

function renderConnections() {

    const paths = DiagramState.connections.map(connection => {

        const from = DiagramState.nodes.find(

            node => node.id === connection.from

        );

        const to = DiagramState.nodes.find(

            node => node.id === connection.to

        );

        if (!from || !to) return "";

        const x1 = from.x + from.width;

        const y1 = from.y + from.height / 2;

        const x2 = to.x;

        const y2 = to.y + to.height / 2;

        const middle = (x1 + x2) / 2;

        const path = `M ${x1} ${y1} C ${middle} ${y1}, ${middle} ${y2}, ${x2} ${y2}`;

        return `

            <g class="diagram-connection-group">

                <path

                    d="${path}"

                    class="diagram-connection"

                    marker-end="url(#diagramArrow)"

                />

                <path

                    d="${path}"

                    class="diagram-connection-hit"

                    data-connection-id="${escapeHTML(connection.id)}"

                />

                ${connection.label

                    ? `

                        <text

                            x="${middle}"

                            y="${(y1 + y2) / 2 - 8}"

                            class="diagram-connection-label"

                        >

                            ${escapeHTML(connection.label)}

                        </text>

                    `

                    : ""

                }

            </g>

        `;

    }).join("");

    return `

        <svg

            class="diagram-connections"

            xmlns="http://www.w3.org/2000/svg"

        >

            <defs>

                <marker

                    id="diagramArrow"

                    markerWidth="10"

                    markerHeight="10"

                    refX="8"

                    refY="3"

                    orient="auto"

                >

                    <path

                        d="M0,0 L0,6 L9,3 z"

                        fill="currentColor"

                    />

                </marker>

            </defs>

            ${paths}

        </svg>

    `;

}


/* =====================================================
   20. RENDER DIAGRAM
===================================================== */

function renderDiagram() {

    const canvas = $("#diagramCanvas");

    if (!canvas) return;

    canvas.innerHTML = `

        ${renderConnections()}

        <div class="diagram-nodes">

            ${DiagramState.nodes.map(renderNode).join("")}

        </div>

    `;

    const nodesLayer = $(".diagram-nodes", canvas);

    if (nodesLayer) {

        nodesLayer.style.transform =

            `translate(${DiagramState.offsetX}px, ${DiagramState.offsetY}px) scale(${DiagramState.scale})`;

        nodesLayer.style.transformOrigin = "0 0";

    }

    const svg = $(".diagram-connections", canvas);

    if (svg) {

        svg.style.transform =

            `translate(${DiagramState.offsetX}px, ${DiagramState.offsetY}px) scale(${DiagramState.scale})`;

        svg.style.transformOrigin = "0 0";

    }

    $("#diagramSaveStatus")?.replaceChildren(

        document.createTextNode(

            DiagramState.dirty

                ? "تغییرات ذخیره نشده"

                : "ذخیره شده"

        )

    );

}


/* =====================================================
   21. ADD NODE BUTTON
===================================================== */

function handleAddNode() {

    openNodeEditor();

}


/* =====================================================
   22. NODE SELECTION
===================================================== */

function selectNode(nodeId) {

    DiagramState.selectedNode = nodeId;

    renderDiagram();

}


/* =====================================================
   23. CONNECTION MODE
===================================================== */

function startConnection(nodeId) {

    if (!DiagramState.connectingNode) {

        DiagramState.connectingNode = nodeId;

        notify("گره مقصد را انتخاب کنید.", "info");

        return;

    }

    const from = DiagramState.connectingNode;

    DiagramState.connectingNode = null;

    try {

        addConnection(from, nodeId);

    } catch (error) {

        notify(error.message, "error");

    }

}


/* =====================================================
   24. POINTER COORDINATES
===================================================== */

function getCanvasCoordinates(event) {

    const canvas = $("#diagramCanvas");

    const rect = canvas.getBoundingClientRect();

    return {

        x: (event.clientX - rect.left - DiagramState.offsetX) /

            DiagramState.scale,

        y: (event.clientY - rect.top - DiagramState.offsetY) /

            DiagramState.scale

    };

}


/* =====================================================
   25. DRAG NODE
===================================================== */

function startDrag(event, nodeId) {

    if (event.target.closest("button")) return;

    const node = DiagramState.nodes.find(

        item => item.id === nodeId

    );

    if (!node) return;

    const position = getCanvasCoordinates(event);

    DiagramState.dragging = true;

    DiagramState.dragNodeId = nodeId;

    DiagramState.dragOffsetX = position.x - node.x;

    DiagramState.dragOffsetY = position.y - node.y;

    event.currentTarget.setPointerCapture?.(event.pointerId);

}


/* =====================================================
   26. MOVE NODE
===================================================== */

function moveDrag(event) {

    if (!DiagramState.dragging) return;

    const position = getCanvasCoordinates(event);

    const node = DiagramState.nodes.find(

        item => item.id === DiagramState.dragNodeId

    );

    if (!node) return;

    node.x = snapToGrid(

        Math.max(0, position.x - DiagramState.dragOffsetX)

    );

    node.y = snapToGrid(

        Math.max(0, position.y - DiagramState.dragOffsetY)

    );

    DiagramState.dirty = true;

    renderDiagram();

}


/* =====================================================
   27. STOP DRAG
===================================================== */

function stopDrag() {

    DiagramState.dragging = false;

    DiagramState.dragNodeId = null;

}


/* =====================================================
   28. ZOOM
===================================================== */

function zoomDiagram(direction) {

    DiagramState.scale = clamp(

        DiagramState.scale + direction * 0.1,

        0.4,

        2

    );

    renderDiagram();

}


/* =====================================================
   29. RESET VIEW
===================================================== */

function resetDiagramView() {

    DiagramState.scale = 1;

    DiagramState.offsetX = 0;

    DiagramState.offsetY = 0;

    renderDiagram();

}


/* =====================================================
   30. EXPORT JSON
===================================================== */

function exportDiagramJSON() {

    const data = {

        version: 1,

        projectId: DiagramState.projectId,

        diagramId: DiagramState.diagramId,

        title: DiagramState.title,

        description: DiagramState.description,

        nodes: DiagramState.nodes,

        connections: DiagramState.connections,

        exportedAt: new Date().toISOString()

    };

    downloadFile(

        JSON.stringify(data, null, 2),

        "application/json",

        "project-diagram.json"

    );

}


/* =====================================================
   31. DOWNLOAD FILE
===================================================== */

function downloadFile(content, mimeType, filename) {

    const blob = new Blob([content], {

        type: mimeType

    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = filename;

    link.click();

    URL.revokeObjectURL(url);

}


/* =====================================================
   32. EXPORT SVG
===================================================== */

function exportDiagramSVG() {

    const width = Math.max(

        800,

        ...DiagramState.nodes.map(node => node.x + node.width + 100)

    );

    const height = Math.max(

        500,

        ...DiagramState.nodes.map(node => node.y + node.height + 100)

    );

    const nodes = DiagramState.nodes.map(node => {

        const config = DIAGRAM_CONFIG.nodeTypes[node.type];

        return `

            <rect

                x="${node.x}"

                y="${node.y}"

                width="${node.width}"

                height="${node.height}"

                rx="12"

                fill="#ffffff"

                stroke="${config.color}"

                stroke-width="2"

            />

            <text

                x="${node.x + node.width / 2}"

                y="${node.y + 38}"

                text-anchor="middle"

                font-size="15"

                fill="#111827"

            >

                ${escapeHTML(node.title)}

            </text>

        `;

    }).join("");

    const svg = `

        <svg

            xmlns="http://www.w3.org/2000/svg"

            width="${width}"

            height="${height}"

            viewBox="0 0 ${width} ${height}"

        >

            <rect

                width="100%"

                height="100%"

                fill="#f8fafc"

            />

            ${nodes}

        </svg>

    `;

    downloadFile(

        svg,

        "image/svg+xml",

        "project-diagram.svg"

    );

}


/* =====================================================
   33. MAIN HTML
===================================================== */

function renderMain() {

    const container = document.getElementById(

        DIAGRAM_CONFIG.containerId

    );

    if (!container) {

        throw new Error("Diagram container not found.");

    }

    container.innerHTML = `

        <section class="project-diagram-module" dir="rtl">

            <header class="diagram-header">

                <div>

                    <h3>نمودار فرایند پروژه</h3>

                    <p>نمایش بصری مراحل و ارتباط آن‌ها</p>

                </div>

            </header>


            <div class="diagram-toolbar">

                <button

                    type="button"

                    data-diagram-action="add-node"

                >

                    + افزودن گره

                </button>


                <button

                    type="button"

                    data-diagram-action="zoom-in"

                >

                    بزرگ‌نمایی +

                </button>


                <button

                    type="button"

                    data-diagram-action="zoom-out"

                >

                    کوچک‌نمایی -

                </button>


                <button

                    type="button"

                    data-diagram-action="reset-view"

                >

                    بازنشانی نما

                </button>


                <button

                    type="button"

                    data-diagram-action="save"

                >

                    ذخیره نمودار

                </button>


                <button

                    type="button"

                    data-diagram-action="export-json"

                >

                    خروجی JSON

                </button>


                <button

                    type="button"

                    data-diagram-action="export-svg"

                >

                    خروجی SVG

                </button>

            </div>


            <div class="diagram-information">

                <span id="diagramSaveStatus">

                    ذخیره شده

                </span>

                <span>

                    گره‌ها:

                    <strong id="diagramNodeCount">۰</strong>

                </span>

                <span>

                    اتصالات:

                    <strong id="diagramConnectionCount">۰</strong>

                </span>

            </div>


            <div

                id="diagramCanvas"

                class="diagram-canvas"

            ></div>


            <div

                id="diagramNodeModal"

                class="diagram-modal"

                hidden

            ></div>

        </section>

    `;

    renderDiagram();

}


/* =====================================================
   34. EVENT HANDLERS
===================================================== */

function handleClick(event) {

    const button = event.target.closest(

        "[data-diagram-action]"

    );

    if (!button) return;

    const action = button.dataset.diagramAction;

    const id = button.dataset.id;

    switch (action) {

        case "add-node":

            handleAddNode();

            break;


        case "edit-node": {

            const node = DiagramState.nodes.find(

                item => item.id === id

            );

            if (node) openNodeEditor(node);

            break;

        }


        case "delete-node":

            if (confirm("این گره حذف شود؟")) {

                deleteNode(id);

            }

            break;


        case "connect-node":

            startConnection(id);

            break;


        case "close-modal":

            closeNodeEditor();

            break;


        case "zoom-in":

            zoomDiagram(1);

            break;


        case "zoom-out":

            zoomDiagram(-1);

            break;


        case "reset-view":

            resetDiagramView();

            break;


        case "save":

            saveDiagram();

            break;


        case "export-json":

            exportDiagramJSON();

            break;


        case "export-svg":

            exportDiagramSVG();

            break;

    }

}


function handleSubmit(event) {

    if (event.target.id === "diagramNodeForm") {

        saveNodeEditor(event);

    }

}


function handlePointerDown(event) {

    const nodeElement = event.target.closest(

        "[data-node-id]"

    );

    if (!nodeElement) return;

    startDrag(event, nodeElement.dataset.nodeId);

}


function handlePointerMove(event) {

    moveDrag(event);

}


function handlePointerUp() {

    stopDrag();

}


/* =====================================================
   35. BIND EVENTS
===================================================== */

function bindEvents(container) {

    container.addEventListener("click", handleClick);

    container.addEventListener("submit", handleSubmit);

    container.addEventListener("pointerdown", handlePointerDown);

    container.addEventListener("pointermove", handlePointerMove);

    container.addEventListener("pointerup", handlePointerUp);

    container.addEventListener("pointercancel", handlePointerUp);

}


/* =====================================================
   36. OPEN PROJECT
===================================================== */

async function openProjectDiagram(projectId) {

    if (!projectId) {

        throw new Error("Project ID is required.");

    }

    DiagramState.loading = true;

    try {

        await loadDiagram(projectId);

        renderDiagram();

        return DiagramState;

    } finally {

        DiagramState.loading = false;

    }

}


/* =====================================================
   37. INITIALIZATION
===================================================== */

function initProjectDiagram(options = {}) {

    if (DiagramState.initialized) {

        return ProjectDiagram;

    }

    const container = document.getElementById(

        options.containerId || DIAGRAM_CONFIG.containerId

    );

    if (!container) {

        throw new Error("Diagram container not found.");

    }

    renderMain();

    bindEvents(container);

    DiagramState.initialized = true;

    return ProjectDiagram;

}


/* =====================================================
   38. CLEAR DIAGRAM
===================================================== */

function clearDiagram() {

    if (!confirm("تمام گره‌ها و اتصالات حذف شوند؟")) {

        return false;

    }

    DiagramState.nodes = [];

    DiagramState.connections = [];

    DiagramState.selectedNode = null;

    DiagramState.dirty = true;

    renderDiagram();

    return true;

}


/* =====================================================
   39. PUBLIC API
===================================================== */

const ProjectDiagram = {

    init: initProjectDiagram,

    open: openProjectDiagram,

    save: saveDiagram,

    addNode,

    updateNode,

    deleteNode,

    addConnection,

    deleteConnection,

    selectNode,

    startConnection,

    zoom: zoomDiagram,

    resetView: resetDiagramView,

    exportJSON: exportDiagramJSON,

    exportSVG: exportDiagramSVG,

    clear: clearDiagram,

    getState() {

        return structuredClone(DiagramState);

    }

};


/* =====================================================
   40. EXPORTS
===================================================== */

export {

    DIAGRAM_CONFIG,

    DiagramState,

    initProjectDiagram,

    openProjectDiagram,

    loadDiagram,

    saveDiagram,

    addNode,

    updateNode,

    deleteNode,

    addConnection,

    deleteConnection,

    exportDiagramJSON,

    exportDiagramSVG,

    clearDiagram

};

export default ProjectDiagram;


/* =====================================================
   END OF PROJECT-DIAGRAM.JS
===================================================== */