const STORAGE_KEY = "gridalert_complaints_v1";

const SEED_COMPLAINTS = [
  {
    id: "ga-101",
    complainantName: "Suresh Nair",
    meterContact: "MTR-4082",
    location: "Sector 4, Transformer T-12",
    complaintType: "Power Outage",
    severity: "High",
    description: "Complete power outage in 12 houses since 6:30 PM.",
    status: "Open",
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: "ga-102",
    complainantName: "Lakshmi Rao",
    meterContact: "9876501234",
    location: "Main Road Pole #19",
    complaintType: "Voltage Fluctuation",
    severity: "Moderate",
    description: "Lights dimming and flickering when AC units start.",
    status: "In Progress",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

const form = document.getElementById("complaint-form");
const formError = document.getElementById("form-error");
const complaintsList = document.getElementById("complaints-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterSeverity = document.getElementById("filter-severity");

const statTotal = document.getElementById("stat-total");
const statOpen = document.getElementById("stat-open");
const statProgress = document.getElementById("stat-progress");
const statResolved = document.getElementById("stat-resolved");

function loadComplaints() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_COMPLAINTS));
      return [...SEED_COMPLAINTS];
    }
    return JSON.parse(raw);
  } catch {
    return [...SEED_COMPLAINTS];
  }
}

function saveComplaints(complaints) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints));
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

function updateStats(complaints) {
  statTotal.textContent = complaints.length;
  statOpen.textContent = complaints.filter((c) => c.status === "Open").length;
  statProgress.textContent = complaints.filter((c) => c.status === "In Progress").length;
  statResolved.textContent = complaints.filter((c) => c.status === "Resolved").length;
}

function renderComplaints() {
  const complaints = loadComplaints();
  updateStats(complaints);

  const query = searchInput.value.trim().toLowerCase();
  const statusVal = filterStatus.value;
  const severityVal = filterSeverity.value;

  const filtered = complaints.filter((c) => {
    const matchesQuery =
      !query ||
      c.location.toLowerCase().includes(query) ||
      c.complaintType.toLowerCase().includes(query) ||
      c.description.toLowerCase().includes(query) ||
      c.complainantName.toLowerCase().includes(query) ||
      c.meterContact.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || c.status === statusVal;
    const matchesSeverity = severityVal === "All" || c.severity === severityVal;
    return matchesQuery && matchesStatus && matchesSeverity;
  });

  if (filtered.length === 0) {
    complaintsList.innerHTML = `<div class="empty-state">No electricity complaints match your filters.</div>`;
    return;
  }

  complaintsList.innerHTML = filtered
    .map((c) => {
      const dateStr = new Date(c.createdAt).toLocaleString();
      return `
        <article class="complaint-item" data-id="${escapeHtml(c.id)}">
          <div class="complaint-top">
            <div class="complaint-title">${escapeHtml(c.complaintType)} — ${escapeHtml(c.location)}</div>
            <div class="badges">
              <span class="badge badge-severity">${escapeHtml(c.severity)}</span>
              <span class="badge ${statusBadgeClass(c.status)}">${escapeHtml(c.status)}</span>
            </div>
          </div>
          <p class="complaint-desc">${escapeHtml(c.description)}</p>
          <div class="complaint-meta">
            <span>Reported by: <strong>${escapeHtml(c.complainantName)}</strong></span>
            ${c.meterContact ? `<span>Meter/Phone: ${escapeHtml(c.meterContact)}</span>` : ""}
            <span>${escapeHtml(dateStr)}</span>
          </div>
          <div class="complaint-actions">
            ${c.status === "Open" ? `<button class="btn btn-secondary" data-action="progress">Dispatch Crew</button>` : ""}
            ${c.status !== "Resolved" ? `<button class="btn btn-secondary" data-action="resolve">Mark Resolved</button>` : ""}
            ${c.status === "Resolved" ? `<button class="btn btn-secondary" data-action="reopen">Reopen</button>` : ""}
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

  const complainantName = form.complainantName.value.trim();
  const meterContact = form.meterContact.value.trim();
  const location = form.location.value.trim();
  const complaintType = form.complaintType.value;
  const severity = form.severity.value;
  const description = form.description.value.trim();

  if (!complainantName || !location || !description) {
    formError.textContent = "Please fill in Complainant Name, Location, and Complaint Details.";
    formError.hidden = false;
    return;
  }

  const complaints = loadComplaints();
  complaints.unshift({
    id: `ga-${Date.now()}`,
    complainantName,
    meterContact,
    location,
    complaintType,
    severity,
    description,
    status: "Open",
    createdAt: new Date().toISOString(),
  });

  saveComplaints(complaints);
  form.reset();
  renderComplaints();
});

complaintsList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const article = btn.closest(".complaint-item");
  const id = article?.dataset.id;
  if (!id) return;

  const action = btn.dataset.action;
  let complaints = loadComplaints();

  if (action === "delete") {
    complaints = complaints.filter((c) => c.id !== id);
  } else {
    const nextStatus =
      action === "progress" ? "In Progress" : action === "resolve" ? "Resolved" : "Open";
    complaints = complaints.map((c) => (c.id === id ? { ...c, status: nextStatus } : c));
  }

  saveComplaints(complaints);
  renderComplaints();
});

searchInput.addEventListener("input", renderComplaints);
filterStatus.addEventListener("change", renderComplaints);
filterSeverity.addEventListener("change", renderComplaints);

renderComplaints();
