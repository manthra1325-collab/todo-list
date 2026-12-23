/* ==========================================================================
   To-Do List — Vanilla JavaScript
   State shape: every task in `tasks` is { id, text, done }.
   Persistence: saved to localStorage with JSON.stringify / loaded with
   JSON.parse inside try/catch so corrupted or blocked storage never crashes.
   Safety: all user-entered text is displayed with textContent (never innerHTML).
   ========================================================================== */

// Key used inside localStorage so this app stays isolated from other pages
const STORAGE_KEY = "manthra_todo_tasks_v1";

// Single source of truth for all tasks: array of { id, text, done }
let tasks = [];

// Current view filter: "all" | "active" | "done"
let currentFilter = "all";

// Grab DOM elements once at startup
const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const inputError = document.getElementById("input-error");
const storageNotice = document.getElementById("storage-notice");
const tasksCounter = document.getElementById("tasks-counter");
const filterButtons = document.querySelectorAll(".filter-btn");
const taskList = document.getElementById("task-list");
const emptyMessage = document.getElementById("empty-message");
const clearCompletedBtn = document.getElementById("clear-completed");

/* ---------- Helper: Show / Clear Inline Messages ---------- */

function showInputError(message) {
  inputError.textContent = message;
  inputError.hidden = false;
  taskInput.setAttribute("aria-invalid", "true");
}

function clearInputError() {
  inputError.textContent = "";
  inputError.hidden = true;
  taskInput.removeAttribute("aria-invalid");
}

function showStorageNotice(message) {
  storageNotice.textContent = message;
  storageNotice.hidden = false;
}

function createId() {
  // Use crypto.randomUUID when available; fallback to timestamp + random suffix
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
}

/* ---------- Storage: save() & load() ---------- */

/**
 * Save the current `tasks` array to localStorage as a JSON string.
 * Wrapped in try/catch so disabled storage or quota limits never break the app.
 */
function save() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (err) {
    showStorageNotice("Browser storage is unavailable. Changes will stay only for this session.");
  }
}

/**
 * Load tasks from localStorage at startup.
 * Safely handles missing data, corrupted JSON, non-array values,
 * malformed task entries, or completely unavailable localStorage.
 */
function load() {
  let raw = null;

  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch (err) {
    tasks = [];
    showStorageNotice("Browser storage is unavailable. Starting with an empty list.");
    return;
  }

  // Nothing saved yet (e.g. first visit or private window)
  if (raw === null) {
    tasks = [];
    return;
  }

  try {
    const parsed = JSON.parse(raw);

    // Reject non-array values (e.g. "{}", "42", "hello")
    if (!Array.isArray(parsed)) {
      tasks = [];
      showStorageNotice("Saved task data looked invalid, so the list was reset.");
      return;
    }

    // Keep only valid task objects and normalize to { id, text, done }
    const cleaned = [];
    for (const item of parsed) {
      if (
        item &&
        typeof item === "object" &&
        typeof item.text === "string" &&
        item.text.trim().length > 0
      ) {
        cleaned.push({
          id: typeof item.id === "string" && item.id.trim().length > 0 ? item.id : createId(),
          text: item.text.trim(),
          done: Boolean(item.done),
        });
      }
    }

    tasks = cleaned;

    // Notify gently if any corrupted entries had to be skipped
    if (cleaned.length !== parsed.length) {
      showStorageNotice("Some corrupted entries in saved data were skipped.");
    }
  } catch (err) {
    // JSON.parse failed (e.g. broken JSON string)
    tasks = [];
    showStorageNotice("Saved task data was corrupted, so the list was reset.");
  }
}

/* ---------- Rendering ---------- */

/**
 * Return the subset of tasks that matches the active filter.
 */
function getVisibleTasks() {
  if (currentFilter === "active") {
    return tasks.filter((task) => !task.done);
  }
  if (currentFilter === "done") {
    return tasks.filter((task) => task.done);
  }
  return tasks;
}

/**
 * Rebuild the entire task list UI, counter, filter states, empty message,
 * and Clear completed button strictly from the `tasks` array.
 */
