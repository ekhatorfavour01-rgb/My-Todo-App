// ==========================================================================
// STORAGE LAYER  (js/storage.js)
// What it does: this is the ONLY file that is allowed to touch localStorage.
// When and why: every other file asks this one to "get", "create", "update"
// or "delete" tasks. It never knows HOW they are saved. Later, for the
// backend version, you replace ONLY this file with api.js that talks to a
// server, keep the same function names, and the rest of the app still works.
// ==========================================================================

window.Doable = window.Doable || {};

Doable.storage = (() => {

  // ------------------------------------------------------------------------
  // STORAGE KEYS
  // What: the names under which data is kept in the browser.
  // Why: one place to change a name, and the "doable." prefix stops clashes
  // with other apps on the same website address.
  // ------------------------------------------------------------------------
  const TASKS_KEY = 'doable.tasks';
  const THEME_KEY = 'doable.theme';


  // ------------------------------------------------------------------------
  // SAFE READ AND WRITE
  // What: small helpers that never crash the app.
  // When: use them for every read and write. localStorage can be blocked
  // (private windows), full, or hold broken text that JSON.parse refuses.
  // ------------------------------------------------------------------------
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      return fallback; // broken or blocked: act as if nothing was saved
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      throw new Error('Could not save your tasks. Your browser storage may be full or blocked.');
    }
  }


  // ------------------------------------------------------------------------
  // UNIQUE IDS
  // What: gives every task its own id.
  // Why: the id (not the position in the list) is how we find a task again.
  // MongoDB will give ids like this in the backend version.
  // ------------------------------------------------------------------------
  function makeId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }


  // ------------------------------------------------------------------------
  // TASK FUNCTIONS  (CRUD = Create, Read, Update, Delete)
  // What: the four things the app can do with tasks.
  // Why async: a server answers slowly, so these functions already "wait"
  // (async/await). Code that calls them is written the same way for both
  // versions.
  // ------------------------------------------------------------------------
  async function getTasks() {
    const tasks = readJSON(TASKS_KEY, []);
    return Array.isArray(tasks) ? tasks : [];
  }

  async function createTask(data) {
    const tasks = await getTasks();
    const task = {
      id: makeId(),
      title: data.title,
      notes: data.notes || '',
      priority: data.priority || 'medium',
      due: data.due || '',          // 'YYYY-MM-DD' or empty
      project: data.project || 'Personal',
      starred: Boolean(data.starred),
      done: false,
      createdAt: Date.now(),
    };
    tasks.push(task);
    writeJSON(TASKS_KEY, tasks);
    return task;
  }

  async function updateTask(id, changes) {
    const tasks = await getTasks();
    const index = tasks.findIndex((task) => task.id === id);
    if (index === -1) throw new Error('That task no longer exists.');
    tasks[index] = { ...tasks[index], ...changes, id }; // keep the same id
    writeJSON(TASKS_KEY, tasks);
    return tasks[index];
  }

  async function deleteTask(id) {
    const tasks = await getTasks();
    writeJSON(TASKS_KEY, tasks.filter((task) => task.id !== id));
  }


  // ------------------------------------------------------------------------
  // THEME (dark or light)
  // What: remembers the visitor's choice.
  // Note: in the backend version the theme can STAY in localStorage.
  // ------------------------------------------------------------------------
  function readTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (error) { /* ignore */ }
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  function writeTheme(theme) {
    try { localStorage.setItem(THEME_KEY, theme); } catch (error) { /* not important */ }
  }

  return { getTasks, createTask, updateTask, deleteTask, readTheme, writeTheme };
})();