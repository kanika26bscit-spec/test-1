const STORAGE_KEY = "aquawatch_leak_reports_v1";

const DEFAULT_REPORTS = [
  {
    id: "rep-101",
    reporterName: "Ananya Verma",
    reporterContact: "Flat 104, Block A",
    location: "Sunrise Residency, Block A Ground Floor Corridor",
    leakType: "Pipe Burst",
    severity: "Critical",
    description: "Main supply pipe joint near the staircase is spraying water continuously. Floor is pooling.",
    status: "Open",
    photoDataUrl: "",
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
  },
  {
    id: "rep-102",
    reporterName: "Rohan Mehta",
    reporterContact: "+91 98201 11223",
    location: "Oakwood Lane, House #14 Front Meter",
    leakType: "Water Meter Leak",
    severity: "Medium",
    description: "Steady dripping from the inlet valve of the municipal water meter box.",
    status: "In Progress",
    photoDataUrl: "",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
  {
    id: "rep-103",
    reporterName: "Meera Nair",
    reporterContact: "Flat 402",
    location: "Lakeview Apartments, Terrace Tank",
    leakType: "Overhead Tank Overflow",
    severity: "High",
    description: "Float valve appears stuck; overhead tank has been overflowing for 20 minutes.",
    status: "Resolved",
    photoDataUrl: "",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
];

let reports = loadReports();
let pendingPhotoDataUrl = "";

const form = document.getElementById("leak-form");
const photoInput = document.getElementById("photo");
const photoPreviewContainer = document.getElementById("photo-preview-container");
const photoPreview = document.getElementById("photo-preview");
const removePhotoBtn = document.getElementById("remove-photo");
const formError = document.getElementById("form-error");
const reportsList = document.getElementById("reports-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterSeverity = document.getElementById("filter-severity");

function loadReports() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_REPORTS));
      return [...DEFAULT_REPORTS];
    }
    return JSON.parse(raw);
  } catch {
    return [...DEFAULT_REPORTS];
  }
}

function saveReports() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatTime(iso) {
  const date = new Date(iso);
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function updateStats() {
  document.getElementById("stat-total").textContent = reports.length;
  document.getElementById("stat-open").textContent = reports.filter((r) => r.status === "Open").length;
  document.getElementById("stat-progress").textContent = reports.filter((r) => r.status === "In Progress").length;
  document.getElementById("stat-resolved").textContent = reports.filter((r) => r.status === "Resolved").length;
}

function renderReports() {
  updateStats();

  const query = searchInput.value.trim().toLowerCase();
  const statusVal = filterStatus.value;
  const severityVal = filterSeverity.value;

  const filtered = reports.filter((r) => {
    const matchesStatus = statusVal === "All" || r.status === statusVal;
    const matchesSeverity = severityVal === "All" || r.severity === severityVal;
    const matchesQuery =
      !query ||
      r.location.toLowerCase().includes(query) ||
      r.leakType.toLowerCase().includes(query) ||
      r.reporterName.toLowerCase().includes(query) ||
      r.description.toLowerCase().includes(query);
    return matchesStatus && matchesSeverity && matchesQuery;
  });

  if (filtered.length === 0) {
    reportsList.innerHTML = `<div class="empty-state">No water leak reports match your current filters.</div>`;
    return;
  }

  reportsList.innerHTML = filtered
    .map((r) => {
      const statusClass = r.status.replace(/\s+/g, "");
      const photoHtml = r.photoDataUrl
        ? `<img class="report-photo" src="${r.photoDataUrl}" alt="Reported leak photo" />`
        : "";
      const contactText = r.reporterContact ? ` (${escapeHtml(r.reporterContact)})` : "";

      return `
        <article class="report-card severity-${escapeHtml(r.severity)}">
          <div class="report-top">
            <div class="report-title">${escapeHtml(r.leakType)} — ${escapeHtml(r.location)}</div>
            <div class="badges">
              <span class="badge badge-severity">${escapeHtml(r.severity)}</span>
              <span class="badge badge-${statusClass}">${escapeHtml(r.status)}</span>
            </div>
          </div>
          <div class="report-meta">
            Reported by <strong>${escapeHtml(r.reporterName)}</strong>${contactText} • ${formatTime(r.createdAt)}
          </div>
          <p class="report-desc">${escapeHtml(r.description)}</p>
          ${photoHtml}
          <div class="report-actions">
            ${r.status !== "Open" ? `<button class="btn-sm" data-action="status" data-id="${r.id}" data-status="Open">Reopen</button>` : ""}
            ${r.status !== "In Progress" ? `<button class="btn-sm" data-action="status" data-id="${r.id}" data-status="In Progress">Mark In Progress</button>` : ""}
            ${r.status !== "Resolved" ? `<button class="btn-sm" data-action="status" data-id="${r.id}" data-status="Resolved">Mark Resolved</button>` : ""}
            <button class="btn-sm btn-danger" data-action="delete" data-id="${r.id}">Delete</button>
          </div>
        </article>
      `;
    })
    .join("");
}

photoInput.addEventListener("change", () => {
  const file = photoInput.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    pendingPhotoDataUrl = e.target.result;
    photoPreview.src = pendingPhotoDataUrl;
    photoPreviewContainer.classList.remove("hidden");
  };
  reader.readAsDataURL(file);
});

removePhotoBtn.addEventListener("click", () => {
  pendingPhotoDataUrl = "";
  photoInput.value = "";
  photoPreview.src = "";
  photoPreviewContainer.classList.add("hidden");
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  formError.classList.add("hidden");

  const reporterName = document.getElementById("reporter-name").value.trim();
  const reporterContact = document.getElementById("reporter-contact").value.trim();
  const location = document.getElementById("location").value.trim();
  const leakType = document.getElementById("leak-type").value;
  const severity = document.getElementById("severity").value;
  const description = document.getElementById("description").value.trim();

  if (!reporterName || !location || !leakType || !description) {
    formError.textContent = "Please fill in all required fields marked with *.";
    formError.classList.remove("hidden");
    return;
  }

  const newReport = {
    id: `rep-${Date.now()}`,
    reporterName,
    reporterContact,
    location,
    leakType,
    severity,
    description,
    status: "Open",
    photoDataUrl: pendingPhotoDataUrl,
    createdAt: new Date().toISOString(),
  };

  reports.unshift(newReport);
  saveReports();
  form.reset();
  pendingPhotoDataUrl = "";
  photoPreview.src = "";
  photoPreviewContainer.classList.add("hidden");
  renderReports();
});

reportsList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const { action, id, status } = btn.dataset;
  if (action === "status") {
    reports = reports.map((r) => (r.id === id ? { ...r, status } : r));
    saveReports();
    renderReports();
  } else if (action === "delete") {
    reports = reports.filter((r) => r.id !== id);
    saveReports();
    renderReports();
  }
});

searchInput.addEventListener("input", renderReports);
filterStatus.addEventListener("change", renderReports);
filterSeverity.addEventListener("change", renderReports);

renderReports();
