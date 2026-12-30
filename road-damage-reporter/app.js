const STORAGE_KEY = "roadwatch_reports_v1";

const SEED_REPORTS = [
  {
    id: "rw-101",
    reporterName: "Arjun Mehta",
    reporterContact: "9876543210",
    roadLocation: "MG Road near Central Junction",
    damageType: "Pothole",
    severity: "High",
    description: "Deep pothole in the left lane causing vehicles to swerve.",
    status: "Open",
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "rw-102",
    reporterName: "Sneha Rao",
    reporterContact: "sneha.rao@example.com",
    roadLocation: "5th Cross, Indiranagar",
    damageType: "Cracked Pavement",
    severity: "Medium",
    description: "Longitudinal cracks spanning 15 meters after recent rains.",
    status: "In Progress",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

const form = document.getElementById("damage-form");
const formError = document.getElementById("form-error");
const reportsList = document.getElementById("reports-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterSeverity = document.getElementById("filter-severity");

const statTotal = document.getElementById("stat-total");
const statOpen = document.getElementById("stat-open");
const statProgress = document.getElementById("stat-progress");
const statResolved = document.getElementById("stat-resolved");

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
  return "badge-resolved";
}

function updateStats(reports) {
  statTotal.textContent = reports.length;
  statOpen.textContent = reports.filter((r) => r.status === "Open").length;
  statProgress.textContent = reports.filter((r) => r.status === "In Progress").length;
  statResolved.textContent = reports.filter((r) => r.status === "Resolved").length;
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
      r.roadLocation.toLowerCase().includes(query) ||
      r.description.toLowerCase().includes(query) ||
      r.damageType.toLowerCase().includes(query) ||
      r.reporterName.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || r.status === statusVal;
    const matchesSeverity = severityVal === "All" || r.severity === severityVal;
    return matchesQuery && matchesStatus && matchesSeverity;
  });

  if (filtered.length === 0) {
    reportsList.innerHTML = `<div class="empty-state">No road damage reports match your filters.</div>`;
    return;
  }

  reportsList.innerHTML = filtered
    .map((r) => {
      const dateStr = new Date(r.createdAt).toLocaleString();
      return `
        <article class="report-item" data-id="${escapeHtml(r.id)}">
          <div class="report-top">
            <div class="report-title">${escapeHtml(r.damageType)} — ${escapeHtml(r.roadLocation)}</div>
            <div class="badges">
              <span class="badge badge-severity">${escapeHtml(r.severity)}</span>
              <span class="badge ${statusBadgeClass(r.status)}">${escapeHtml(r.status)}</span>
            </div>
          </div>
          <p class="report-desc">${escapeHtml(r.description)}</p>
          <div class="report-meta">
            <span>Reported by: <strong>${escapeHtml(r.reporterName)}</strong></span>
            ${r.reporterContact ? `<span>Contact: ${escapeHtml(r.reporterContact)}</span>` : ""}
            <span>${escapeHtml(dateStr)}</span>
          </div>
          <div class="report-actions">
            ${r.status !== "In Progress" ? `<button class="btn btn-secondary" data-action="progress">Mark In Progress</button>` : ""}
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

  const reporterName = form.reporterName.value.trim();
  const reporterContact = form.reporterContact.value.trim();
  const roadLocation = form.roadLocation.value.trim();
  const damageType = form.damageType.value;
  const severity = form.severity.value;
  const description = form.description.value.trim();

  if (!reporterName || !roadLocation || !description) {
    formError.textContent = "Please fill in Reporter Name, Road Location, and Description.";
    formError.hidden = false;
    return;
  }

  const reports = loadReports();
  reports.unshift({
    id: `rw-${Date.now()}`,
    reporterName,
    reporterContact,
    roadLocation,
    damageType,
    severity,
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
      action === "progress" ? "In Progress" : action === "resolve" ? "Resolved" : "Open";
    reports = reports.map((r) => (r.id === id ? { ...r, status: nextStatus } : r));
  }

  saveReports(reports);
  renderReports();
});

searchInput.addEventListener("input", renderReports);
filterStatus.addEventListener("change", renderReports);
filterSeverity.addEventListener("change", renderReports);

renderReports();
