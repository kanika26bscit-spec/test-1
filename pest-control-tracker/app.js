const STORAGE_KEY = "pestguard_requests_v1";

const SEED_REQUESTS = [
  {
    id: "pg-201",
    requesterName: "Ritu Verma",
    unitLocation: "Block C, Flat 104",
    pestType: "Cockroaches",
    infestationLevel: "Moderate",
    preferredDate: new Date().toISOString().slice(0, 10),
    notes: "Spotted near kitchen sink cabinet; pet-safe gel preferred.",
    status: "Pending",
  },
  {
    id: "pg-202",
    requesterName: "Building Admin",
    unitLocation: "Basement Parking & Garden Perimeter",
    pestType: "Mosquitoes",
    infestationLevel: "High",
    preferredDate: new Date().toISOString().slice(0, 10),
    notes: "Evening fogging and larvicide treatment requested.",
    status: "Scheduled",
  },
];

const form = document.getElementById("pest-form");
const formError = document.getElementById("form-error");
const requestsList = document.getElementById("requests-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterPest = document.getElementById("filter-pest");

const statTotal = document.getElementById("stat-total");
const statPending = document.getElementById("stat-pending");
const statScheduled = document.getElementById("stat-scheduled");
const statTreated = document.getElementById("stat-treated");

function loadRequests() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_REQUESTS));
      return [...SEED_REQUESTS];
    }
    return JSON.parse(raw);
  } catch {
    return [...SEED_REQUESTS];
  }
}

function saveRequests(requests) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function statusBadgeClass(status) {
  if (status === "Pending") return "badge-pending";
  if (status === "Scheduled") return "badge-scheduled";
  return "badge-treated";
}

function updateStats(requests) {
  statTotal.textContent = requests.length;
  statPending.textContent = requests.filter((r) => r.status === "Pending").length;
  statScheduled.textContent = requests.filter((r) => r.status === "Scheduled").length;
  statTreated.textContent = requests.filter((r) => r.status === "Treated").length;
}

function renderRequests() {
  const requests = loadRequests();
  updateStats(requests);

  const query = searchInput.value.trim().toLowerCase();
  const statusVal = filterStatus.value;
  const pestVal = filterPest.value;

  const filtered = requests.filter((r) => {
    const matchesQuery =
      !query ||
      r.unitLocation.toLowerCase().includes(query) ||
      r.pestType.toLowerCase().includes(query) ||
      r.notes.toLowerCase().includes(query) ||
      r.requesterName.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || r.status === statusVal;
    const matchesPest = pestVal === "All" || r.pestType === pestVal;
    return matchesQuery && matchesStatus && matchesPest;
  });

  if (filtered.length === 0) {
    requestsList.innerHTML = `<div class="empty-state">No pest control requests match your filters.</div>`;
    return;
  }

  requestsList.innerHTML = filtered
    .map((r) => {
      return `
        <article class="request-item" data-id="${escapeHtml(r.id)}">
          <div class="request-top">
            <div class="request-title">${escapeHtml(r.pestType)} — ${escapeHtml(r.unitLocation)}</div>
            <div class="badges">
              <span class="badge badge-level">${escapeHtml(r.infestationLevel)}</span>
              <span class="badge ${statusBadgeClass(r.status)}">${escapeHtml(r.status)}</span>
            </div>
          </div>
          <p class="request-desc">${escapeHtml(r.notes)}</p>
          <div class="request-meta">
            <span>Requested by: <strong>${escapeHtml(r.requesterName)}</strong></span>
            <span>Preferred Date: <strong>${escapeHtml(r.preferredDate)}</strong></span>
          </div>
          <div class="request-actions">
            ${r.status === "Pending" ? `<button class="btn btn-secondary" data-action="schedule">Schedule Treatment</button>` : ""}
            ${r.status !== "Treated" ? `<button class="btn btn-secondary" data-action="treated">Mark Treated</button>` : ""}
            ${r.status === "Treated" ? `<button class="btn btn-secondary" data-action="reopen">Reopen</button>` : ""}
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
  const unitLocation = form.unitLocation.value.trim();
  const pestType = form.pestType.value;
  const infestationLevel = form.infestationLevel.value;
  const preferredDate = form.preferredDate.value;
  const notes = form.notes.value.trim();

  if (!requesterName || !unitLocation || !preferredDate || !notes) {
    formError.textContent = "Please fill in Requester Name, Unit / Location, Preferred Date, and Details.";
    formError.hidden = false;
    return;
  }

  const requests = loadRequests();
  requests.unshift({
    id: `pg-${Date.now()}`,
    requesterName,
    unitLocation,
    pestType,
    infestationLevel,
    preferredDate,
    notes,
    status: "Pending",
  });

  saveRequests(requests);
  form.reset();
  renderRequests();
});

requestsList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const article = btn.closest(".request-item");
  const id = article?.dataset.id;
  if (!id) return;

  const action = btn.dataset.action;
  let requests = loadRequests();

  if (action === "delete") {
    requests = requests.filter((r) => r.id !== id);
  } else {
    const nextStatus =
      action === "schedule" ? "Scheduled" : action === "treated" ? "Treated" : "Pending";
    requests = requests.map((r) => (r.id === id ? { ...r, status: nextStatus } : r));
  }

  saveRequests(requests);
  renderRequests();
});

searchInput.addEventListener("input", renderRequests);
filterStatus.addEventListener("change", renderRequests);
filterPest.addEventListener("change", renderRequests);

renderRequests();
