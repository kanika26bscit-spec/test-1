const STORAGE_KEY = "smartcare_tasks_v1";

function toLocalDatetimeValue(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

const SEED_TASKS = [
  {
    id: "sc-101",
    taskTitle: "Inspect Main Pump Valve",
    location: "Block B Pump Room",
    category: "Plumbing",
    dueDatetime: toLocalDatetimeValue(new Date(Date.now() + 30 * 60000)),
    reminderLead: 60,
    assignedCrew: "Rapid Response Team",
    notes: "Check pressure gauge and tighten flange bolts.",
    status: "Scheduled",
    notified: false,
  },
  {
    id: "sc-102",
    taskTitle: "Generator Load Test",
    location: "Basement Utility Room",
    category: "Electrical",
    dueDatetime: toLocalDatetimeValue(new Date(Date.now() + 3600000 * 4)),
    reminderLead: 60,
    assignedCrew: "Electrical Crew",
    notes: "Run 15-minute load test and log fuel level.",
    status: "In Progress",
    notified: false,
  },
];

const form = document.getElementById("smart-form");
const formError = document.getElementById("form-error");
const tasksList = document.getElementById("tasks-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterCategory = document.getElementById("filter-category");
const notifBanner = document.getElementById("notifications-banner");
const enableNotifBtn = document.getElementById("enable-notif-btn");

const statTotal = document.getElementById("stat-total");
const statScheduled = document.getElementById("stat-scheduled");
const statDue = document.getElementById("stat-due");
const statCompleted = document.getElementById("stat-completed");

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_TASKS));
      return [...SEED_TASKS];
    }
    return JSON.parse(raw);
  } catch {
    return [...SEED_TASKS];
  }
}

function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function statusBadgeClass(status) {
  if (status === "Scheduled") return "badge-scheduled";
  if (status === "In Progress") return "badge-progress";
  return "badge-completed";
}

function isDueSoon(task) {
  if (task.status === "Completed") return false;
  const dueMs = new Date(task.dueDatetime).getTime();
  const leadMs = Number(task.reminderLead || 60) * 60000;
  return Date.now() >= dueMs - leadMs;
}

function updateStats(tasks) {
  statTotal.textContent = tasks.length;
  statScheduled.textContent = tasks.filter((t) => t.status === "Scheduled").length;
  statDue.textContent = tasks.filter((t) => isDueSoon(t)).length;
  statCompleted.textContent = tasks.filter((t) => t.status === "Completed").length;
}

function checkReminders() {
  const tasks = loadTasks();
  const dueTasks = tasks.filter((t) => isDueSoon(t));

  if (dueTasks.length === 0) {
    notifBanner.hidden = true;
    notifBanner.innerHTML = "";
    return;
  }

  notifBanner.hidden = false;
  notifBanner.innerHTML = dueTasks
    .map((t) => {
      const dueStr = new Date(t.dueDatetime).toLocaleString();
      return `
        <div class="notif-item">
          <span><strong>Reminder:</strong> ${escapeHtml(t.taskTitle)} (${escapeHtml(t.location)}) — due ${escapeHtml(dueStr)}</span>
          <button class="btn btn-secondary" data-snooze="${escapeHtml(t.id)}">Snooze 1h</button>
        </div>
      `;
    })
    .join("");

  let updated = false;
  dueTasks.forEach((t) => {
    if (!t.notified && "Notification" in window && Notification.permission === "granted") {
      new Notification(`Maintenance Reminder: ${t.taskTitle}`, {
        body: `${t.location} — Due at ${new Date(t.dueDatetime).toLocaleTimeString()}`,
      });
      t.notified = true;
      updated = true;
    }
  });
  if (updated) saveTasks(tasks);
}

