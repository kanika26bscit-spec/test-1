const STORAGE_KEY = "lumena_streetlight_schedule_v1";

const todayIso = new Date().toISOString().split("T")[0];

const DEFAULT_REQUESTS = [
  {
    id: "req-201",
    poleId: "SL-108",
    location: "Elm Street & 4th Cross Intersection",
    issueType: "Lamp Outage",
    priority: "Urgent",
    crew: "Night Response Unit",
    scheduleDate: todayIso,
    timeSlot: "18:00 - 21:00",
    notes: "Corner intersection is completely dark; bring 120W LED fixture and bucket truck.",
    status: "Scheduled",
  },
  {
    id: "req-202",
    poleId: "SL-312",
    location: "Cedar Park Jogging Track, North Gate",
    issueType: "Timer / Sensor Fault",
    priority: "Medium",
    crew: "Crew Alpha",
    scheduleDate: todayIso,
    timeSlot: "11:00 - 14:00",
    notes: "Light stays on during daytime; inspect photocell sensor.",
    status: "In Progress",
  },
  {
    id: "req-203",
    poleId: "SL-045",
    location: "Harbor View Road, Opposite Bus Stop 3",
    issueType: "Flickering Light",
    priority: "Low",
    crew: "Crew Beta",
    scheduleDate: todayIso,
    timeSlot: "08:00 - 11:00",
    notes: "Replaced loose ballast and verified voltage stability.",
    status: "Completed",
  },
];

let requests = loadRequests();

const form = document.getElementById("maintenance-form");
const scheduleDateInput = document.getElementById("schedule-date");
const formError = document.getElementById("form-error");
const requestsList = document.getElementById("requests-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterPriority = document.getElementById("filter-priority");

scheduleDateInput.value = todayIso;

function loadRequests() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_REQUESTS));
      return [...DEFAULT_REQUESTS];
    }
    return JSON.parse(raw);
  } catch {
    return [...DEFAULT_REQUESTS];
  }
}

function saveRequests() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function updateStats() {
  document.getElementById("stat-total").textContent = requests.length;
  document.getElementById("stat-scheduled").textContent = requests.filter((r) => r.status === "Scheduled").length;
  document.getElementById("stat-progress").textContent = requests.filter((r) => r.status === "In Progress").length;
  document.getElementById("stat-completed").textContent = requests.filter((r) => r.status === "Completed").length;
}

function renderRequests() {
  updateStats();

  const query = searchInput.value.trim().toLowerCase();
  const statusVal = filterStatus.value;
  const priorityVal = filterPriority.value;

  const filtered = requests.filter((r) => {
    const matchesStatus = statusVal === "All" || r.status === statusVal;
    const matchesPriority = priorityVal === "All" || r.priority === priorityVal;
    const matchesQuery =
      !query ||
      r.poleId.toLowerCase().includes(query) ||
      r.location.toLowerCase().includes(query) ||
      r.issueType.toLowerCase().includes(query) ||
      r.crew.toLowerCase().includes(query);
    return matchesStatus && matchesPriority && matchesQuery;
  });

  if (filtered.length === 0) {
    requestsList.innerHTML = `<div class="empty-state">No maintenance requests match your current filters.</div>`;
    return;
  }

  requestsList.innerHTML = filtered
    .map((r) => {
      const statusClass = r.status.replace(/\s+/g, "");
      const notesHtml = r.notes ? `<p class="request-notes">${escapeHtml(r.notes)}</p>` : "";

      return `
        <article class="request-card priority-${escapeHtml(r.priority)}">
          <div class="request-top">
            <div class="request-title">${escapeHtml(r.poleId)} • ${escapeHtml(r.issueType)}</div>
            <div class="badges">
              <span class="badge badge-priority">${escapeHtml(r.priority)}</span>
              <span class="badge badge-${statusClass}">${escapeHtml(r.status)}</span>
            </div>
          </div>
          <div class="request-meta">
            <strong>${escapeHtml(r.location)}</strong><br />
            Scheduled: ${escapeHtml(r.scheduleDate)} (${escapeHtml(r.timeSlot)}) • Assigned: <strong>${escapeHtml(r.crew)}</strong>
          </div>
          ${notesHtml}
          <div class="request-actions">
            ${r.status !== "Scheduled" ? `<button class="btn-sm" data-action="status" data-id="${r.id}" data-status="Scheduled">Reschedule</button>` : ""}
            ${r.status !== "In Progress" ? `<button class="btn-sm" data-action="status" data-id="${r.id}" data-status="In Progress">Start Work</button>` : ""}
            ${r.status !== "Completed" ? `<button class="btn-sm" data-action="status" data-id="${r.id}" data-status="Completed">Mark Completed</button>` : ""}
            <button class="btn-sm btn-danger" data-action="delete" data-id="${r.id}">Delete</button>
          </div>
        </article>
      `;
    })
    .join("");
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  formError.classList.add("hidden");

  const poleId = document.getElementById("pole-id").value.trim();
  const priority = document.getElementById("priority").value;
  const location = document.getElementById("location").value.trim();
  const issueType = document.getElementById("issue-type").value;
  const crew = document.getElementById("crew").value;
  const scheduleDate = scheduleDateInput.value;
  const timeSlot = document.getElementById("time-slot").value;
  const notes = document.getElementById("notes").value.trim();

  if (!poleId || !location || !issueType || !crew || !scheduleDate) {
    formError.textContent = "Please fill in all required fields marked with *.";
    formError.classList.remove("hidden");
    return;
  }

  const newRequest = {
    id: `req-${Date.now()}`,
    poleId,
    priority,
    location,
    issueType,
    crew,
    scheduleDate,
    timeSlot,
    notes,
    status: "Scheduled",
  };

  requests.unshift(newRequest);
  saveRequests();
  form.reset();
  scheduleDateInput.value = todayIso;
  renderRequests();
});

requestsList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const { action, id, status } = btn.dataset;
  if (action === "status") {
    requests = requests.map((r) => (r.id === id ? { ...r, status } : r));
    saveRequests();
    renderRequests();
  } else if (action === "delete") {
    requests = requests.filter((r) => r.id !== id);
    saveRequests();
    renderRequests();
  }
});

searchInput.addEventListener("input", renderRequests);
filterStatus.addEventListener("change", renderRequests);
filterPriority.addEventListener("change", renderRequests);

renderRequests();