function render() {
  // Always compute counters from the full `tasks` array
  const activeCount = tasks.filter((task) => !task.done).length;
  const doneCount = tasks.length - activeCount;

  tasksCounter.textContent =
    activeCount === 1 ? "1 task left" : activeCount + " tasks left";

  // Sync active filter button styling and ARIA state
  for (const btn of filterButtons) {
    const isSelected = btn.dataset.filter === currentFilter;
    btn.classList.toggle("is-active", isSelected);
    btn.setAttribute("aria-pressed", String(isSelected));
  }

  // Enable "Clear completed" only when at least one task is done
  clearCompletedBtn.disabled = doneCount === 0;

  // Determine which tasks belong in the current view
  const visibleTasks = getVisibleTasks();

  // Clear existing list items without using innerHTML
  taskList.replaceChildren();

  // Show a helpful empty-state message when nothing matches
  if (visibleTasks.length === 0) {
    if (tasks.length === 0) {
      emptyMessage.textContent = "No tasks yet. Add your first task above!";
    } else if (currentFilter === "active") {
      emptyMessage.textContent = "No active tasks left — nice work!";
    } else {
      emptyMessage.textContent = "No completed tasks yet.";
    }
    emptyMessage.hidden = false;
    return;
  }

  emptyMessage.hidden = true;

  // Build each <li> using safe DOM APIs and textContent
  const fragment = document.createDocumentFragment();

  for (const task of visibleTasks) {
    const li = document.createElement("li");
    li.className = task.done ? "task-item is-done" : "task-item";
    li.dataset.id = task.id;

    // Complete / Undo toggle button
    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "toggle-btn";
    toggleBtn.dataset.action = "toggle";
    toggleBtn.setAttribute("aria-pressed", String(task.done));
    toggleBtn.setAttribute(
      "aria-label",
      task.done
        ? "Mark \"" + task.text + "\" as active"
        : "Mark \"" + task.text + "\" as done"
    );

    const circle = document.createElement("span");
    circle.className = "toggle-circle";
    circle.setAttribute("aria-hidden", "true");
    circle.textContent = task.done ? "\u2713" : "";
    toggleBtn.appendChild(circle);

    // Task text (textContent prevents any HTML/script injection)
    const textSpan = document.createElement("span");
    textSpan.className = "task-text";
    textSpan.textContent = task.text;

    // Delete button
    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "delete-btn";
    deleteBtn.dataset.action = "delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.setAttribute("aria-label", "Delete \"" + task.text + "\"");

    li.appendChild(toggleBtn);
    li.appendChild(textSpan);
    li.appendChild(deleteBtn);
    fragment.appendChild(li);
  }

  taskList.appendChild(fragment);
}

/* ---------- Event Handlers ---------- */

// Add task on form submit (handles both Add button click and Enter key)
taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const trimmedText = taskInput.value.trim();

  if (trimmedText.length === 0) {
    showInputError("Please enter a task before adding.");
    taskInput.focus();
    return;
  }

  clearInputError();

  tasks.push({
    id: createId(),
    text: trimmedText,
    done: false,
  });

  taskInput.value = "";
  save();
  render();
  taskInput.focus();
});

// Clear the validation error as soon as the user starts typing again
taskInput.addEventListener("input", () => {
  if (!inputError.hidden && taskInput.value.trim().length > 0) {
    clearInputError();
  }
});

// One delegated click listener on the <ul> handles complete/undo and delete
taskList.addEventListener("click", (event) => {
  const actionBtn = event.target.closest("button[data-action]");
  if (!actionBtn || !taskList.contains(actionBtn)) {
    return;
  }

  const listItem = actionBtn.closest("li[data-id]");
  if (!listItem) {
    return;
  }

  const taskId = listItem.dataset.id;
  const action = actionBtn.dataset.action;

  if (action === "toggle") {
    const task = tasks.find((item) => item.id === taskId);
    if (task) {
      task.done = !task.done;
      save();
      render();
    }
  } else if (action === "delete") {
    tasks = tasks.filter((item) => item.id !== taskId);
    save();
    render();
  }
});

// Filter buttons: All, Active, Done
for (const btn of filterButtons) {
  btn.addEventListener("click", () => {
    currentFilter = btn.dataset.filter;
    render();
  });
}

// Remove every completed task in one click
clearCompletedBtn.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.done);
  save();
  render();
});

/* ---------- Start-up ---------- */
load();
render();
