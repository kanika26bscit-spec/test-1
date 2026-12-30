const STORAGE_KEY = "pipelink_bookings_v1";

const SEED_BOOKINGS = [
  {
    id: "pl-101",
    residentName: "Ananya Iyer",
    contactPhone: "9876543210",
    unitAddress: "Tower C, Flat 305",
    serviceType: "Leak Repair",
    urgency: "Same-Day",
    preferredDate: new Date().toISOString().slice(0, 10),
    timeWindow: "Morning (9 AM–12 PM)",
    notes: "Kitchen sink trap dripping steadily.",
    status: "Requested",
  },
  {
    id: "pl-102",
    residentName: "Vikram Patel",
    contactPhone: "9822011223",
    unitAddress: "Villa 12, Palm Grove",
    serviceType: "Water Heater Service",
    urgency: "Routine",
    preferredDate: new Date().toISOString().slice(0, 10),
    timeWindow: "Afternoon (12–4 PM)",
    notes: "Annual descaling and thermostat check.",
    status: "Confirmed",
  },
];

const form = document.getElementById("booking-form");
const formError = document.getElementById("form-error");
const bookingsList = document.getElementById("bookings-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterService = document.getElementById("filter-service");

const statTotal = document.getElementById("stat-total");
const statRequested = document.getElementById("stat-requested");
const statConfirmed = document.getElementById("stat-confirmed");
const statCompleted = document.getElementById("stat-completed");

function loadBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_BOOKINGS));
      return [...SEED_BOOKINGS];
    }
    return JSON.parse(raw);
  } catch {
    return [...SEED_BOOKINGS];
  }
}

function saveBookings(bookings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function statusBadgeClass(status) {
  if (status === "Requested") return "badge-requested";
  if (status === "Confirmed") return "badge-confirmed";
  return "badge-completed";
}

function updateStats(bookings) {
  statTotal.textContent = bookings.length;
  statRequested.textContent = bookings.filter((b) => b.status === "Requested").length;
  statConfirmed.textContent = bookings.filter((b) => b.status === "Confirmed").length;
  statCompleted.textContent = bookings.filter((b) => b.status === "Completed").length;
}

function renderBookings() {
  const bookings = loadBookings();
  updateStats(bookings);

  const query = searchInput.value.trim().toLowerCase();
  const statusVal = filterStatus.value;
  const serviceVal = filterService.value;

  const filtered = bookings.filter((b) => {
    const matchesQuery =
      !query ||
      b.residentName.toLowerCase().includes(query) ||
      b.unitAddress.toLowerCase().includes(query) ||
      b.serviceType.toLowerCase().includes(query) ||
      b.notes.toLowerCase().includes(query);
    const matchesStatus = statusVal === "All" || b.status === statusVal;
    const matchesService = serviceVal === "All" || b.serviceType === serviceVal;
    return matchesQuery && matchesStatus && matchesService;
  });

  if (filtered.length === 0) {
    bookingsList.innerHTML = `<div class="empty-state">No plumbing bookings match your filters.</div>`;
    return;
  }

  bookingsList.innerHTML = filtered
    .map((b) => {
      return `
        <article class="booking-item" data-id="${escapeHtml(b.id)}">
          <div class="booking-top">
            <div class="booking-title">${escapeHtml(b.serviceType)} — ${escapeHtml(b.unitAddress)}</div>
            <div class="badges">
              <span class="badge badge-urgency">${escapeHtml(b.urgency)}</span>
              <span class="badge ${statusBadgeClass(b.status)}">${escapeHtml(b.status)}</span>
            </div>
          </div>
          ${b.notes ? `<p class="booking-notes">${escapeHtml(b.notes)}</p>` : ""}
          <div class="booking-meta">
            <span>Resident: <strong>${escapeHtml(b.residentName)}</strong></span>
            <span>Phone: ${escapeHtml(b.contactPhone)}</span>
            <span>Date: <strong>${escapeHtml(b.preferredDate)}</strong></span>
            <span>Window: ${escapeHtml(b.timeWindow)}</span>
          </div>
          <div class="booking-actions">
            ${b.status === "Requested" ? `<button class="btn btn-secondary" data-action="confirm">Confirm Booking</button>` : ""}
            ${b.status !== "Completed" ? `<button class="btn btn-secondary" data-action="complete">Mark Completed</button>` : ""}
            ${b.status === "Completed" ? `<button class="btn btn-secondary" data-action="reopen">Reopen</button>` : ""}
            <button class="btn btn-danger" data-action="delete">Cancel</button>
          </div>
        </article>
      `;
    })
    .join("");
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  formError.hidden = true;

  const residentName = form.residentName.value.trim();
  const contactPhone = form.contactPhone.value.trim();
  const unitAddress = form.unitAddress.value.trim();
  const serviceType = form.serviceType.value;
  const urgency = form.urgency.value;
  const preferredDate = form.preferredDate.value;
  const timeWindow = form.timeWindow.value;
  const notes = form.notes.value.trim();

  if (!residentName || !contactPhone || !unitAddress || !preferredDate) {
    formError.textContent = "Please fill in Resident Name, Phone, Unit/Address, and Preferred Date.";
    formError.hidden = false;
    return;
  }

  const bookings = loadBookings();
  bookings.unshift({
    id: `pl-${Date.now()}`,
    residentName,
    contactPhone,
    unitAddress,
    serviceType,
    urgency,
    preferredDate,
    timeWindow,
    notes,
    status: "Requested",
  });

  saveBookings(bookings);
  form.reset();
  renderBookings();
});

bookingsList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const article = btn.closest(".booking-item");
  const id = article?.dataset.id;
  if (!id) return;

  const action = btn.dataset.action;
  let bookings = loadBookings();

  if (action === "delete") {
    bookings = bookings.filter((b) => b.id !== id);
  } else {
    const nextStatus =
      action === "confirm" ? "Confirmed" : action === "complete" ? "Completed" : "Requested";
    bookings = bookings.map((b) => (b.id === id ? { ...b, status: nextStatus } : b));
  }

  saveBookings(bookings);
  renderBookings();
});

searchInput.addEventListener("input", renderBookings);
filterStatus.addEventListener("change", renderBookings);
filterService.addEventListener("change", renderBookings);

renderBookings();
