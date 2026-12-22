
/* ==========================================
   ALL WORK DASHBOARD
   Real JSON data + filters + themes + states
========================================== */

const STATUS_LABELS = {
  todo: "To do",
  in_progress: "In progress",
  client_review: "Client review",
  blocked: "Blocked",
  done: "Done"
};

const PRIORITY_ORDER = {
  urgent: 1,
  high: 2,
  normal: 3,
  low: 4
};

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

const state = {
  today: "",
  items: [],
  people: [],
  clients: [],
  mode: "normal"
};

const elements = {
  rows: document.getElementById("rows"),
  attention: document.getElementById("attention-list"),
  total: document.getElementById("total-count"),
  overdue: document.getElementById("overdue-count"),
  blocked: document.getElementById("blocked-count"),
  today: document.getElementById("today-count"),
  subtitle: document.getElementById("subtitle"),
  results: document.getElementById("results-count"),
  sidebarCount: document.getElementById("sidebar-count"),
  clientLinks: document.getElementById("client-links"),
  clientFilter: document.getElementById("client-filter"),
  statusFilter: document.getElementById("status-filter"),
  priorityFilter: document.getElementById("priority-filter"),
  ownerFilter: document.getElementById("owner-filter"),
  search: document.getElementById("search-input"),
  viewMode: document.getElementById("view-mode"),
  empty: document.getElementById("empty-state"),
  workContainer: document.getElementById("work-container"),
  themeToggle: document.getElementById("theme-toggle")
};

