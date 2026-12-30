const STORAGE_KEY = "drainwatch_reports_v1";

const SEED_REPORTS = [
  {
    id: "dw-101",
    reporterName: "Rohan Das",
    reporterContact: "9876543210",
    location: "2nd Main Road, Drain #14",
    blockageType: "Storm Drain",
    severity: "High",
    waterLogging: "Street Flooding",
    description: "Plastic debris and leaves clogging the storm drain grate.",
    status: "Open",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: "dw-102",
    reporterName: "Meera Krishnan",
    reporterContact: "A-108",
    location: "Block A Courtyard",
    blockageType: "Yard / Basement Drain",
    severity: "Moderate",
    waterLogging: "Minor Puddling",
    description: "Slow drainage near the garden tap after morning wash.",
    status: "In Progress",
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
  },
];

const form = document.getElementById("drain-form");
const formError = document.getElementById("form-error");
const reportsList = document.getElementById("reports-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterSeverity = document.getElementById("filter-severity");

const statTotal = document.getElementById("stat-total");
const statOpen = document.getElementById("stat-open");
const statProgress = document.getElementById("stat-progress");
const statCleared = document.getElementById("stat-cleared");

function loadReports() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_REPORTS));
      return [...SEED_REPORTS];
    }
    return JSON.parse(raw);
  } catch {
    return [...SEED_REPORTS];
  }
}

function saveReports(reports) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function statusBadgeClass(status) {
  if (status === "Open") return "badge-open";
  if (status === "In Progress") return "badge-progress";
  return "badge-cleared";
}

function updateStats(reports) {
  statTotal.textContent = reports.length;
  statOpen.textContent = reports.filter((r) => r.status === "Open").length;
  statProgress.textContent = reports.filter((r) => r.status === "In Progress").length;
  statCleared.textContent = reports.filter((r) => r.status === "Cleared").length;
}

function renderReports() {
  const reports = loadReports();
  updateStats(reports);

  const query = searchInput.value.trim().toLowerCase();
  const statusVal = filterStatus.value;
  const severityVal = filterSeverity.value;

  const filtered = reports.filter((r) => {
    const matchesQuery =
      !query ||
      r.location.toLowerCase().includes(query) ||
      r.description.toLowerCase().includes(query) ||
      r.blockageType.toLowerCase().includes(query) ||
      r.reporterName.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || r.status === statusVal;
    const matchesSeverity = severityVal === "All" || r.severity === severityVal;
    return matchesQuery && matchesStatus && matchesSeverity;
  });

  if (filtered.length === 0) {
    reportsList.innerHTML = `<div class="empty-state">No drainage blockage reports match your filters.</div>`;
    return;
  }

  reportsList.innerHTML = filtered
    .map((r) => {
      const dateStr = new Date(r.createdAt).toLocaleString();
      return `
        <article class="report-item" data-id="${escapeHtml(r.id)}">
          <div class="report-top">
            <div class="report-title">${escapeHtml(r.blockageType)} — ${escapeHtml(r.location)}</div>
            <div class="badges">
              <span class="badge badge-severity">${escapeHtml(r.severity)}</span>
              <span class="badge ${statusBadgeClass(r.status)}">${escapeHtml(r.status)}</span>
            </div>
          </div>
          <p class="report-desc">${escapeHtml(r.description)}</p>
          <div class="report-meta">
            <span>Water Logging: <strong>${escapeHtml(r.waterLogging)}</strong></span>
            <span>Reported by: <strong>${escapeHtml(r.reporterName)}</strong></span>
            ${r.reporterContact ? `<span>Contact: ${escapeHtml(r.reporterContact)}</span>` : ""}
            <span>${escapeHtml(dateStr)}</span>
          </div>
          <div class="report-actions">
            ${r.status === "Open" ? `<button class="btn btn-secondary" data-action="progress">Dispatch Crew</button>` : ""}
            ${r.status !== "Cleared" ? `<button class="btn btn-secondary" data-action="clear">Mark Cleared</button>` : ""}
            ${r.status === "Cleared" ? `<button class="btn btn-secondary" data-action="reopen">Reopen</button>` : ""}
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

  const reporterName = form.reporterName.value.trim();
  const reporterContact = form.reporterContact.value.trim();
  const location = form.location.value.trim();
  const blockageType = form.blockageType.value;
  const severity = form.severity.value;
  const waterLogging = form.waterLogging.value;
  const description = form.description.value.trim();

  if (!reporterName || !location || !description) {
    formError.textContent = "Please fill in Reporter Name, Location / Drain ID, and Description.";
    formError.hidden = false;
    return;
  }

  const reports = loadReports();
  reports.unshift({
    id: `dw-${Date.now()}`,
    reporterName,
    reporterContact,
    location,
    blockageType,
    severity,
    waterLogging,
    description,
    status: "Open",
    createdAt: new Date().toISOString(),
  });

  saveReports(reports);
  form.reset();
  renderReports();
});

reportsList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const article = btn.closest(".report-item");
  const id = article?.dataset.id;
  if (!id) return;

  const action = btn.dataset.action;
  let reports = loadReports();

  if (action === "delete") {
    reports = reports.filter((r) => r.id !== id);
  } else {
    const nextStatus =
      action === "progress" ? "In Progress" : action === "clear" ? "Cleared" : "Open";
    reports = reports.map((r) => (r.id === id ? { ...r, status: nextStatus } : r));
  }

  saveReports(reports);
  renderReports();
});

searchInput.addEventListener("input", renderReports);
filterStatus.addEventListener("change", renderReports);
filterSeverity.addEventListener("change", renderReports);

renderReports();
