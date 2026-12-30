const STORAGE_KEY = "fixflow_repairs_v1";

const SEED_REQUESTS = [
  {
    id: "ff-101",
    requesterName: "Siddharth Roy",
    unitFloor: "Tower B, 5th Floor",
    category: "Doors & Windows",
    priority: "High",
    description: "Fire exit door closer is broken and door does not latch shut.",
    status: "Open",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: "ff-102",
    requesterName: "Anjali Desai",
    unitFloor: "Tower A, Terrace",
    category: "Roofing & Waterproofing",
    priority: "Medium",
    description: "Minor seepage near parapet wall after heavy rain.",
    status: "In Progress",
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
  },
];

const form = document.getElementById("repair-form");
const formError = document.getElementById("form-error");
const requestsList = document.getElementById("requests-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterPriority = document.getElementById("filter-priority");

const statTotal = document.getElementById("stat-total");
const statOpen = document.getElementById("stat-open");
const statProgress = document.getElementById("stat-progress");
const statResolved = document.getElementById("stat-resolved");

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
  if (status === "Open") return "badge-open";
  if (status === "In Progress") return "badge-progress";
  return "badge-resolved";
}

function updateStats(requests) {
  statTotal.textContent = requests.length;
  statOpen.textContent = requests.filter((r) => r.status === "Open").length;
  statProgress.textContent = requests.filter((r) => r.status === "In Progress").length;
  statResolved.textContent = requests.filter((r) => r.status === "Resolved").length;
}

function renderRequests() {
  const requests = loadRequests();
  updateStats(requests);

  const query = searchInput.value.trim().toLowerCase();
  const statusVal = filterStatus.value;
  const priorityVal = filterPriority.value;

  const filtered = requests.filter((r) => {
    const matchesQuery =
      !query ||
      r.unitFloor.toLowerCase().includes(query) ||
      r.category.toLowerCase().includes(query) ||
      r.description.toLowerCase().includes(query) ||
      r.requesterName.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || r.status === statusVal;
    const matchesPriority = priorityVal === "All" || r.priority === priorityVal;
    return matchesQuery && matchesStatus && matchesPriority;
  });

  if (filtered.length === 0) {
    requestsList.innerHTML = `<div class="empty-state">No building repair requests match your filters.</div>`;
    return;
  }

  requestsList.innerHTML = filtered
    .map((r) => {
      const dateStr = new Date(r.createdAt).toLocaleString();
      return `
        <article class="request-item" data-id="${escapeHtml(r.id)}">
          <div class="request-top">
            <div class="request-title">${escapeHtml(r.category)} — ${escapeHtml(r.unitFloor)}</div>
            <div class="badges">
              <span class="badge badge-priority">${escapeHtml(r.priority)}</span>
              <span class="badge ${statusBadgeClass(r.status)}">${escapeHtml(r.status)}</span>
            </div>
          </div>
          <p class="request-desc">${escapeHtml(r.description)}</p>
          <div class="request-meta">
            <span>Requested by: <strong>${escapeHtml(r.requesterName)}</strong></span>
            <span>${escapeHtml(dateStr)}</span>
          </div>
          <div class="request-actions">
            ${r.status === "Open" ? `<button class="btn btn-secondary" data-action="progress">Start Repair</button>` : ""}
            ${r.status !== "Resolved" ? `<button class="btn btn-secondary" data-action="resolve">Mark Resolved</button>` : ""}
            ${r.status === "Resolved" ? `<button class="btn btn-secondary" data-action="reopen">Reopen</button>` : ""}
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
  const unitFloor = form.unitFloor.value.trim();
  const category = form.category.value;
  const priority = form.priority.value;
  const description = form.description.value.trim();

  if (!requesterName || !unitFloor || !description) {
    formError.textContent = "Please fill in Requester Name, Unit / Floor, and Description.";
    formError.hidden = false;
    return;
  }

  const requests = loadRequests();
  requests.unshift({
    id: `ff-${Date.now()}`,
    requesterName,
    unitFloor,
    category,
    priority,
    description,
    status: "Open",
    createdAt: new Date().toISOString(),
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
      action === "progress" ? "In Progress" : action === "resolve" ? "Resolved" : "Open";
    requests = requests.map((r) => (r.id === id ? { ...r, status: nextStatus } : r));
  }

  saveRequests(requests);
  renderRequests();
});

searchInput.addEventListener("input", renderRequests);
filterStatus.addEventListener("change", renderRequests);
filterPriority.addEventListener("change", renderRequests);

renderRequests();
