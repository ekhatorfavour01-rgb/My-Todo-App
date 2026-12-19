// ==========================================================================
// APP START AND EVENTS  (js/app.js)
// What it does: connects everything. It keeps the app's "state", listens for
// clicks and typing, and after every change loads the tasks and redraws.
// When and why: this is the last file loaded, because it uses storage.js,
// tasks.js and ui.js. Reading it top to bottom tells the story of the app.
// ==========================================================================

(() => {
  const { storage, logic, ui } = Doable;
  const $ = (selector) => document.querySelector(selector);

  // ------------------------------------------------------------------------
  // STATE
  // What: everything the app needs to remember while it runs.
  // Rule: change the state first, then call render(). Never edit the page by
  // hand in many places.
  // ------------------------------------------------------------------------
  const state = {
    tasks: [],          // all tasks from storage
    view: 'all',        // 'all' | 'active' | 'today' | 'starred' | 'done' (done = Completed)
    project: null,      // a project name, or null
    search: '',
    sort: 'due',
    editingId: null,    // id of the task in the form, or null when adding
    deletingId: null,   // id waiting for the "Delete?" answer
  };


  // ------------------------------------------------------------------------
  // RENDER
  // What: draws the whole screen from the current state.
  // When: after loading tasks and after every filter, search or sort change.
  // ------------------------------------------------------------------------
  function render() {
    const today = logic.todayLocal();
    const visible = logic.sortTasks(logic.filterTasks(state.tasks, state, today), state.sort);

    ui.renderHeader(state, visible.length);
    ui.renderNav(state, logic.countTasks(state.tasks, today));
    ui.renderStats(logic.todayStats(state.tasks, today));
    ui.renderList(visible, state);
  }

  // Loads from storage, then draws. Used after every save.
  async function refresh() {
    state.tasks = await storage.getTasks();
    render();
  }

  // Runs an action that saves, and shows a message if saving fails.
  async function attempt(action) {
    try {
      await action();
      await refresh();
      return true;
    } catch (error) {
      ui.toast(error.message);
      await refresh(); // redraw the real saved state, in case the screen got ahead
      return false;
    }
  }


  // ------------------------------------------------------------------------
  // COMPLETION ANIMATION
  // What: when a task is ticked, the row changes first (so the CSS animation
  // can play), we wait a moment, and only then save and redraw.
  // Why the wait: redrawing the list right away would replace the row and the
  // animation would never be seen. In the Active view the task then leaves
  // the list smoothly instead of vanishing.
  // ------------------------------------------------------------------------
  const ANIMATION_MS = 450;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  async function toggleDone(row, task) {
    const nowDone = !task.done;
    row.classList.toggle('is-done', nowDone);
    row.classList.toggle('just-done', nowDone);
    row.querySelector('.check').setAttribute('aria-checked', String(nowDone));
    if (!reduceMotion.matches) await wait(ANIMATION_MS);
    await attempt(() => storage.updateTask(task.id, { done: nowDone }));
  }


  // ------------------------------------------------------------------------
  // VIEWS, PROJECTS AND THE PHONE MENU
  // What: choosing All/Today/Starred/Done or a project. Picking a project
  // clears the view, and picking a view clears the project.
  // ------------------------------------------------------------------------
  function setView(view) {
    state.view = view;
    state.project = null;
    closeMenu();
    render();
  }

  function setProject(project) {
    state.project = project;
    state.view = 'all';
    closeMenu();
    render();
  }

  function openMenu() {
    $('#sidebar').classList.add('is-open');
    $('#scrim').hidden = false;
  }

  function closeMenu() {
    $('#sidebar').classList.remove('is-open');
    $('#scrim').hidden = true;
  }


  // ------------------------------------------------------------------------
  // ADD / EDIT FORM
  // What: open the dialog, and save what was typed.
  // ------------------------------------------------------------------------
  function openForm(task) {
    state.editingId = task ? task.id : null;
    ui.fillForm(task);
    $('#taskDialog').showModal();
    $('#taskForm').elements.title.focus();
  }

  async function submitForm(event) {
    event.preventDefault();
    const data = ui.readForm();
    if (data.title === '') {
      ui.showTitleError();
      return;
    }
    const saved = await attempt(() =>
      state.editingId ? storage.updateTask(state.editingId, data) : storage.createTask(data)
    );
    if (saved) $('#taskDialog').close();
  }


  // ------------------------------------------------------------------------
  // DELETE WITH CONFIRMATION
  // What: asks "Delete this task?" first, so one wrong tap does not lose work.
  // ------------------------------------------------------------------------
  function askDelete(id) {
    const task = state.tasks.find((item) => item.id === id);
    if (!task) return;
    state.deletingId = id;
    $('#confirmText').textContent = '"' + task.title + '" will be removed for good.';
    $('#confirmDialog').showModal();
  }

  async function confirmDelete() {
    const id = state.deletingId;
    state.deletingId = null;
    $('#confirmDialog').close();
    await attempt(() => storage.deleteTask(id));
  }


  // ------------------------------------------------------------------------
  // CLICK HANDLING (EVENT DELEGATION)
  // What: ONE listener on the whole page. It checks which button was clicked
  // using its data-action / data-view / data-project attribute.
  // Why: rows are redrawn all the time. Listening once on the page keeps
  // working, while listeners put on each row would be lost on every redraw.
  // ------------------------------------------------------------------------
  document.addEventListener('click', (event) => {
    const viewButton = event.target.closest('[data-view]');
    if (viewButton) return setView(viewButton.dataset.view);

    const projectButton = event.target.closest('[data-project]');
    if (projectButton) return setProject(projectButton.dataset.project);

    // Clicking the task's own text opens it for editing (the way to edit on a phone).
    const mainArea = event.target.closest('.task-main');
    if (mainArea) {
      const clicked = state.tasks.find((item) => item.id === mainArea.closest('.task').dataset.id);
      if (clicked) openForm(clicked);
      return;
    }

    const actionButton = event.target.closest('[data-action]');
    if (!actionButton) return;

    const rowNode = actionButton.closest('.task');
    const id = rowNode ? rowNode.dataset.id : null;
    const task = id ? state.tasks.find((item) => item.id === id) : null;

    switch (actionButton.dataset.action) {
      case 'add': openForm(null); break;
      case 'edit': if (task) openForm(task); break;
      case 'delete': askDelete(id); break;
      case 'toggle': if (task) toggleDone(rowNode, task); break;
      case 'star': if (task) attempt(() => storage.updateTask(id, { starred: !task.starred })); break;
      case 'delete-from-form': {
        const editing = state.editingId;
        $('#taskDialog').close();
        askDelete(editing);
        break;
      }
      case 'close-dialog': $('#taskDialog').close(); break;
      case 'cancel-delete': $('#confirmDialog').close(); break;
      case 'confirm-delete': confirmDelete(); break;
      case 'open-menu': openMenu(); break;
      case 'close-menu': closeMenu(); break;
      case 'theme': toggleTheme(); break;
    }
  });

  // Clicking the dark area outside a dialog closes it.
  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  });

  $('#scrim').addEventListener('click', closeMenu);


  // ------------------------------------------------------------------------
  // SEARCH, SORT AND FORM EVENTS
  // ------------------------------------------------------------------------
  $('#searchInput').addEventListener('input', (event) => {
    state.search = event.target.value;
    render();
  });

  $('#sortSelect').addEventListener('change', (event) => {
    state.sort = event.target.value;
    render();
  });

  $('#taskForm').addEventListener('submit', submitForm);


  // ------------------------------------------------------------------------
  // THEME
  // ------------------------------------------------------------------------
  function toggleTheme() {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    ui.renderTheme(next);
    storage.writeTheme(next);
  }


  // ------------------------------------------------------------------------
  // START
  // ------------------------------------------------------------------------
  ui.renderTheme(storage.readTheme());
  refresh();
})();