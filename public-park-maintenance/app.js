const STORAGE_KEY = "parkkeep_tasks_v1";

const SEED_TASKS = [
  {
    id: "pk-101",
    parkZone: "Central Park — Playground Area",
    category: "Playground Equipment",
    priority: "Safety Issue",
    scheduledDate: new Date().toISOString().slice(0, 10),
    assignedCrew: "Grounds Team A",
    description: "Loose swing chain bolt on bay 2; needs tightening and inspection.",
    status: "Open",
  },
  {
    id: "pk-102",
    parkZone: "Lakeside Trail — East Loop",
    category: "Pathways & Benches",
    priority: "Medium",
    scheduledDate: new Date().toISOString().slice(0, 10),
    assignedCrew: "Grounds Team B",
    description: "Repaint two wooden benches and clear fallen branches along path.",
    status: "In Progress",
  },
];

const form = document.getElementById("park-form");
const formError = document.getElementById("form-error");
const tasksList = document.getElementById("tasks-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterCategory = document.getElementById("filter-category");

const statTotal = document.getElementById("stat-total");
const statOpen = document.getElementById("stat-open");
const statProgress = document.getElementById("stat-progress");
const statResolved = document.getElementById("stat-resolved");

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
  if (status === "Open") return "badge-open";
  if (status === "In Progress") return "badge-progress";
  return "badge-resolved";
}

function updateStats(tasks) {
  statTotal.textContent = tasks.length;
  statOpen.textContent = tasks.filter((t) => t.status === "Open").length;
  statProgress.textContent = tasks.filter((t) => t.status === "In Progress").length;
  statResolved.textContent = tasks.filter((t) => t.status === "Resolved").length;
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
      t.parkZone.toLowerCase().includes(query) ||
      t.assignedCrew.toLowerCase().includes(query) ||
      t.description.toLowerCase().includes(query) ||
      t.category.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || t.status === statusVal;
    const matchesCategory = categoryVal === "All" || t.category === categoryVal;
    return matchesQuery && matchesStatus && matchesCategory;
  });

  if (filtered.length === 0) {
    tasksList.innerHTML = `<div class="empty-state">No park maintenance tasks match your filters.</div>`;
    return;
  }

  tasksList.innerHTML = filtered
    .map((t) => {
      return `
        <article class="task-item" data-id="${escapeHtml(t.id)}">
          <div class="task-top">
            <div class="task-title">${escapeHtml(t.category)} — ${escapeHtml(t.parkZone)}</div>
            <div class="badges">
              <span class="badge badge-priority">${escapeHtml(t.priority)}</span>
              <span class="badge ${statusBadgeClass(t.status)}">${escapeHtml(t.status)}</span>
            </div>
          </div>
          <p class="task-desc">${escapeHtml(t.description)}</p>
          <div class="task-meta">
            <span>Date: <strong>${escapeHtml(t.scheduledDate)}</strong></span>
            ${t.assignedCrew ? `<span>Crew: <strong>${escapeHtml(t.assignedCrew)}</strong></span>` : ""}
          </div>
          <div class="task-actions">
            ${t.status === "Open" ? `<button class="btn btn-secondary" data-action="progress">Start Work</button>` : ""}
            ${t.status !== "Resolved" ? `<button class="btn btn-secondary" data-action="resolve">Mark Resolved</button>` : ""}
            ${t.status === "Resolved" ? `<button class="btn btn-secondary" data-action="reopen">Reopen</button>` : ""}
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

  const parkZone = form.parkZone.value.trim();
  const category = form.category.value;
  const priority = form.priority.value;
  const scheduledDate = form.scheduledDate.value;
  const assignedCrew = form.assignedCrew.value.trim();
  const description = form.description.value.trim();

  if (!parkZone || !scheduledDate || !description) {
    formError.textContent = "Please fill in Park Name / Zone, Scheduled Date, and Description.";
    formError.hidden = false;
    return;
  }

  const tasks = loadTasks();
  tasks.unshift({
    id: `pk-${Date.now()}`,
    parkZone,
    category,
    priority,
    scheduledDate,
    assignedCrew,
    description,
    status: "Open",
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
      action === "progress" ? "In Progress" : action === "resolve" ? "Resolved" : "Open";
    tasks = tasks.map((t) => (t.id === id ? { ...t, status: nextStatus } : t));
  }

  saveTasks(tasks);
  renderTasks();
});

searchInput.addEventListener("input", renderTasks);
filterStatus.addEventListener("change", renderTasks);
filterCategory.addEventListener("change", renderTasks);

renderTasks();
