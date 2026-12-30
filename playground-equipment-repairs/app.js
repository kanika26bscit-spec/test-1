const STORAGE_KEY = "playsafe_repairs_v1";

const SEED_REPAIRS = [
  {
    id: "ps-101",
    parkName: "Sunnyvale Community Park",
    equipmentType: "Swings",
    safetyRisk: "High",
    reportedBy: "Anita Sharma",
    description: "Rusted S-hook on swing #3 needs immediate replacement.",
    status: "Open",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: "ps-102",
    parkName: "Maple Grove Tot Lot",
    equipmentType: "Safety Surfacing / Mats",
    safetyRisk: "Moderate",
    reportedBy: "Park Inspector",
    description: "Rubber tile lifting at the base of the spiral slide.",
    status: "In Progress",
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
];

const form = document.getElementById("playground-form");
const formError = document.getElementById("form-error");
const repairsList = document.getElementById("repairs-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterRisk = document.getElementById("filter-risk");

const statTotal = document.getElementById("stat-total");
const statOpen = document.getElementById("stat-open");
const statProgress = document.getElementById("stat-progress");
const statRepaired = document.getElementById("stat-repaired");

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
  if (status === "Open") return "badge-open";
  if (status === "In Progress") return "badge-progress";
  return "badge-repaired";
}

function updateStats(repairs) {
  statTotal.textContent = repairs.length;
  statOpen.textContent = repairs.filter((r) => r.status === "Open").length;
  statProgress.textContent = repairs.filter((r) => r.status === "In Progress").length;
  statRepaired.textContent = repairs.filter((r) => r.status === "Repaired").length;
}

function renderRepairs() {
  const repairs = loadRepairs();
  updateStats(repairs);

  const query = searchInput.value.trim().toLowerCase();
  const statusVal = filterStatus.value;
  const riskVal = filterRisk.value;

  const filtered = repairs.filter((r) => {
    const matchesQuery =
      !query ||
      r.parkName.toLowerCase().includes(query) ||
      r.equipmentType.toLowerCase().includes(query) ||
      r.description.toLowerCase().includes(query) ||
      r.reportedBy.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || r.status === statusVal;
    const matchesRisk = riskVal === "All" || r.safetyRisk === riskVal;
    return matchesQuery && matchesStatus && matchesRisk;
  });

  if (filtered.length === 0) {
    repairsList.innerHTML = `<div class="empty-state">No playground equipment repairs match your filters.</div>`;
    return;
  }

  repairsList.innerHTML = filtered
    .map((r) => {
      const dateStr = new Date(r.createdAt).toLocaleString();
      return `
        <article class="repair-item" data-id="${escapeHtml(r.id)}">
          <div class="repair-top">
            <div class="repair-title">${escapeHtml(r.equipmentType)} — ${escapeHtml(r.parkName)}</div>
            <div class="badges">
              <span class="badge badge-risk">${escapeHtml(r.safetyRisk)}</span>
              <span class="badge ${statusBadgeClass(r.status)}">${escapeHtml(r.status)}</span>
            </div>
          </div>
          <p class="repair-desc">${escapeHtml(r.description)}</p>
          <div class="repair-meta">
            <span>Reported by: <strong>${escapeHtml(r.reportedBy)}</strong></span>
            <span>${escapeHtml(dateStr)}</span>
          </div>
          <div class="repair-actions">
            ${r.status === "Open" ? `<button class="btn btn-secondary" data-action="progress">Start Repair</button>` : ""}
            ${r.status !== "Repaired" ? `<button class="btn btn-secondary" data-action="repaired">Mark Repaired</button>` : ""}
            ${r.status === "Repaired" ? `<button class="btn btn-secondary" data-action="reopen">Reopen</button>` : ""}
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

  const parkName = form.parkName.value.trim();
  const equipmentType = form.equipmentType.value;
  const safetyRisk = form.safetyRisk.value;
  const reportedBy = form.reportedBy.value.trim();
  const description = form.description.value.trim();

  if (!parkName || !reportedBy || !description) {
    formError.textContent = "Please fill in Park / Playground Name, Reported By, and Description.";
    formError.hidden = false;
    return;
  }

  const repairs = loadRepairs();
  repairs.unshift({
    id: `ps-${Date.now()}`,
    parkName,
    equipmentType,
    safetyRisk,
    reportedBy,
    description,
    status: "Open",
    createdAt: new Date().toISOString(),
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
      action === "progress" ? "In Progress" : action === "repaired" ? "Repaired" : "Open";
    repairs = repairs.map((r) => (r.id === id ? { ...r, status: nextStatus } : r));
  }

  saveRepairs(repairs);
  renderRepairs();
});

searchInput.addEventListener("input", renderRepairs);
filterStatus.addEventListener("change", renderRepairs);
filterRisk.addEventListener("change", renderRepairs);

renderRepairs();
