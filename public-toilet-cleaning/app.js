const STORAGE_KEY = "saniticare_schedules_v1";

const SEED_SCHEDULES = [
  {
    id: "sc-101",
    facilityName: "Central Market Restroom Block A",
    cleaningType: "Routine Sanitization",
    scheduledDate: new Date().toISOString().slice(0, 10),
    shiftSlot: "Morning (6–10 AM)",
    attendant: "Hygiene Team 1",
    notes: "Mop floors, sanitize stalls, and refill liquid soap.",
    status: "Scheduled",
  },
  {
    id: "sc-102",
    facilityName: "Bus Terminus Public Restroom",
    cleaningType: "Deep Clean & Descaling",
    scheduledDate: new Date().toISOString().slice(0, 10),
    shiftSlot: "Midday (10 AM–2 PM)",
    attendant: "Hygiene Team 2",
    notes: "Descale urinals and check exhaust fan operation.",
    status: "In Progress",
  },
];

const form = document.getElementById("toilet-form");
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
      s.facilityName.toLowerCase().includes(query) ||
      s.attendant.toLowerCase().includes(query) ||
      s.cleaningType.toLowerCase().includes(query) ||
      s.notes.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || s.status === statusVal;
    const matchesType = typeVal === "All" || s.cleaningType === typeVal;
    return matchesQuery && matchesStatus && matchesType;
  });

  if (filtered.length === 0) {
    schedulesList.innerHTML = `<div class="empty-state">No public toilet cleaning schedules match your filters.</div>`;
    return;
  }

  schedulesList.innerHTML = filtered
    .map((s) => {
      return `
        <article class="schedule-item" data-id="${escapeHtml(s.id)}">
          <div class="schedule-top">
            <div class="schedule-title">${escapeHtml(s.facilityName)}</div>
            <div class="badges">
              <span class="badge badge-type">${escapeHtml(s.cleaningType)}</span>
              <span class="badge ${statusBadgeClass(s.status)}">${escapeHtml(s.status)}</span>
            </div>
          </div>
          ${s.notes ? `<p class="schedule-notes">${escapeHtml(s.notes)}</p>` : ""}
          <div class="schedule-meta">
            <span>Date: <strong>${escapeHtml(s.scheduledDate)}</strong></span>
            <span>Shift: ${escapeHtml(s.shiftSlot)}</span>
            ${s.attendant ? `<span>Attendant: <strong>${escapeHtml(s.attendant)}</strong></span>` : ""}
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

  const facilityName = form.facilityName.value.trim();
  const cleaningType = form.cleaningType.value;
  const scheduledDate = form.scheduledDate.value;
  const shiftSlot = form.shiftSlot.value;
  const attendant = form.attendant.value.trim();
  const notes = form.notes.value.trim();

  if (!facilityName || !scheduledDate) {
    formError.textContent = "Please fill in Facility / Location and Date.";
    formError.hidden = false;
    return;
  }

  const schedules = loadSchedules();
  schedules.unshift({
    id: `sc-${Date.now()}`,
    facilityName,
    cleaningType,
    scheduledDate,
    shiftSlot,
    attendant,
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