function renderTasks() {
  const tasks = loadTasks();
  updateStats(tasks);
  checkReminders();

  const query = searchInput.value.trim().toLowerCase();
  const statusVal = filterStatus.value;
  const categoryVal = filterCategory.value;

  const filtered = tasks.filter((t) => {
    const matchesQuery =
      !query ||
      t.taskTitle.toLowerCase().includes(query) ||
      t.location.toLowerCase().includes(query) ||
      t.assignedCrew.toLowerCase().includes(query) ||
      t.notes.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || t.status === statusVal;
    const matchesCategory = categoryVal === "All" || t.category === categoryVal;
    return matchesQuery && matchesStatus && matchesCategory;
  });

  if (filtered.length === 0) {
    tasksList.innerHTML = `<div class="empty-state">No maintenance requests match your filters.</div>`;
    return;
  }

  tasksList.innerHTML = filtered
    .map((t) => {
      const dueStr = new Date(t.dueDatetime).toLocaleString();
      const dueClass = isDueSoon(t) ? "due-soon" : "";
      return `
        <article class="task-item ${dueClass}" data-id="${escapeHtml(t.id)}">
          <div class="task-top">
            <div class="task-title">${escapeHtml(t.taskTitle)} — ${escapeHtml(t.location)}</div>
            <div class="badges">
              <span class="badge badge-cat">${escapeHtml(t.category)}</span>
              <span class="badge ${statusBadgeClass(t.status)}">${escapeHtml(t.status)}</span>
            </div>
          </div>
          ${t.notes ? `<p class="task-notes">${escapeHtml(t.notes)}</p>` : ""}
          <div class="task-meta">
            <span>Due: <strong>${escapeHtml(dueStr)}</strong></span>
            <span>Reminder: ${escapeHtml(String(t.reminderLead))}m before</span>
            ${t.assignedCrew ? `<span>Crew: <strong>${escapeHtml(t.assignedCrew)}</strong></span>` : ""}
          </div>
          <div class="task-actions">
            ${t.status === "Scheduled" ? `<button class="btn btn-secondary" data-action="progress">Start</button>` : ""}
            ${t.status !== "Completed" ? `<button class="btn btn-secondary" data-action="complete">Mark Completed</button>` : ""}
            ${t.status === "Completed" ? `<button class="btn btn-secondary" data-action="reopen">Reopen</button>` : ""}
            <button class="btn btn-danger" data-action="delete">Delete</button>
          </div>
        </article>
      `;
    })
    .join("");
}

enableNotifBtn.addEventListener("click", async () => {
  if (!("Notification" in window)) return;
  const perm = await Notification.requestPermission();
  if (perm === "granted") {
    enableNotifBtn.textContent = "Browser Alerts Enabled";
    checkReminders();
  }
});

notifBanner.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-snooze]");
  if (!btn) return;
  const id = btn.dataset.snooze;
  const tasks = loadTasks().map((t) => {
    if (t.id !== id) return t;
    const nextDue = new Date(Date.now() + 3600000);
    return { ...t, dueDatetime: toLocalDatetimeValue(nextDue), notified: false };
  });
  saveTasks(tasks);
  renderTasks();
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  formError.hidden = true;

  const taskTitle = form.taskTitle.value.trim();
  const location = form.location.value.trim();
  const category = form.category.value;
  const dueDatetime = form.dueDatetime.value;
  const reminderLead = Number(form.reminderLead.value);
  const assignedCrew = form.assignedCrew.value.trim();
  const notes = form.notes.value.trim();

  if (!taskTitle || !location || !dueDatetime) {
    formError.textContent = "Please fill in Task Title, Location, and Scheduled Date & Time.";
    formError.hidden = false;
    return;
  }

  const tasks = loadTasks();
  tasks.unshift({
    id: `sc-${Date.now()}`,
    taskTitle,
    location,
    category,
    dueDatetime,
    reminderLead,
    assignedCrew,
    notes,
    status: "Scheduled",
    notified: false,
  });

  saveTasks(tasks);
  form.reset();
  renderTasks();
});

tasksList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const article = btn.closest(".task-item");
  const id = article?.dataset.id;
  if (!id) return;

  const action = btn.dataset.action;
  let tasks = loadTasks();

  if (action === "delete") {
    tasks = tasks.filter((t) => t.id !== id);
  } else {
    const nextStatus =
      action === "progress" ? "In Progress" : action === "complete" ? "Completed" : "Scheduled";
    tasks = tasks.map((t) => (t.id === id ? { ...t, status: nextStatus } : t));
  }

  saveTasks(tasks);
  renderTasks();
});

searchInput.addEventListener("input", renderTasks);
filterStatus.addEventListener("change", renderTasks);
filterCategory.addEventListener("change", renderTasks);

setInterval(checkReminders, 30000);
renderTasks();