/* ==========================================
   1. HELPER FUNCTIONS
========================================== */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function formatDate(date) {
  if (!date) return "No date";

  const [year, month, day] = date.split("-").map(Number);

  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

function getPerson(initials) {
  return state.people.find(person =>
    person.initials === initials
  );
}

function getOwnerNames(owners) {
  return owners.map(initials => {
    const person = getPerson(initials);
    return person ? person.name : initials;
  });
}

function isOverdue(item) {
  return item.status !== "done" &&
    item.due < state.today;
}

function isDueToday(item) {
  return item.status !== "done" &&
    item.due === state.today;
}

function getDaysLate(item) {
  const due = new Date(`${item.due}T00:00:00Z`);
  const today = new Date(`${state.today}T00:00:00Z`);

  return Math.floor((today - due) / 86400000);
}

/* ==========================================
   2. LOAD REAL JSON DATA
========================================== */

async function loadDashboard() {
  try {
    const [workResponse, peopleResponse] = await Promise.all([
      fetch("./data/work-items.json"),
      fetch("./data/people-and-clients.json")
    ]);

    if (!workResponse.ok || !peopleResponse.ok) {
      throw new Error("Could not load JSON files.");
    }

    const workData = await workResponse.json();
    const peopleData = await peopleResponse.json();

    state.today = workData.today;
    state.items = workData.items;
    state.people = peopleData.people;
    state.clients = peopleData.clients;

    populateFilters();
    renderClientLinks();
    updateDateLabel();
    updateDashboard();

    console.log("Dashboard loaded successfully.");
    console.log("Total jobs:", state.items.length);
    console.log("Reference date:", state.today);

  } catch (error) {
    console.error("Dashboard loading error:", error);

    elements.subtitle.textContent =
      "Unable to load dashboard data. Please check the JSON files and run the project using a local server.";
  }
}

/* ==========================================
   3. POPULATE FILTERS
========================================== */

function populateFilters() {
  state.clients.forEach(client => {
    const option = document.createElement("option");

    option.value = client.name;
    option.textContent = client.name;

    elements.clientFilter.appendChild(option);
  });

  const owners = [...state.people].sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  owners.forEach(person => {
    const option = document.createElement("option");

    option.value = person.initials;
    option.textContent = person.name;

    elements.ownerFilter.appendChild(option);
  });
}

/* ==========================================
   4. CLIENT SIDEBAR
========================================== */

function renderClientLinks() {
  elements.clientLinks.innerHTML = state.clients.map((client, index) => `
    <div class="client-link" data-client="${escapeHTML(client.name)}">
      <span class="client-dot"
        style="background:${["#8b7cf6", "#46a5d8", "#e99b69", "#56b99a", "#d47c9c"][index % 5]}">
      </span>
      <span>${escapeHTML(client.name)}</span>
    </div>
  `).join("");

  document.querySelectorAll(".client-link").forEach(link => {
    link.addEventListener("click", () => {
      elements.clientFilter.value = link.dataset.client;
      updateDashboard();

      document.querySelector(".work-section").scrollIntoView({
        behavior: "smooth"
      });
    });
  });
}

/* ==========================================
   5. DATE LABEL
========================================== */

function updateDateLabel() {
  elements.todayLabel = document.getElementById("today-label");

  const date = new Date(`${state.today}T00:00:00`);

  elements.todayLabel.textContent = date.toLocaleDateString(
    "en-US",
    {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric"
    }
  );
}

/* ==========================================
   6. OVERLOADED TEST DATA
========================================== */

function getDisplayItems() {
  if (state.mode === "empty") {
    return [];
  }

  if (state.mode === "overloaded") {
    return Array.from({ length: 5 }, (_, copyIndex) =>
      state.items.map(item => ({
        ...item,
        id: copyIndex === 0
          ? item.id
          : `${item.id}-${copyIndex + 1}`,
        owners: [...item.owners]
      }))
    ).flat();
  }

  return state.items;
}

/* ==========================================
   7. FILTER DATA
========================================== */

function getFilteredItems() {
  const items = getDisplayItems();

  const search = elements.search.value
    .trim()
    .toLowerCase();

  const client = elements.clientFilter.value;
  const status = elements.statusFilter.value;
  const priority = elements.priorityFilter.value;
  const owner = elements.ownerFilter.value;

  return items.filter(item => {
    const matchesSearch = [
      item.id,
      item.title,
      item.client,
      item.brand,
      item.type
    ].some(value =>
      String(value).toLowerCase().includes(search)
    );

    const matchesClient =
      !client || item.client === client;

    const matchesStatus =
      !status || item.status === status;

    const matchesPriority =
      !priority || item.priority === priority;

    const matchesOwner =
      !owner || item.owners.includes(owner);

    return matchesSearch &&
      matchesClient &&
      matchesStatus &&
      matchesPriority &&
      matchesOwner;
  });
}

/* ==========================================
   8. SORT BY URGENCY
========================================== */

function sortItems(items) {
  return [...items].sort((a, b) => {
    const urgencyA = isOverdue(a) ? 0 :
      a.status === "blocked" ? 1 :
        a.priority === "urgent" && a.status !== "done" ? 2 : 3;

    const urgencyB = isOverdue(b) ? 0 :
      b.status === "blocked" ? 1 :
        b.priority === "urgent" && b.status !== "done" ? 2 : 3;

    if (urgencyA !== urgencyB) {
      return urgencyA - urgencyB;
    }

    if (PRIORITY_ORDER[a.priority] !== PRIORITY_ORDER[b.priority]) {
      return PRIORITY_ORDER[a.priority] -
        PRIORITY_ORDER[b.priority];
    }

    return a.due.localeCompare(b.due);
  });
}

/* ==========================================
   9. RENDER TABLE ROWS
========================================== */

function renderRow(item) {
  const owners = getOwnerNames(item.owners);

  const ownerHTML = item.owners.map((initials, index) => `
    <div class="owner-cell">
      <span class="owner-avatar">
        ${escapeHTML(initials)}
      </span>
      <span>${escapeHTML(owners[index])}</span>
    </div>
  `).join("");

  const overdue = isOverdue(item);
  const dueToday = isDueToday(item);

  const dueClass = overdue
    ? "overdue"
    : dueToday ? "today" : "";

  const dueLabel = overdue
    ? `Overdue · ${getDaysLate(item)}d`
    : dueToday ? "Due today" : formatDate(item.due);

  return `
    <tr>
      <td>
        <span class="work-title">${escapeHTML(item.title)}</span>
        <span class="work-id">${escapeHTML(item.id)} · ${escapeHTML(item.type)}</span>
      </td>

      <td>${escapeHTML(item.client)}</td>

      <td>
        <span class="status-tag ${escapeHTML(item.status)}">
          ${escapeHTML(STATUS_LABELS[item.status] || item.status)}
        </span>
      </td>

      <td>
        <span class="priority-tag ${escapeHTML(item.priority)}">
          ${escapeHTML(item.priority)}
        </span>
      </td>

      <td>
        <div class="owner-list">
          ${ownerHTML}
        </div>
      </td>

      <td>
        <span class="due-date ${dueClass}">
          ${escapeHTML(dueLabel)}
        </span>
      </td>
    </tr>
  `;
}

/* ==========================================
   10. ATTENTION SECTION
========================================== */

function renderAttention(items) {
  const attentionItems = sortItems(items.filter(item =>
    item.status !== "done" &&
    (
      isOverdue(item) ||
      item.status === "blocked" ||
      (item.priority === "urgent" && isDueToday(item))
    )
  )).slice(0, 6);

  if (attentionItems.length === 0) {
    elements.attention.innerHTML = `
      <div class="attention-item">
        <div class="attention-bar" style="background:var(--green)"></div>
        <div class="attention-details">
          <strong>Everything looks clear</strong>
          <span>No overdue or blocked work in the current view.</span>
        </div>
        <span class="attention-label" style="background:var(--green-bg);color:var(--green)">
          All clear
        </span>
      </div>
    `;
    return;
  }

  elements.attention.innerHTML = attentionItems.map(item => {
    const blocked = item.status === "blocked";
    const overdue = isOverdue(item);

    const label = blocked
      ? "Blocked"
      : overdue
        ? `${getDaysLate(item)} days late`
        : "Urgent · Today";

    const ownerNames = getOwnerNames(item.owners).join(", ");

    return `
      <div class="attention-item">
        <div class="attention-bar ${blocked ? "blocked" : ""}"></div>

        <div class="attention-details">
          <strong>${escapeHTML(item.title)}</strong>
          <span>
            ${escapeHTML(item.client)} ·
            ${escapeHTML(ownerNames)}
          </span>
        </div>

        <span class="attention-label ${blocked ? "blocked" : ""}">
          ${escapeHTML(label)}
        </span>
      </div>
    `;
  }).join("");
}

/* ==========================================
   11. UPDATE SUMMARY CARDS
========================================== */

function updateStats(items) {
  const overdueCount = items.filter(isOverdue).length;

  const blockedCount = items.filter(item =>
    item.status === "blocked"
  ).length;

  const todayCount = items.filter(isDueToday).length;

  elements.total.textContent = items.length;
  elements.overdue.textContent = overdueCount;
  elements.blocked.textContent = blockedCount;
  elements.today.textContent = todayCount;

  elements.sidebarCount.textContent = items.length;
}

/* ==========================================
   12. MAIN DASHBOARD RENDER
========================================== */

function updateDashboard() {
  const filteredItems = getFilteredItems();
  const sortedItems = sortItems(filteredItems);

  updateStats(getDisplayItems());

  elements.subtitle.textContent =
    `${getDisplayItems().length} work items across ${state.clients.length} clients`;

  elements.results.textContent =
    `Showing ${filteredItems.length} of ${getDisplayItems().length} work items`;

  const hasItems = sortedItems.length > 0;

  elements.workContainer.hidden = !hasItems;
  elements.empty.hidden = hasItems;

  if (hasItems) {
    elements.rows.innerHTML = sortedItems
      .map(renderRow)
      .join("");
  } else {
    elements.rows.innerHTML = "";
  }

  renderAttention(getDisplayItems());
}

/* ==========================================
   13. FILTER EVENT LISTENERS
========================================== */

[
  elements.search,
  elements.clientFilter,
  elements.statusFilter,
  elements.priorityFilter,
  elements.ownerFilter
].forEach(element => {
  element.addEventListener(
    element === elements.search ? "input" : "change",
    updateDashboard
  );
});

/* ==========================================
   14. RESET FILTERS
========================================== */

function resetFilters() {
  elements.search.value = "";
  elements.clientFilter.value = "";
  elements.statusFilter.value = "";
  elements.priorityFilter.value = "";
  elements.ownerFilter.value = "";

  updateDashboard();
}

document.getElementById("reset-filters")
  .addEventListener("click", resetFilters);

document.getElementById("empty-reset")
  .addEventListener("click", resetFilters);

/* ==========================================
   15. THREE VIEW MODES
========================================== */

elements.viewMode.addEventListener("change", event => {
  state.mode = event.target.value;

  resetFilters();
});

/* ==========================================
   16. DARK / LIGHT THEME
========================================== */

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;

  elements.themeToggle.textContent =
    theme === "dark" ? "☀" : "☾";

  localStorage.setItem("dashboard-theme", theme);
}

const savedTheme = localStorage.getItem("dashboard-theme");

applyTheme(savedTheme || "light");

elements.themeToggle.addEventListener("click", () => {
  const currentTheme =
    document.documentElement.dataset.theme;

  applyTheme(currentTheme === "dark" ? "light" : "dark");
});

/* ==========================================
   17. INITIALIZE APPLICATION
========================================== */

loadDashboard();
