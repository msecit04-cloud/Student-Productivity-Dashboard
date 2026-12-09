/* ===========================================================
   StudyFlow – Student Productivity Dashboard
   Plain JavaScript + Browser Local Storage (no backend)
   =========================================================== */

(function () {
  "use strict";

  /* ---------- 1. CONSTANTS & STATE ---------- */
  var STORAGE_KEY = "studyflow_tasks_v1";
  var SEEDED_KEY = "studyflow_seeded_v1";

  var tasks = [];
  var currentView = "dashboard"; // dashboard | all | pending | completed | add
  var pendingDeleteId = null;

  var TIPS = [
    "Small steps every day beat last-minute rushes.",
    "Tackle your High priority tasks first.",
    "Break big assignments into smaller tasks.",
    "Check your deadlines every morning.",
    "A finished task is a weight off your mind."
  ];

  var VIEW_INFO = {
    dashboard: { title: "Dashboard", sub: "Welcome back! Here is your productivity overview." },
    all: { title: "All Tasks", sub: "Every task in one place." },
    pending: { title: "Pending Tasks", sub: "Things that still need your attention." },
    completed: { title: "Completed Tasks", sub: "Great job! Here is what you have finished." },
    add: { title: "Add New Task", sub: "Capture a new assignment, exam or personal task." }
  };

  /* ---------- 2. HELPERS ---------- */
  function $(id) { return document.getElementById(id); }

  function pad(n) { return n < 10 ? "0" + n : "" + n; }

  // Today's date as YYYY-MM-DD in the user's local time zone
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  // Add (or subtract) days from today, returns YYYY-MM-DD
  function offsetDate(days) {
    var d = new Date();
    d.setDate(d.getDate() + days);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  // Whole days from today to the given YYYY-MM-DD (negative = past)
  function daysUntil(dateStr) {
    var p = dateStr.split("-");
    var due = new Date(+p[0], +p[1] - 1, +p[2]);
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((due - today) / 86400000);
  }

  function formatDate(dateStr) {
    var p = dateStr.split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  function uid() {
    return "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // Escape text so user input can never break the page (prevents HTML injection)
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function isOverdue(task) {
    return task.status === "Pending" && daysUntil(task.dueDate) < 0;
  }

  /* ---------- 3. LOCAL STORAGE ---------- */
  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
      showToast("Could not save – browser storage is full or blocked.");
    }
  }

  function loadTasks() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      tasks = Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      tasks = [];
    }
  }

  // Demo tasks are added only the very first time the app is opened
  function seedSampleTasks() {
    var seeded = false;
    try { seeded = localStorage.getItem(SEEDED_KEY) === "yes"; } catch (e) {}
    if (seeded || tasks.length > 0) return;

    var now = Date.now();
    tasks = [
      { id: uid(), title: "Submit DBMS assignment", description: "ER diagram and SQL queries for the library system.", category: "Academic", dueDate: offsetDate(-2), priority: "High", status: "Pending", createdAt: now - 6 },
      { id: uid(), title: "Prepare for Data Structures exam", description: "Revise trees, graphs and sorting algorithms.", category: "Academic", dueDate: offsetDate(3), priority: "High", status: "Pending", createdAt: now - 5 },
      { id: uid(), title: "Complete Vercel deployment lab", description: "Deploy the dashboard project and share the live link.", category: "Academic", dueDate: offsetDate(5), priority: "Medium", status: "Pending", createdAt: now - 4 },
      { id: uid(), title: "Pay hostel fees", description: "Last date to avoid the late fine.", category: "Personal", dueDate: offsetDate(1), priority: "High", status: "Pending", createdAt: now - 3 },
      { id: uid(), title: "Buy birthday gift for Ravi", description: "", category: "Personal", dueDate: offsetDate(7), priority: "Low", status: "Pending", createdAt: now - 2 },
      { id: uid(), title: "Finish Maths worksheet", description: "Unit 4 problems 1 to 20.", category: "Academic", dueDate: offsetDate(-4), priority: "Medium", status: "Completed", createdAt: now - 1 }
    ];
    saveTasks();
    try { localStorage.setItem(SEEDED_KEY, "yes"); } catch (e) {}
  }

  /* ---------- 4. TASK OPERATIONS (CRUD) ---------- */
  function addTask(data) {
    var task = {
      id: uid(),
      title: data.title.trim(),
      description: (data.description || "").trim(),
      category: data.category,
      dueDate: data.dueDate,
      priority: data.priority,
      status: data.status,
      createdAt: Date.now()
    };
    tasks.push(task);
    saveTasks();
    return task;
  }

  function updateTask(id, data) {
    for (var i = 0; i < tasks.length; i++) {
      if (tasks[i].id === id) {
        tasks[i].title = data.title.trim();
        tasks[i].description = (data.description || "").trim();
        tasks[i].category = data.category;
        tasks[i].dueDate = data.dueDate;
        tasks[i].priority = data.priority;
        tasks[i].status = data.status;
        saveTasks();
        return true;
      }
    }
    return false;
  }

  function deleteTask(id) {
    var before = tasks.length;
    tasks = tasks.filter(function (t) { return t.id !== id; });
    saveTasks();
    return tasks.length < before;
  }

  function toggleTask(id) {
    for (var i = 0; i < tasks.length; i++) {
      if (tasks[i].id === id) {
        tasks[i].status = tasks[i].status === "Completed" ? "Pending" : "Completed";
        saveTasks();
        return tasks[i].status;
      }
    }
    return null;
  }

  function getTask(id) {
    for (var i = 0; i < tasks.length; i++) if (tasks[i].id === id) return tasks[i];
    return null;
  }

  /* ---------- 5. STATISTICS ---------- */
  function computeStats() {
    var total = tasks.length;
    var completed = tasks.filter(function (t) { return t.status === "Completed"; }).length;
    var pending = total - completed;
    var overdue = tasks.filter(isOverdue).length;
    var percent = total === 0 ? 0 : Math.round((completed / total) * 100);
    var academic = tasks.filter(function (t) { return t.category === "Academic"; }).length;
    var personal = tasks.filter(function (t) { return t.category === "Personal"; }).length;
    var highPending = tasks.filter(function (t) { return t.status === "Pending" && t.priority === "High"; }).length;
    return { total: total, completed: completed, pending: pending, overdue: overdue, percent: percent, academic: academic, personal: personal, highPending: highPending };
  }

  /* ---------- 6. FILTER / SORT ---------- */
  var PRIORITY_RANK = { High: 0, Medium: 1, Low: 2 };

  function getFilteredTasks(view) {
    var q = $("searchInput").value.trim().toLowerCase();
    var cat = $("filterCategory").value;
    var pri = $("filterPriority").value;
    var sort = $("sortBy").value;

    var list = tasks.filter(function (t) {
      if (view === "pending" && t.status !== "Pending") return false;
      if (view === "completed" && t.status !== "Completed") return false;
      if (q && t.title.toLowerCase().indexOf(q) === -1) return false;
      if (cat !== "all" && t.category !== cat) return false;
      if (pri !== "all" && t.priority !== pri) return false;
      return true;
    });

    list.sort(function (a, b) {
      if (sort === "priority") {
        return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.dueDate.localeCompare(b.dueDate);
      }
      if (sort === "newest") return b.createdAt - a.createdAt;
      return a.dueDate.localeCompare(b.dueDate); // due date (default)
    });
    return list;
  }

  /* ---------- 7. RENDERING ---------- */
  var ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  var ICON_EDIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
  var ICON_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>';
  var ICON_CAL = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
  var ICON_EMPTY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>';

  function dueLabel(task) {
    var d = daysUntil(task.dueDate);
    var text = formatDate(task.dueDate);
    var cls = "due";
    var extra = "";
    if (task.status === "Pending") {
      if (d < 0) { cls += " overdue-text"; extra = " · Overdue by " + Math.abs(d) + (Math.abs(d) === 1 ? " day" : " days"); }
      else if (d === 0) { cls += " soon-text"; extra = " · Due today"; }
      else if (d === 1) { cls += " soon-text"; extra = " · Due tomorrow"; }
      else if (d <= 3) { cls += " soon-text"; extra = " · In " + d + " days"; }
    }
    return '<span class="' + cls + '">' + ICON_CAL + esc(text + extra) + "</span>";
  }

  function taskHTML(t) {
    var done = t.status === "Completed";
    var overdue = isOverdue(t);
    var cls = "task p-" + t.priority + (done ? " done" : "") + (overdue ? " overdue" : "");
    return (
      '<div class="' + cls + '" data-id="' + esc(t.id) + '">' +
        '<button class="check" data-action="toggle" title="' + (done ? "Mark as pending" : "Mark as completed") + '" aria-label="Toggle status">' + ICON_CHECK + "</button>" +
        '<div class="task-body">' +
          '<div class="task-title">' + esc(t.title) + "</div>" +
          (t.description ? '<div class="task-desc">' + esc(t.description) + "</div>" : "") +
          '<div class="tags">' +
            '<span class="tag ' + t.category.toLowerCase() + '">' + esc(t.category) + "</span>" +
            '<span class="tag ' + t.priority + '">' + esc(t.priority) + " priority</span>" +
            '<span class="tag ' + (done ? "status-done" : "status-pending") + '">' + esc(t.status) + "</span>" +
            dueLabel(t) +
          "</div>" +
        "</div>" +
        '<div class="task-actions">' +
          '<button class="icon-btn" data-action="edit" title="Edit task" aria-label="Edit task">' + ICON_EDIT + "</button>" +
          '<button class="icon-btn del" data-action="delete" title="Delete task" aria-label="Delete task">' + ICON_TRASH + "</button>" +
        "</div>" +
      "</div>"
    );
  }

  function emptyHTML(title, msg) {
    return '<div class="empty">' + ICON_EMPTY + "<h3>" + esc(title) + "</h3><p>" + esc(msg) + "</p></div>";
  }

  function renderStats() {
    var s = computeStats();
    $("statTotal").textContent = s.total;
    $("statPending").textContent = s.pending;
    $("statCompleted").textContent = s.completed;
    $("statOverdue").textContent = s.overdue;
    $("percentText").textContent = s.percent + "%";
    $("progressFill").style.width = s.percent + "%";
    $("catAcademic").textContent = s.academic;
    $("catPersonal").textContent = s.personal;
    $("highPending").textContent = s.highPending;
    $("badgeAll").textContent = s.total;
    $("badgePending").textContent = s.pending;
    $("badgeCompleted").textContent = s.completed;

    var note;
    if (s.total === 0) note = "Add some tasks to get started.";
    else if (s.percent === 100) note = "Amazing! Every task is completed. 🎉";
    else if (s.overdue > 0) note = s.completed + " of " + s.total + " done – " + s.overdue + " overdue, catch up soon!";
    else note = s.completed + " of " + s.total + " tasks completed. Keep going!";
    $("progressNote").textContent = note;
  }

  function renderUpcoming() {
    var upcoming = tasks.filter(function (t) {
      return t.status === "Pending" && daysUntil(t.dueDate) >= 0;
    }).sort(function (a, b) { return a.dueDate.localeCompare(b.dueDate); }).slice(0, 5);

    var ul = $("upcomingList");
    if (upcoming.length === 0) {
      ul.innerHTML = '<li class="muted" style="padding:14px 4px">No upcoming deadlines. Enjoy the free time!</li>';
      return;
    }
    ul.innerHTML = upcoming.map(function (t) {
      var p = t.dueDate.split("-");
      var d = new Date(+p[0], +p[1] - 1, +p[2]);
      var month = d.toLocaleDateString("en-IN", { month: "short" });
      var n = daysUntil(t.dueDate);
      var when = n === 0 ? "Due today" : n === 1 ? "Due tomorrow" : "In " + n + " days";
      return '<li class="upcoming-item"><div class="up-date"><b>' + d.getDate() + "</b><span>" + month + "</span></div>" +
        '<div class="up-info"><strong>' + esc(t.title) + "</strong><small>" + esc(t.category) + " · " + esc(t.priority) + " · " + when + "</small></div></li>";
    }).join("");
  }

  function renderRecent() {
    var recent = tasks.slice().sort(function (a, b) { return b.createdAt - a.createdAt; }).slice(0, 4);
    $("recentList").innerHTML = recent.length
      ? recent.map(taskHTML).join("")
      : emptyHTML("No tasks yet", "Click “New Task” to add your first one.");
  }

  function renderList() {
    var list = getFilteredTasks(currentView);
    var box = $("taskList");
    if (list.length === 0) {
      var msg = tasks.length === 0 ? "Click “New Task” to add your first task." : "Try changing your search or filters.";
      box.innerHTML = emptyHTML("No tasks found", msg);
    } else {
      box.innerHTML = list.map(taskHTML).join("");
    }
  }

  function render() {
    renderStats();
    if (currentView === "dashboard") { renderUpcoming(); renderRecent(); }
    else if (currentView === "add") { /* form only */ }
    else { renderList(); }
  }

  /* ---------- 8. NAVIGATION ---------- */
  function showView(view, keepForm) {
    currentView = view;

    document.querySelectorAll(".nav-item").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-view") === view);
    });

    $("view-dashboard").classList.toggle("active", view === "dashboard");
    $("view-list").classList.toggle("active", view === "all" || view === "pending" || view === "completed");
    $("view-add").classList.toggle("active", view === "add");

    var info = VIEW_INFO[view];
    $("pageTitle").textContent = info.title;
    $("pageSubtitle").textContent = info.sub;

    if (view === "add" && !keepForm) resetForm();

    closeSidebar();
    render();
    window.scrollTo({ top: 0 });
  }

  function openSidebar() { $("sidebar").classList.add("open"); $("overlay").classList.add("show"); }
  function closeSidebar() { $("sidebar").classList.remove("open"); $("overlay").classList.remove("show"); }

  /* ---------- 9. FORM ---------- */
  function resetForm() {
    $("taskForm").reset();
    $("taskId").value = "";
    $("category").value = "Academic";
    $("priority").value = "Medium";
    $("status").value = "Pending";
    $("dueDate").value = todayStr();
    $("formTitle").textContent = "Add New Task";
    $("saveBtn").textContent = "Save Task";
    clearErrors();
    VIEW_INFO.add.title = "Add New Task";
    VIEW_INFO.add.sub = "Capture a new assignment, exam or personal task.";
  }

  function clearErrors() {
    $("titleError").textContent = "";
    $("dateError").textContent = "";
    $("title").parentElement.classList.remove("invalid");
    $("dueDate").parentElement.classList.remove("invalid");
  }

  function startEdit(id) {
    var t = getTask(id);
    if (!t) return;
    VIEW_INFO.add.title = "Edit Task";
    VIEW_INFO.add.sub = "Update the details of your task.";
    showView("add", true);
    $("taskId").value = t.id;
    $("title").value = t.title;
    $("description").value = t.description;
    $("category").value = t.category;
    $("dueDate").value = t.dueDate;
    $("priority").value = t.priority;
    $("status").value = t.status;
    $("formTitle").textContent = "Edit Task";
    $("saveBtn").textContent = "Update Task";
    clearErrors();
    $("title").focus();
  }

  function validateForm() {
    clearErrors();
    var ok = true;
    if ($("title").value.trim() === "") {
      $("titleError").textContent = "Please enter a task title.";
      $("title").parentElement.classList.add("invalid");
      ok = false;
    }
    if ($("dueDate").value === "") {
      $("dateError").textContent = "Please choose a due date.";
      $("dueDate").parentElement.classList.add("invalid");
      ok = false;
    }
    return ok;
  }

  function onSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    var data = {
      title: $("title").value,
      description: $("description").value,
      category: $("category").value,
      dueDate: $("dueDate").value,
      priority: $("priority").value,
      status: $("status").value
    };

    var id = $("taskId").value;
    if (id) {
      updateTask(id, data);
      showToast("Task updated successfully.");
      showView("all");
    } else {
      addTask(data);
      showToast("Task added successfully.");
      showView("all");
    }
  }

  /* ---------- 10. DELETE MODAL & TOAST ---------- */
  function askDelete(id) {
    var t = getTask(id);
    if (!t) return;
    pendingDeleteId = id;
    $("deleteText").textContent = "“" + t.title + "” will be removed permanently.";
    $("deleteModal").classList.add("show");
    $("deleteModal").setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    $("deleteModal").classList.remove("show");
    $("deleteModal").setAttribute("aria-hidden", "true");
    pendingDeleteId = null;
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }

  /* ---------- 11. EVENTS ---------- */
  function handleTaskClick(e) {
    var btn = e.target.closest("[data-action]");
    if (!btn) return;
    var card = btn.closest(".task");
    if (!card) return;
    var id = card.getAttribute("data-id");
    var action = btn.getAttribute("data-action");

    if (action === "toggle") {
      var status = toggleTask(id);
      showToast(status === "Completed" ? "Task marked as completed." : "Task moved back to pending.");
      render();
    } else if (action === "edit") {
      startEdit(id);
    } else if (action === "delete") {
      askDelete(id);
    }
  }

  function init() {
    loadTasks();
    seedSampleTasks();

    $("todayChip").textContent = new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    $("sidebarTip").textContent = TIPS[new Date().getDate() % TIPS.length];

    // Sidebar + link buttons that switch views
    document.querySelectorAll("[data-view]").forEach(function (b) {
      b.addEventListener("click", function () { showView(b.getAttribute("data-view")); });
    });
    $("quickAddBtn").addEventListener("click", function () { showView("add"); });
    $("menuBtn").addEventListener("click", openSidebar);
    $("overlay").addEventListener("click", closeSidebar);

    // Task buttons (event delegation works for dynamically created tasks)
    $("recentList").addEventListener("click", handleTaskClick);
    $("taskList").addEventListener("click", handleTaskClick);

    // Filters
    ["searchInput"].forEach(function (id) { $(id).addEventListener("input", renderList); });
    ["filterCategory", "filterPriority", "sortBy"].forEach(function (id) { $(id).addEventListener("change", renderList); });
    $("clearFilters").addEventListener("click", function () {
      $("searchInput").value = "";
      $("filterCategory").value = "all";
      $("filterPriority").value = "all";
      $("sortBy").value = "due";
      renderList();
    });

    // Form
    $("taskForm").addEventListener("submit", onSubmit);
    $("cancelBtn").addEventListener("click", function () { showView("all"); });

    // Delete modal
    $("deleteCancel").addEventListener("click", closeModal);
    $("deleteConfirm").addEventListener("click", function () {
      if (pendingDeleteId) {
        deleteTask(pendingDeleteId);
        showToast("Task deleted.");
      }
      closeModal();
      render();
    });
    $("deleteModal").addEventListener("click", function (e) { if (e.target === this) closeModal(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });

    // Keep tasks in sync if the site is open in two tabs
    window.addEventListener("storage", function (e) {
      if (e.key === STORAGE_KEY) { loadTasks(); render(); }
    });

    resetForm();
    showView("dashboard");

    // Expose the core functions for testing in the browser console
    window.StudyFlow = {
      addTask: addTask, updateTask: updateTask, deleteTask: deleteTask,
      toggleTask: toggleTask, computeStats: computeStats,
      getTasks: function () { return tasks; }
    };
  }

  document.addEventListener("DOMContentLoaded", init);
})();
