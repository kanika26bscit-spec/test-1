const STORAGE_KEY = "liftcare_schedules_v1";

const SEED_SCHEDULES = [
  {
    id: "lc-101",
    towerName: "Tower A",
    liftId: "Lift #2 (Passenger)",
    maintenanceType: "Door Sensor Calibration",
    priority: "Urgent",
    scheduledDate: new Date().toISOString().slice(0, 10),
    timeWindow: "Morning (8 AM–12 PM)",
    technician: "Otis Service Team",
    notes: "Door closing sensor hesitates on 4th floor.",
    status: "Scheduled",
  },
  {
    id: "lc-102",
    towerName: "Tower B",
    liftId: "Service Lift #1",
    maintenanceType: "Routine Inspection",
    priority: "Routine",
    scheduledDate: new Date().toISOString().slice(0, 10),
    timeWindow: "Afternoon (12–4 PM)",
    technician: "Kone Field Crew",
    notes: "Monthly lubrication and emergency intercom test.",
    status: "In Progress",
  },
];

const form = document.getElementById("lift-form");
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
      s.towerName.toLowerCase().includes(query) ||
      s.liftId.toLowerCase().includes(query) ||
      s.technician.toLowerCase().includes(query) ||
      s.notes.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || s.status === statusVal;
    const matchesType = typeVal === "All" || s.maintenanceType === typeVal;
    return matchesQuery && matchesStatus && matchesType;
  });

  if (filtered.length === 0) {
    schedulesList.innerHTML = `<div class="empty-state">No lift maintenance schedules match your filters.</div>`;
    return;
  }

  schedulesList.innerHTML = filtered
    .map((s) => {
      return `
        <article class="schedule-item" data-id="${escapeHtml(s.id)}">
          <div class="schedule-top">
            <div class="schedule-title">${escapeHtml(s.towerName)} · ${escapeHtml(s.liftId)} — ${escapeHtml(s.maintenanceType)}</div>
            <div class="badges">
              <span class="badge badge-priority">${escapeHtml(s.priority)}</span>
              <span class="badge ${statusBadgeClass(s.status)}">${escapeHtml(s.status)}</span>
            </div>
          </div>
          ${s.notes ? `<p class="schedule-notes">${escapeHtml(s.notes)}</p>` : ""}
          <div class="schedule-meta">
            <span>Date: <strong>${escapeHtml(s.scheduledDate)}</strong></span>
            <span>Window: ${escapeHtml(s.timeWindow)}</span>
            ${s.technician ? `<span>Technician: <strong>${escapeHtml(s.technician)}</strong></span>` : ""}
          </div>
          <div class="schedule-actions">
            ${s.status === "Scheduled" ? `<button class="btn btn-secondary" data-action="progress">Start Maintenance</button>` : ""}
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

  const towerName = form.towerName.value.trim();
  const liftId = form.liftId.value.trim();
  const maintenanceType = form.maintenanceType.value;
  const priority = form.priority.value;
  const scheduledDate = form.scheduledDate.value;
  const timeWindow = form.timeWindow.value;
  const technician = form.technician.value.trim();
  const notes = form.notes.value.trim();

  if (!towerName || !liftId || !scheduledDate) {
    formError.textContent = "Please fill in Tower / Building, Lift ID, and Scheduled Date.";
    formError.hidden = false;
    return;
  }

  const schedules = loadSchedules();
  schedules.unshift({
    id: `lc-${Date.now()}`,
    towerName,
    liftId,
    maintenanceType,
    priority,
    scheduledDate,
    timeWindow,
    technician,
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
