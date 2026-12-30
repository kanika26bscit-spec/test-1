const STORAGE_KEY = "greenthumb_garden_v1";

const SEED_TASKS = [
  {
    id: "gt-101",
    plotZone: "Herb Beds — North Corner",
    taskType: "Weeding & Mulching",
    scheduledDate: new Date().toISOString().slice(0, 10),
    timeSlot: "Early Morning (6–9 AM)",
    volunteerLead: "Maya & Weekend Crew",
    notes: "Add fresh straw mulch around basil and rosemary beds.",
    status: "Scheduled",
  },
  {
    id: "gt-102",
    plotZone: "Compost Bins #1 & #2",
    taskType: "Composting & Soil",
    scheduledDate: new Date().toISOString().slice(0, 10),
    timeSlot: "Evening (4–7 PM)",
    volunteerLead: "Arun K.",
    notes: "Turn aerated compost pile and check moisture levels.",
    status: "In Progress",
  },
];

const form = document.getElementById("garden-form");
const formError = document.getElementById("form-error");
const tasksList = document.getElementById("tasks-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterType = document.getElementById("filter-type");

const statTotal = document.getElementById("stat-total");
const statScheduled = document.getElementById("stat-scheduled");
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
  if (status === "Scheduled") return "badge-scheduled";
  if (status === "In Progress") return "badge-progress";
  return "badge-completed";
}

function updateStats(tasks) {
  statTotal.textContent = tasks.length;
  statScheduled.textContent = tasks.filter((t) => t.status === "Scheduled").length;
  statProgress.textContent = tasks.filter((t) => t.status === "In Progress").length;
  statCompleted.textContent = tasks.filter((t) => t.status === "Completed").length;
}

function renderTasks() {
  const tasks = loadTasks();
  updateStats(tasks);

  const query = searchInput.value.trim().toLowerCase();
  const statusVal = filterStatus.value;
  const typeVal = filterType.value;

  const filtered = tasks.filter((t) => {
    const matchesQuery =
      !query ||
      t.plotZone.toLowerCase().includes(query) ||
      t.volunteerLead.toLowerCase().includes(query) ||
      t.taskType.toLowerCase().includes(query) ||
      t.notes.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || t.status === statusVal;
    const matchesType = typeVal === "All" || t.taskType === typeVal;
    return matchesQuery && matchesStatus && matchesType;
  });

  if (filtered.length === 0) {
    tasksList.innerHTML = `<div class="empty-state">No garden maintenance tasks match your filters.</div>`;
    return;
  }

  tasksList.innerHTML = filtered
    .map((t) => {
      return `
        <article class="task-item" data-id="${escapeHtml(t.id)}">
          <div class="task-top">
            <div class="task-title">${escapeHtml(t.plotZone)}</div>
            <div class="badges">
              <span class="badge badge-type">${escapeHtml(t.taskType)}</span>
              <span class="badge ${statusBadgeClass(t.status)}">${escapeHtml(t.status)}</span>
            </div>
          </div>
          ${t.notes ? `<p class="task-notes">${escapeHtml(t.notes)}</p>` : ""}
          <div class="task-meta">
            <span>Date: <strong>${escapeHtml(t.scheduledDate)}</strong></span>
            <span>Slot: ${escapeHtml(t.timeSlot)}</span>
            ${t.volunteerLead ? `<span>Lead: <strong>${escapeHtml(t.volunteerLead)}</strong></span>` : ""}
          </div>
          <div class="task-actions">
            ${t.status === "Scheduled" ? `<button class="btn btn-secondary" data-action="progress">Start Task</button>` : ""}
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

  const plotZone = form.plotZone.value.trim();
  const taskType = form.taskType.value;
  const scheduledDate = form.scheduledDate.value;
  const timeSlot = form.timeSlot.value;
  const volunteerLead = form.volunteerLead.value.trim();
  const notes = form.notes.value.trim();

  if (!plotZone || !scheduledDate) {
    formError.textContent = "Please fill in Garden Plot / Zone and Date.";
    formError.hidden = false;
    return;
  }

  const tasks = loadTasks();
  tasks.unshift({
    id: `gt-${Date.now()}`,
    plotZone,
    taskType,
    scheduledDate,
    timeSlot,
    volunteerLead,
    notes,
    status: "Scheduled",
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
      action === "progress" ? "In Progress" : action === "complete" ? "Completed" : "Scheduled";
    tasks = tasks.map((t) => (t.id === id ? { ...t, status: nextStatus } : t));
  }

  saveTasks(tasks);
  renderTasks();
});

searchInput.addEventListener("input", renderTasks);
filterStatus.addEventListener("change", renderTasks);
filterType.addEventListener("change", renderTasks);

renderTasks();
