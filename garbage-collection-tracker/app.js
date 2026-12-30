const STORAGE_KEY = "ecotrack_garbage_v1";

const SEED_TASKS = [
  {
    id: "et-101",
    zoneBlock: "Block A - North Gate",
    taskCategory: "Overflowing Bin",
    priority: "High",
    taskDate: new Date().toISOString().slice(0, 10),
    assignedCrew: "Truck #2",
    notes: "Dry waste bin is full; needs immediate clearance.",
    status: "Pending",
  },
  {
    id: "et-102",
    zoneBlock: "Block C - Basement",
    taskCategory: "Bin Repair / Replacement",
    priority: "Medium",
    taskDate: new Date().toISOString().slice(0, 10),
    assignedCrew: "Maintenance Team",
    notes: "Broken wheel on organic waste container.",
    status: "In Progress",
  },
];

const form = document.getElementById("garbage-form");
const formError = document.getElementById("form-error");
const tasksList = document.getElementById("tasks-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterCategory = document.getElementById("filter-category");

const statTotal = document.getElementById("stat-total");
const statPending = document.getElementById("stat-pending");
const statProgress = document.getElementById("stat-progress");
const statCompleted = document.getElementById("stat-completed");

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_TASKS));
      return [...SEED_TASKS];
    }
    return JSON.parse(raw);
  } catch {
    return [...SEED_TASKS];
  }
}

function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function statusBadgeClass(status) {
  if (status === "Pending") return "badge-pending";
  if (status === "In Progress") return "badge-progress";
  return "badge-completed";
}

function updateStats(tasks) {
  statTotal.textContent = tasks.length;
  statPending.textContent = tasks.filter((t) => t.status === "Pending").length;
  statProgress.textContent = tasks.filter((t) => t.status === "In Progress").length;
  statCompleted.textContent = tasks.filter((t) => t.status === "Completed").length;
}

function renderTasks() {
  const tasks = loadTasks();
  updateStats(tasks);

  const query = searchInput.value.trim().toLowerCase();
  const statusVal = filterStatus.value;
  const categoryVal = filterCategory.value;

  const filtered = tasks.filter((t) => {
    const matchesQuery =
      !query ||
      t.zoneBlock.toLowerCase().includes(query) ||
      t.assignedCrew.toLowerCase().includes(query) ||
      t.notes.toLowerCase().includes(query) ||
      t.taskCategory.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || t.status === statusVal;
    const matchesCategory = categoryVal === "All" || t.taskCategory === categoryVal;
    return matchesQuery && matchesStatus && matchesCategory;
  });

  if (filtered.length === 0) {
    tasksList.innerHTML = `<div class="empty-state">No garbage collection or maintenance tasks match your filters.</div>`;
    return;
  }

  tasksList.innerHTML = filtered
    .map((t) => {
      return `
        <article class="task-item" data-id="${escapeHtml(t.id)}">
          <div class="task-top">
            <div class="task-title">${escapeHtml(t.taskCategory)} — ${escapeHtml(t.zoneBlock)}</div>
            <div class="badges">
              <span class="badge badge-priority">${escapeHtml(t.priority)}</span>
              <span class="badge ${statusBadgeClass(t.status)}">${escapeHtml(t.status)}</span>
            </div>
          </div>
          <p class="task-notes">${escapeHtml(t.notes)}</p>
          <div class="task-meta">
            <span>Date: <strong>${escapeHtml(t.taskDate)}</strong></span>
            ${t.assignedCrew ? `<span>Crew: <strong>${escapeHtml(t.assignedCrew)}</strong></span>` : ""}
          </div>
          <div class="task-actions">
            ${t.status === "Pending" ? `<button class="btn btn-secondary" data-action="progress">Start Task</button>` : ""}
            ${t.status !== "Completed" ? `<button class="btn btn-secondary" data-action="complete">Mark Completed</button>` : ""}
            ${t.status === "Completed" ? `<button class="btn btn-secondary" data-action="reopen">Reopen</button>` : ""}
            <button class="btn btn-danger" data-action="delete">Delete</button>
          </div>
        </article>
      `;
    })
    .join("");
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  formError.hidden = true;

  const zoneBlock = form.zoneBlock.value.trim();
  const taskCategory = form.taskCategory.value;
  const priority = form.priority.value;
  const taskDate = form.taskDate.value;
  const assignedCrew = form.assignedCrew.value.trim();
  const notes = form.notes.value.trim();

  if (!zoneBlock || !taskDate || !notes) {
    formError.textContent = "Please fill in Zone / Block, Scheduled Date, and Details.";
    formError.hidden = false;
    return;
  }

  const tasks = loadTasks();
  tasks.unshift({
    id: `et-${Date.now()}`,
    zoneBlock,
    taskCategory,
    priority,
    taskDate,
    assignedCrew,
    notes,
    status: "Pending",
  });

  saveTasks(tasks);
  form.reset();
  renderTasks();
});

tasksList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const article = btn.closest(".task-item");
  const id = article?.dataset.id;
  if (!id) return;

  const action = btn.dataset.action;
  let tasks = loadTasks();

  if (action === "delete") {
    tasks = tasks.filter((t) => t.id !== id);
  } else {
    const nextStatus =
      action === "progress" ? "In Progress" : action === "complete" ? "Completed" : "Pending";
    tasks = tasks.map((t) => (t.id === id ? { ...t, status: nextStatus } : t));
  }

  saveTasks(tasks);
  renderTasks();
});

searchInput.addEventListener("input", renderTasks);
filterStatus.addEventListener("change", renderTasks);
filterCategory.addEventListener("change", renderTasks);

renderTasks();
