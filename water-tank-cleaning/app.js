const STORAGE_KEY = "tankpure_schedules_v1";

const SEED_SCHEDULES = [
  {
    id: "tp-101",
    tankName: "Block A — Overhead Tank #1",
    tankType: "Overhead Tank",
    capacity: "25,000 L",
    cleaningMethod: "Full Sanitization",
    scheduledDate: new Date().toISOString().slice(0, 10),
    timeWindow: "Morning (7–11 AM)",
    assignedCrew: "AquaClean Services",
    notes: "Water supply paused for Block A from 8 AM to 11 AM.",
    status: "Scheduled",
  },
  {
    id: "tp-102",
    tankName: "Main Underground Sump",
    tankType: "Underground Sump",
    capacity: "80,000 L",
    cleaningMethod: "Vacuum Desludging",
    scheduledDate: new Date().toISOString().slice(0, 10),
    timeWindow: "Midday (11 AM–3 PM)",
    assignedCrew: "HydroPure Team",
    notes: "Pump out sediment and inspect float valve.",
    status: "In Progress",
  },
];

const form = document.getElementById("tank-form");
const formError = document.getElementById("form-error");
const schedulesList = document.getElementById("schedules-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterType = document.getElementById("filter-type");

const statTotal = document.getElementById("stat-total");
const statScheduled = document.getElementById("stat-scheduled");
const statProgress = document.getElementById("stat-progress");
const statCompleted = document.getElementById("stat-completed");

function loadSchedules() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_SCHEDULES));
      return [...SEED_SCHEDULES];
    }
    return JSON.parse(raw);
  } catch {
    return [...SEED_SCHEDULES];
  }
}

function saveSchedules(schedules) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(schedules));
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

function updateStats(schedules) {
  statTotal.textContent = schedules.length;
  statScheduled.textContent = schedules.filter((s) => s.status === "Scheduled").length;
  statProgress.textContent = schedules.filter((s) => s.status === "In Progress").length;
  statCompleted.textContent = schedules.filter((s) => s.status === "Completed").length;
}

function renderSchedules() {
  const schedules = loadSchedules();
  updateStats(schedules);

  const query = searchInput.value.trim().toLowerCase();
  const statusVal = filterStatus.value;
  const typeVal = filterType.value;

  const filtered = schedules.filter((s) => {
    const matchesQuery =
      !query ||
      s.tankName.toLowerCase().includes(query) ||
      s.assignedCrew.toLowerCase().includes(query) ||
      s.cleaningMethod.toLowerCase().includes(query) ||
      s.notes.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || s.status === statusVal;
    const matchesType = typeVal === "All" || s.tankType === typeVal;
    return matchesQuery && matchesStatus && matchesType;
  });

  if (filtered.length === 0) {
    schedulesList.innerHTML = `<div class="empty-state">No water tank cleaning schedules match your filters.</div>`;
    return;
  }

  schedulesList.innerHTML = filtered
    .map((s) => {
      return `
        <article class="schedule-item" data-id="${escapeHtml(s.id)}">
          <div class="schedule-top">
            <div class="schedule-title">${escapeHtml(s.tankName)} — ${escapeHtml(s.cleaningMethod)}</div>
            <div class="badges">
              <span class="badge badge-type">${escapeHtml(s.tankType)}</span>
              <span class="badge ${statusBadgeClass(s.status)}">${escapeHtml(s.status)}</span>
            </div>
          </div>
          ${s.notes ? `<p class="schedule-notes">${escapeHtml(s.notes)}</p>` : ""}
          <div class="schedule-meta">
            <span>Date: <strong>${escapeHtml(s.scheduledDate)}</strong></span>
            <span>Window: ${escapeHtml(s.timeWindow)}</span>
            ${s.capacity ? `<span>Capacity: ${escapeHtml(s.capacity)}</span>` : ""}
            ${s.assignedCrew ? `<span>Crew: <strong>${escapeHtml(s.assignedCrew)}</strong></span>` : ""}
          </div>
          <div class="schedule-actions">
            ${s.status === "Scheduled" ? `<button class="btn btn-secondary" data-action="progress">Start Cleaning</button>` : ""}
            ${s.status !== "Completed" ? `<button class="btn btn-secondary" data-action="complete">Mark Completed</button>` : ""}
            ${s.status === "Completed" ? `<button class="btn btn-secondary" data-action="reopen">Reopen</button>` : ""}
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

  const tankName = form.tankName.value.trim();
  const tankType = form.tankType.value;
  const capacity = form.capacity.value.trim();
  const cleaningMethod = form.cleaningMethod.value;
  const scheduledDate = form.scheduledDate.value;
  const timeWindow = form.timeWindow.value;
  const assignedCrew = form.assignedCrew.value.trim();
  const notes = form.notes.value.trim();

  if (!tankName || !scheduledDate) {
    formError.textContent = "Please fill in Tank / Block Name and Scheduled Date.";
    formError.hidden = false;
    return;
  }

  const schedules = loadSchedules();
  schedules.unshift({
    id: `tp-${Date.now()}`,
    tankName,
    tankType,
    capacity,
    cleaningMethod,
    scheduledDate,
    timeWindow,
    assignedCrew,
    notes,
    status: "Scheduled",
  });

  saveSchedules(schedules);
  form.reset();
  renderSchedules();
});

schedulesList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const article = btn.closest(".schedule-item");
  const id = article?.dataset.id;
  if (!id) return;

  const action = btn.dataset.action;
  let schedules = loadSchedules();

  if (action === "delete") {
    schedules = schedules.filter((s) => s.id !== id);
  } else {
    const nextStatus =
      action === "progress" ? "In Progress" : action === "complete" ? "Completed" : "Scheduled";
    schedules = schedules.map((s) => (s.id === id ? { ...s, status: nextStatus } : s));
  }

  saveSchedules(schedules);
  renderSchedules();
});

searchInput.addEventListener("input", renderSchedules);
filterStatus.addEventListener("change", renderSchedules);
filterType.addEventListener("change", renderSchedules);

renderSchedules();
