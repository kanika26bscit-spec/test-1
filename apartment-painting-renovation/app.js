const STORAGE_KEY = "coatcraft_schedules_v1";

const SEED_SCHEDULES = [
  {
    id: "cc-101",
    unitNumber: "A-501",
    residentName: "Meera Joshi",
    workType: "Interior Painting",
    startDate: new Date().toISOString().slice(0, 10),
    duration: "3 Days",
    contractor: "ColorLine Interiors",
    notes: "Low-VOC matte white in living room and hallway.",
    status: "Scheduled",
  },
  {
    id: "cc-102",
    unitNumber: "B-204",
    residentName: "Rakesh Menon",
    workType: "Bathroom Renovation",
    startDate: new Date().toISOString().slice(0, 10),
    duration: "5 Days",
    contractor: "UrbanBuild Crew",
    notes: "Re-tiling shower area and waterproofing.",
    status: "In Progress",
  },
];

const form = document.getElementById("renovation-form");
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
      s.unitNumber.toLowerCase().includes(query) ||
      s.residentName.toLowerCase().includes(query) ||
      s.contractor.toLowerCase().includes(query) ||
      s.notes.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || s.status === statusVal;
    const matchesType = typeVal === "All" || s.workType === typeVal;
    return matchesQuery && matchesStatus && matchesType;
  });

  if (filtered.length === 0) {
    schedulesList.innerHTML = `<div class="empty-state">No painting or renovation schedules match your filters.</div>`;
    return;
  }

  schedulesList.innerHTML = filtered
    .map((s) => {
      return `
        <article class="schedule-item" data-id="${escapeHtml(s.id)}">
          <div class="schedule-top">
            <div class="schedule-title">Unit ${escapeHtml(s.unitNumber)} — ${escapeHtml(s.residentName)}</div>
            <div class="badges">
              <span class="badge badge-type">${escapeHtml(s.workType)}</span>
              <span class="badge ${statusBadgeClass(s.status)}">${escapeHtml(s.status)}</span>
            </div>
          </div>
          ${s.notes ? `<p class="schedule-notes">${escapeHtml(s.notes)}</p>` : ""}
          <div class="schedule-meta">
            <span>Start Date: <strong>${escapeHtml(s.startDate)}</strong></span>
            ${s.duration ? `<span>Duration: ${escapeHtml(s.duration)}</span>` : ""}
            ${s.contractor ? `<span>Crew: <strong>${escapeHtml(s.contractor)}</strong></span>` : ""}
          </div>
          <div class="schedule-actions">
            ${s.status === "Scheduled" ? `<button class="btn btn-secondary" data-action="progress">Start Work</button>` : ""}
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

  const unitNumber = form.unitNumber.value.trim();
  const residentName = form.residentName.value.trim();
  const workType = form.workType.value;
  const startDate = form.startDate.value;
  const duration = form.duration.value.trim();
  const contractor = form.contractor.value.trim();
  const notes = form.notes.value.trim();

  if (!unitNumber || !residentName || !startDate) {
    formError.textContent = "Please fill in Unit / Flat No., Resident / Owner, and Start Date.";
    formError.hidden = false;
    return;
  }

  const schedules = loadSchedules();
  schedules.unshift({
    id: `cc-${Date.now()}`,
    unitNumber,
    residentName,
    workType,
    startDate,
    duration,
    contractor,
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
