const STORAGE_KEY = "pathguard_reports_v1";

const SEED_REPORTS = [
  {
    id: "pg-101",
    reporterName: "Priya Nair",
    reporterContact: "9876543210",
    location: "Park Street outside Metro Gate 2",
    surfaceType: "Concrete Footpath",
    damageType: "Uneven / Broken Slab",
    severity: "High",
    description: "Raised concrete slab creating a trip hazard for pedestrians.",
    status: "Reported",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: "pg-102",
    reporterName: "Karthik Rao",
    reporterContact: "karthik.r@example.com",
    location: "3rd Avenue Pedestrian Crossing",
    surfaceType: "Curb & Ramp",
    damageType: "Eroded Shoulder",
    severity: "Moderate",
    description: "Wheelchair ramp edge is crumbling near the storm drain.",
    status: "Under Repair",
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
  },
];

const form = document.getElementById("footpath-form");
const formError = document.getElementById("form-error");
const reportsList = document.getElementById("reports-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterSeverity = document.getElementById("filter-severity");

const statTotal = document.getElementById("stat-total");
const statReported = document.getElementById("stat-reported");
const statRepair = document.getElementById("stat-repair");
const statFixed = document.getElementById("stat-fixed");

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
  if (status === "Reported") return "badge-reported";
  if (status === "Under Repair") return "badge-repair";
  return "badge-fixed";
}

function updateStats(reports) {
  statTotal.textContent = reports.length;
  statReported.textContent = reports.filter((r) => r.status === "Reported").length;
  statRepair.textContent = reports.filter((r) => r.status === "Under Repair").length;
  statFixed.textContent = reports.filter((r) => r.status === "Fixed").length;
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
      r.surfaceType.toLowerCase().includes(query) ||
      r.damageType.toLowerCase().includes(query) ||
      r.description.toLowerCase().includes(query) ||
      r.reporterName.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || r.status === statusVal;
    const matchesSeverity = severityVal === "All" || r.severity === severityVal;
    return matchesQuery && matchesStatus && matchesSeverity;
  });

  if (filtered.length === 0) {
    reportsList.innerHTML = `<div class="empty-state">No road or footpath damage reports match your filters.</div>`;
    return;
  }

  reportsList.innerHTML = filtered
    .map((r) => {
      const dateStr = new Date(r.createdAt).toLocaleString();
      return `
        <article class="report-item" data-id="${escapeHtml(r.id)}">
          <div class="report-top">
            <div class="report-title">${escapeHtml(r.damageType)} (${escapeHtml(r.surfaceType)}) — ${escapeHtml(r.location)}</div>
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
            ${r.status === "Reported" ? `<button class="btn btn-secondary" data-action="repair">Start Repair</button>` : ""}
            ${r.status !== "Fixed" ? `<button class="btn btn-secondary" data-action="fixed">Mark Fixed</button>` : ""}
            ${r.status === "Fixed" ? `<button class="btn btn-secondary" data-action="reopen">Reopen</button>` : ""}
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
  const surfaceType = form.surfaceType.value;
  const damageType = form.damageType.value;
  const severity = form.severity.value;
  const description = form.description.value.trim();

  if (!reporterName || !location || !description) {
    formError.textContent = "Please fill in Reporter Name, Location, and Description.";
    formError.hidden = false;
    return;
  }

  const reports = loadReports();
  reports.unshift({
    id: `pg-${Date.now()}`,
    reporterName,
    reporterContact,
    location,
    surfaceType,
    damageType,
    severity,
    description,
    status: "Reported",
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
      action === "repair" ? "Under Repair" : action === "fixed" ? "Fixed" : "Reported";
    reports = reports.map((r) => (r.id === id ? { ...r, status: nextStatus } : r));
  }

  saveReports(reports);
  renderReports();
});

searchInput.addEventListener("input", renderReports);
filterStatus.addEventListener("change", renderReports);
filterSeverity.addEventListener("change", renderReports);

renderReports();
