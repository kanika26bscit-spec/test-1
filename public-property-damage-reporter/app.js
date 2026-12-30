const STORAGE_KEY = "civicshield_reports_v1";

const SEED_REPORTS = [
  {
    id: "cs-201",
    reporterName: "Kabir Sen",
    reporterContact: "9876543210",
    location: "Station Road Bus Shelter #3",
    propertyType: "Bus Shelter",
    severity: "Severe",
    description: "Shattered glass panel on the side of the bus shelter.",
    status: "Reported",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: "cs-202",
    reporterName: "Pooja Menon",
    reporterContact: "pooja.m@example.com",
    location: "Oak Avenue & 4th Cross",
    propertyType: "Traffic Sign / Signal",
    severity: "Hazardous",
    description: "Stop sign pole bent at 45 degrees after minor vehicle impact.",
    status: "Under Review",
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
];

const form = document.getElementById("property-form");
const formError = document.getElementById("form-error");
const reportsList = document.getElementById("reports-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterSeverity = document.getElementById("filter-severity");

const statTotal = document.getElementById("stat-total");
const statReported = document.getElementById("stat-reported");
const statReview = document.getElementById("stat-review");
const statRepaired = document.getElementById("stat-repaired");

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
  if (status === "Under Review") return "badge-review";
  return "badge-repaired";
}

function updateStats(reports) {
  statTotal.textContent = reports.length;
  statReported.textContent = reports.filter((r) => r.status === "Reported").length;
  statReview.textContent = reports.filter((r) => r.status === "Under Review").length;
  statRepaired.textContent = reports.filter((r) => r.status === "Repaired").length;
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
      r.propertyType.toLowerCase().includes(query) ||
      r.description.toLowerCase().includes(query) ||
      r.reporterName.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || r.status === statusVal;
    const matchesSeverity = severityVal === "All" || r.severity === severityVal;
    return matchesQuery && matchesStatus && matchesSeverity;
  });

  if (filtered.length === 0) {
    reportsList.innerHTML = `<div class="empty-state">No public property damage reports match your filters.</div>`;
    return;
  }

  reportsList.innerHTML = filtered
    .map((r) => {
      const dateStr = new Date(r.createdAt).toLocaleString();
      return `
        <article class="report-item" data-id="${escapeHtml(r.id)}">
          <div class="report-top">
            <div class="report-title">${escapeHtml(r.propertyType)} — ${escapeHtml(r.location)}</div>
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
            ${r.status === "Reported" ? `<button class="btn btn-secondary" data-action="review">Mark Under Review</button>` : ""}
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

  const reporterName = form.reporterName.value.trim();
  const reporterContact = form.reporterContact.value.trim();
  const location = form.location.value.trim();
  const propertyType = form.propertyType.value;
  const severity = form.severity.value;
  const description = form.description.value.trim();

  if (!reporterName || !location || !description) {
    formError.textContent = "Please fill in Reporter Name, Location / Landmark, and Description.";
    formError.hidden = false;
    return;
  }

  const reports = loadReports();
  reports.unshift({
    id: `cs-${Date.now()}`,
    reporterName,
    reporterContact,
    location,
    propertyType,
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
      action === "review" ? "Under Review" : action === "repaired" ? "Repaired" : "Reported";
    reports = reports.map((r) => (r.id === id ? { ...r, status: nextStatus } : r));
  }

  saveReports(reports);
  renderReports();
});

searchInput.addEventListener("input", renderReports);
filterStatus.addEventListener("change", renderReports);
filterSeverity.addEventListener("change", renderReports);

renderReports();
