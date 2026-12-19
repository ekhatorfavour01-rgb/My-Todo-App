// ==========================================================================
// SCREEN DRAWING  (js/ui.js)
// What it does: draws things on the page and reads/writes the form.
// When and why: this is the only file (besides app.js) that touches the
// HTML. It never decides WHAT the data is, only HOW to show it.
// Safety rule: task text is always put in with textContent, never innerHTML,
// so a title like <img onerror=...> shows as plain text and cannot run code.
// ==========================================================================

window.Doable = window.Doable || {};

Doable.ui = (() => {
  const logic = Doable.logic;

  // ------------------------------------------------------------------------
  // SHORTCUTS FOR FINDING ELEMENTS
  // ------------------------------------------------------------------------
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => document.querySelectorAll(selector);


  // ------------------------------------------------------------------------
  // BUILDING ELEMENTS SAFELY
  // What: tiny helpers that make a tag, give it a class and text, and an icon.
  // Why: building with createElement + textContent is the safe way to show
  // text a visitor typed.
  // ------------------------------------------------------------------------
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function icon(name) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'ic');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(NS, 'use');
    use.setAttribute('href', '#i-' + name);
    svg.appendChild(use);
    return svg;
  }

  function iconButton(action, label, iconName, extraClass = '') {
    const button = el('button', 'icon-btn ' + extraClass);
    button.type = 'button';
    button.dataset.action = action;
    button.setAttribute('aria-label', label);
    button.appendChild(icon(iconName));
    return button;
  }


  // ------------------------------------------------------------------------
  // ONE TASK ROW
  // What: builds the HTML for a single task from its data.
  // When: called once per task every time the list is drawn.
  // ------------------------------------------------------------------------
  function buildTask(task, today) {
    const row = el('li', 'task' + (task.done ? ' is-done' : '') + (logic.isOverdue(task, today) ? ' is-late' : ''));
    row.dataset.id = task.id;

    const check = el('button', 'check');
    check.type = 'button';
    check.dataset.action = 'toggle';
    check.setAttribute('role', 'checkbox');
    check.setAttribute('aria-checked', String(task.done));
    check.setAttribute('aria-label', (task.done ? 'Mark not done: ' : 'Mark done: ') + task.title);
    check.appendChild(icon('tick'));

    const main = el('div', 'task-main');
    main.appendChild(el('span', 'task-title', task.title));

    const meta = el('div', 'task-meta');
    const priorityLabel = task.priority.charAt(0).toUpperCase() + task.priority.slice(1);
    meta.appendChild(el('span', 'pill pill-' + task.priority, priorityLabel));

    const due = logic.describeDue(task, today);
    const dueNode = el('span', 'due due-' + due.tone);
    dueNode.appendChild(icon('cal'));
    dueNode.appendChild(document.createTextNode(due.text));
    meta.appendChild(dueNode);

    const project = el('span', 'project');
    project.appendChild(el('span', 'dot dot-' + task.project.toLowerCase()));
    project.appendChild(document.createTextNode(task.project));
    meta.appendChild(project);
    main.appendChild(meta);

    const actions = el('div', 'task-actions');
    const star = iconButton('star', task.starred ? 'Remove star' : 'Star this task', 'star', 'star-btn' + (task.starred ? ' is-on' : ''));
    star.setAttribute('aria-pressed', String(task.starred));
    actions.appendChild(iconButton('edit', 'Edit task', 'edit', 'hover-action'));
    actions.appendChild(iconButton('delete', 'Delete task', 'trash', 'hover-action'));
    actions.appendChild(star);

    row.append(check, main, actions);
    return row;
  }


  // ------------------------------------------------------------------------
  // DRAWING THE LIST
  // What: clears the list and draws every task again. Also shows the
  // "empty" message when there is nothing to show.
  // Why redraw everything: it is the simplest approach and fast enough here.
  // ------------------------------------------------------------------------
  function renderList(tasks, state) {
    const today = logic.todayLocal();
    const list = $('#taskList');
    list.replaceChildren(...tasks.map((task) => buildTask(task, today)));
    $('#listCount').textContent = tasks.length;

    const empty = $('#emptyState');
    empty.hidden = tasks.length > 0;
    list.hidden = tasks.length === 0;
    if (tasks.length === 0) {
      const searching = state.search.trim() !== '';
      $('#emptyTitle').textContent = searching ? 'No tasks match your search' : emptyTitle(state);
      $('#emptyText').textContent = searching ? 'Try a different word.' : 'Add a task and it will show up here.';
    }
  }

  function emptyTitle(state) {
    if (state.project) return 'No tasks in ' + state.project;
    return { all: 'Nothing here yet', active: 'No active tasks', today: 'Nothing due today', starred: 'No starred tasks', done: 'Nothing completed yet' }[state.view];
  }


  // ------------------------------------------------------------------------
  // HEADING, SIDEBAR COUNTS AND THE THREE CARDS
  // What: updates every number and title that depends on all the tasks.
  // ------------------------------------------------------------------------
  function renderHeader(state, shown) {
    const titles = { all: 'All tasks', active: 'Active', today: 'Today', starred: 'Starred', done: 'Completed' };
    $('#pageTitle').textContent = state.project || titles[state.view];
    const noun = shown === 1 ? 'task' : 'tasks';
    $('#pageSub').textContent = logic.longDate() + ' · ' + shown + ' ' + noun;
  }

  function renderNav(state, counts) {
    $$('[data-view]').forEach((button) => {
      const active = !state.project && button.dataset.view === state.view;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
    });
    $$('[data-project]').forEach((button) => {
      const active = button.dataset.project === state.project;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
    });
    $$('[data-count]').forEach((node) => { node.textContent = counts[node.dataset.count]; });
    $$('[data-count-project]').forEach((node) => { node.textContent = counts.projects[node.dataset.countProject]; });
  }

  function renderStats(stats) {
    $('#statProgress').textContent = stats.done + ' of ' + stats.total + ' done';
    $('#statPct').textContent = stats.percent + '%';
    $('#statBarFill').style.width = stats.percent + '%';
    $('#statBar').setAttribute('aria-valuenow', String(stats.percent));

    const left = stats.left.length;
    $('#statNote').textContent = stats.total === 0 ? 'No tasks due today.' : (left === 0 ? 'All done. Well done!' : left + ' left today.');

    $('#statOverdue').textContent = stats.overdue.length;
    $('#statOverdueNote').textContent = stats.overdue.length === 0 ? 'Nothing is late.' : stats.overdue[0].title;

    $('#statLeft').textContent = left;
    $('#statLeftNote').textContent = left === 0 ? 'Nothing left.' : 'Next: ' + stats.left[0].title;
  }

  function renderTheme(theme) {
    document.documentElement.dataset.theme = theme;
  }


  // ------------------------------------------------------------------------
  // THE ADD / EDIT FORM
  // What: opens the dialog empty (add) or filled (edit), and reads it back.
  // ------------------------------------------------------------------------
  function fillForm(task) {
    const form = $('#taskForm');
    form.elements.title.value = task ? task.title : '';
    form.elements.notes.value = task ? task.notes || '' : '';
    form.elements.due.value = task ? task.due : '';
    form.elements.project.value = task ? task.project : 'Personal';
    form.elements.starred.checked = task ? task.starred : false;
    form.elements.priority.value = task ? task.priority : 'medium';
    $('#titleError').hidden = true;
    form.elements.title.removeAttribute('aria-invalid');
    $('#dialogTitle').textContent = task ? 'Edit task' : 'New task';
    $('#saveBtn').textContent = task ? 'Save changes' : 'Add task';
    $('#deleteBtn').hidden = !task;
  }

  function readForm() {
    const form = $('#taskForm');
    return {
      title: form.elements.title.value.trim(),
      notes: form.elements.notes.value.trim(),
      due: form.elements.due.value,
      project: form.elements.project.value,
      starred: form.elements.starred.checked,
      priority: form.elements.priority.value,
    };
  }

  function showTitleError() {
    const input = $('#taskForm').elements.title;
    $('#titleError').hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.focus();
  }


  // ------------------------------------------------------------------------
  // SMALL MESSAGE (TOAST)
  // What: a short message at the bottom, used when saving fails.
  // ------------------------------------------------------------------------
  let toastTimer;
  function toast(message) {
    const node = $('#toast');
    node.textContent = message;
    node.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { node.hidden = true; }, 4000);
  }

  return { renderList, renderHeader, renderNav, renderStats, renderTheme, fillForm, readForm, showTitleError, toast };
})();