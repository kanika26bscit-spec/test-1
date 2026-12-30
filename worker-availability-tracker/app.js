const STORAGE_KEY = "crewsync_workers_v1";

const SEED_WORKERS = [
  {
    id: "cs-101",
    workerName: "Manoj Kumar",
    trade: "Plumber",
    phone: "9876543210",
    shift: "Day (9 AM–5 PM)",
    assignment: "Tower A & B",
    status: "Available",
  },
  {
    id: "cs-102",
    workerName: "Ravi Shankar",
    trade: "Electrician",
    phone: "9811122233",
    shift: "Morning (6 AM–2 PM)",
    assignment: "Main Substation & Block C",
    status: "On Job",
  },
  {
    id: "cs-103",
    workerName: "Salim Ali",
    trade: "HVAC Tech",
    phone: "9845098450",
    shift: "Evening (2–10 PM)",
    assignment: "Clubhouse & Gym",
    status: "Off Duty",
  },
];

const form = document.getElementById("worker-form");
const formError = document.getElementById("form-error");
const workersList = document.getElementById("workers-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterTrade = document.getElementById("filter-trade");

const statTotal = document.getElementById("stat-total");
const statAvailable = document.getElementById("stat-available");
const statOnJob = document.getElementById("stat-onjob");
const statOffDuty = document.getElementById("stat-offduty");

function loadWorkers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_WORKERS));
      return [...SEED_WORKERS];
    }
    return JSON.parse(raw);
  } catch {
    return [...SEED_WORKERS];
  }
}

function saveWorkers(workers) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(workers));
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function statusBadgeClass(status) {
  if (status === "Available") return "badge-available";
  if (status === "On Job") return "badge-onjob";
  return "badge-offduty";
}

function updateStats(workers) {
  statTotal.textContent = workers.length;
  statAvailable.textContent = workers.filter((w) => w.status === "Available").length;
  statOnJob.textContent = workers.filter((w) => w.status === "On Job").length;
  statOffDuty.textContent = workers.filter((w) => w.status === "Off Duty").length;
}

function renderWorkers() {
  const workers = loadWorkers();
  updateStats(workers);

  const query = searchInput.value.trim().toLowerCase();
  const statusVal = filterStatus.value;
  const tradeVal = filterTrade.value;

  const filtered = workers.filter((w) => {
    const matchesQuery =
      !query ||
      w.workerName.toLowerCase().includes(query) ||
      w.trade.toLowerCase().includes(query) ||
      w.assignment.toLowerCase().includes(query) ||
      w.phone.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || w.status === statusVal;
    const matchesTrade = tradeVal === "All" || w.trade === tradeVal;
    return matchesQuery && matchesStatus && matchesTrade;
  });

  if (filtered.length === 0) {
    workersList.innerHTML = `<div class="empty-state">No maintenance workers match your filters.</div>`;
    return;
  }

  workersList.innerHTML = filtered
    .map((w) => {
      return `
        <article class="worker-item" data-id="${escapeHtml(w.id)}">
          <div class="worker-top">
            <div class="worker-title">${escapeHtml(w.workerName)}</div>
            <div class="badges">
              <span class="badge badge-trade">${escapeHtml(w.trade)}</span>
              <span class="badge ${statusBadgeClass(w.status)}">${escapeHtml(w.status)}</span>
            </div>
          </div>
          <div class="worker-meta">
            <span>Phone: <strong>${escapeHtml(w.phone)}</strong></span>
            <span>Shift: ${escapeHtml(w.shift)}</span>
            ${w.assignment ? `<span>Zone: <strong>${escapeHtml(w.assignment)}</strong></span>` : ""}
          </div>
          <div class="worker-actions">
            ${w.status !== "Available" ? `<button class="btn btn-secondary" data-action="available">Set Available</button>` : ""}
            ${w.status !== "On Job" ? `<button class="btn btn-secondary" data-action="onjob">Set On Job</button>` : ""}
            ${w.status !== "Off Duty" ? `<button class="btn btn-secondary" data-action="offduty">Set Off Duty</button>` : ""}
            <button class="btn btn-danger" data-action="delete">Remove</button>
          </div>
        </article>
      `;
    })
    .join("");
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  formError.hidden = true;

  const workerName = form.workerName.value.trim();
  const trade = form.trade.value;
  const phone = form.phone.value.trim();
  const shift = form.shift.value;
  const assignment = form.assignment.value.trim();

  if (!workerName || !phone) {
    formError.textContent = "Please fill in Worker Name and Phone.";
    formError.hidden = false;
    return;
  }

  const workers = loadWorkers();
  workers.unshift({
    id: `cs-${Date.now()}`,
    workerName,
    trade,
    phone,
    shift,
    assignment,
    status: "Available",
  });

  saveWorkers(workers);
  form.reset();
  renderWorkers();
});

workersList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const article = btn.closest(".worker-item");
  const id = article?.dataset.id;
  if (!id) return;

  const action = btn.dataset.action;
  let workers = loadWorkers();

  if (action === "delete") {
    workers = workers.filter((w) => w.id !== id);
  } else {
    const nextStatus =
      action === "available" ? "Available" : action === "onjob" ? "On Job" : "Off Duty";
    workers = workers.map((w) => (w.id === id ? { ...w, status: nextStatus } : w));
  }

  saveWorkers(workers);
  renderWorkers();
});

searchInput.addEventListener("input", renderWorkers);
filterStatus.addEventListener("change", renderWorkers);
filterTrade.addEventListener("change", renderWorkers);

renderWorkers();
