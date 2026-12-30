const STORAGE_KEY = "voltcare_repairs_v1";

const SEED_REPAIRS = [
  {
    id: "vc-101",
    requesterName: "Deepak Sharma",
    contactPhone: "9876543210",
    location: "Block D, Flat 201",
    issueType: "Circuit Breaker / Tripping",
    priority: "Urgent",
    repairDate: new Date().toISOString().slice(0, 10),
    timeSlot: "Morning (8 AM–12 PM)",
    description: "Main kitchen breaker trips whenever microwave and kettle run together.",
    status: "Scheduled",
  },
  {
    id: "vc-102",
    requesterName: "Neha Verma",
    contactPhone: "9811223344",
    location: "Block B, Corridor 3F",
    issueType: "Lighting Fixture",
    priority: "Standard",
    repairDate: new Date().toISOString().slice(0, 10),
    timeSlot: "Afternoon (12–4 PM)",
    description: "Flickering LED tube near staircase landing.",
    status: "In Progress",
  },
];

const form = document.getElementById("repair-form");
const formError = document.getElementById("form-error");
const repairsList = document.getElementById("repairs-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterPriority = document.getElementById("filter-priority");

const statTotal = document.getElementById("stat-total");
const statScheduled = document.getElementById("stat-scheduled");
const statProgress = document.getElementById("stat-progress");
const statCompleted = document.getElementById("stat-completed");

function loadRepairs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_REPAIRS));
      return [...SEED_REPAIRS];
    }
    return JSON.parse(raw);
  } catch {
    return [...SEED_REPAIRS];
  }
}

function saveRepairs(repairs) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(repairs));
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

function updateStats(repairs) {
  statTotal.textContent = repairs.length;
  statScheduled.textContent = repairs.filter((r) => r.status === "Scheduled").length;
  statProgress.textContent = repairs.filter((r) => r.status === "In Progress").length;
  statCompleted.textContent = repairs.filter((r) => r.status === "Completed").length;
}

function renderRepairs() {
  const repairs = loadRepairs();
  updateStats(repairs);

  const query = searchInput.value.trim().toLowerCase();
  const statusVal = filterStatus.value;
  const priorityVal = filterPriority.value;

  const filtered = repairs.filter((r) => {
    const matchesQuery =
      !query ||
      r.location.toLowerCase().includes(query) ||
      r.requesterName.toLowerCase().includes(query) ||
      r.issueType.toLowerCase().includes(query) ||
      r.description.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || r.status === statusVal;
    const matchesPriority = priorityVal === "All" || r.priority === priorityVal;
    return matchesQuery && matchesStatus && matchesPriority;
  });

  if (filtered.length === 0) {
    repairsList.innerHTML = `<div class="empty-state">No electrical repair schedules match your filters.</div>`;
    return;
  }

  repairsList.innerHTML = filtered
    .map((r) => {
      return `
        <article class="repair-item" data-id="${escapeHtml(r.id)}">
          <div class="repair-top">
            <div class="repair-title">${escapeHtml(r.issueType)} — ${escapeHtml(r.location)}</div>
            <div class="badges">
              <span class="badge badge-priority">${escapeHtml(r.priority)}</span>
              <span class="badge ${statusBadgeClass(r.status)}">${escapeHtml(r.status)}</span>
            </div>
          </div>
          ${r.description ? `<p class="repair-desc">${escapeHtml(r.description)}</p>` : ""}
          <div class="repair-meta">
            <span>Requester: <strong>${escapeHtml(r.requesterName)}</strong></span>
            <span>Phone: ${escapeHtml(r.contactPhone)}</span>
            <span>Date: <strong>${escapeHtml(r.repairDate)}</strong></span>
            <span>Slot: ${escapeHtml(r.timeSlot)}</span>
          </div>
          <div class="repair-actions">
            ${r.status === "Scheduled" ? `<button class="btn btn-secondary" data-action="progress">Start Repair</button>` : ""}
            ${r.status !== "Completed" ? `<button class="btn btn-secondary" data-action="complete">Mark Completed</button>` : ""}
            ${r.status === "Completed" ? `<button class="btn btn-secondary" data-action="reopen">Reopen</button>` : ""}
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

  const requesterName = form.requesterName.value.trim();
  const contactPhone = form.contactPhone.value.trim();
  const location = form.location.value.trim();
  const issueType = form.issueType.value;
  const priority = form.priority.value;
  const repairDate = form.repairDate.value;
  const timeSlot = form.timeSlot.value;
  const description = form.description.value.trim();

  if (!requesterName || !contactPhone || !location || !repairDate) {
    formError.textContent = "Please fill in Requester Name, Phone, Location, and Preferred Date.";
    formError.hidden = false;
    return;
  }

  const repairs = loadRepairs();
  repairs.unshift({
    id: `vc-${Date.now()}`,
    requesterName,
    contactPhone,
    location,
    issueType,
    priority,
    repairDate,
    timeSlot,
    description,
    status: "Scheduled",
  });

  saveRepairs(repairs);
  form.reset();
  renderRepairs();
});

repairsList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const article = btn.closest(".repair-item");
  const id = article?.dataset.id;
  if (!id) return;

  const action = btn.dataset.action;
  let repairs = loadRepairs();

  if (action === "delete") {
    repairs = repairs.filter((r) => r.id !== id);
  } else {
    const nextStatus =
      action === "progress" ? "In Progress" : action === "complete" ? "Completed" : "Scheduled";
    repairs = repairs.map((r) => (r.id === id ? { ...r, status: nextStatus } : r));
  }

  saveRepairs(repairs);
  renderRepairs();
});

searchInput.addEventListener("input", renderRepairs);
filterStatus.addEventListener("change", renderRepairs);
filterPriority.addEventListener("change", renderRepairs);

renderRepairs();
