// ==========================================================================
// TASK LOGIC  (js/tasks.js)
// What it does: the "thinking" of the app. It takes a list of tasks and
// answers questions: which are overdue? which match the search? in what order?
// When and why: these functions only take data in and give data out. They do
// not touch the page or storage, so they are easy to test and reuse, and
// they stay the same in the backend version.
// ==========================================================================

window.Doable = window.Doable || {};

Doable.logic = (() => {

  const PROJECTS = ['Work', 'Personal', 'Finance', 'School'];
  const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const LONG_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];


  // ------------------------------------------------------------------------
  // DATES
  // What: today's date as text like '2026-12-17', in the visitor's OWN time.
  // Why: toISOString() gives the UTC date, which is wrong for a few hours
  // each night in Nigeria. Dates in this format can be compared directly:
  // '2026-12-16' < '2026-12-17' is true.
  // ------------------------------------------------------------------------
  function pad(number) {
    return String(number).padStart(2, '0');
  }

  function toDateString(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function todayLocal() {
    return toDateString(new Date());
  }

  function parseDate(text) {
    const [year, month, day] = text.split('-').map(Number);
    return new Date(year, month - 1, day); // local midnight
  }

  function longDate(date = new Date()) {
    return LONG_DAYS[date.getDay()] + ', ' + date.getDate() + ' ' + LONG_MONTHS[date.getMonth()];
  }

  function daysBetween(from, to) {
    return Math.round((parseDate(to) - parseDate(from)) / 86400000);
  }

  // Turns a due date into words and a colour tone for the screen.
  function describeDue(task, today = todayLocal()) {
    if (!task.due) return { text: 'No date', tone: 'none' };
    const date = parseDate(task.due);
    const short = DAYS[date.getDay()] + ' ' + date.getDate();
    if (task.due === today) return { text: 'Today', tone: task.done ? 'none' : 'soon' };
    if (task.due < today && !task.done) return { text: 'Overdue · ' + short, tone: 'late' };
    if (daysBetween(today, task.due) === 1) return { text: 'Tomorrow', tone: 'none' };
    return { text: short + ' ' + MONTHS[date.getMonth()], tone: 'none' };
  }


  // ------------------------------------------------------------------------
  // STATUS CHECKS
  // What: yes/no questions about one task.
  // ------------------------------------------------------------------------
  function isOverdue(task, today = todayLocal()) {
    return !task.done && task.due !== '' && task.due < today;
  }

  // "Today" shows tasks due today, plus unfinished late ones that need attention.
  function isInToday(task, today = todayLocal()) {
    if (task.due === '') return false;
    return task.due === today || isOverdue(task, today);
  }


  // ------------------------------------------------------------------------
  // FILTERING AND SEARCH
  // What: from ALL tasks, keep only the ones the visitor wants to see.
  // When: every time the view, project or search box changes.
  // ------------------------------------------------------------------------
  function filterTasks(tasks, { view, project, search }, today = todayLocal()) {
    const words = (search || '').trim().toLowerCase();

    return tasks.filter((task) => {
      if (project && task.project !== project) return false;
      if (!project) {
        if (view === 'active' && task.done) return false;
        if (view === 'today' && !isInToday(task, today)) return false;
        if (view === 'starred' && !task.starred) return false;
        if (view === 'done' && !task.done) return false;
      }
      if (words) {
        const haystack = (task.title + ' ' + (task.notes || '')).toLowerCase();
        if (!haystack.includes(words)) return false;
      }
      return true;
    });
  }


  // ------------------------------------------------------------------------
  // SORTING
  // What: puts tasks in order. Finished tasks always go to the bottom.
  // Why we copy with [...tasks]: .sort() changes the array it is given, and
  // we must never change the saved list by accident.
  // ------------------------------------------------------------------------
  function sortTasks(tasks, by) {
    const compare = {
      due: (a, b) => (a.due || '9999-99-99').localeCompare(b.due || '9999-99-99'),
      priority: (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority],
      newest: (a, b) => b.createdAt - a.createdAt,
      title: (a, b) => a.title.localeCompare(b.title),
    }[by] || (() => 0);

    return [...tasks].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return compare(a, b) || b.createdAt - a.createdAt;
    });
  }


  // ------------------------------------------------------------------------
  // COUNTS AND STATISTICS
  // What: the numbers shown in the sidebar and the three cards.
  // Always worked out from ALL tasks, not the filtered list.
  // ------------------------------------------------------------------------
  function countTasks(tasks, today = todayLocal()) {
    const counts = { all: tasks.length, active: 0, today: 0, starred: 0, done: 0, projects: {} };
    PROJECTS.forEach((name) => { counts.projects[name] = 0; });

    tasks.forEach((task) => {
      if (!task.done) counts.active += 1;
      if (isInToday(task, today)) counts.today += 1;
      if (task.starred) counts.starred += 1;
      if (task.done) counts.done += 1;
      if (counts.projects[task.project] !== undefined) counts.projects[task.project] += 1;
    });
    return counts;
  }

  function todayStats(tasks, today = todayLocal()) {
    const todays = tasks.filter((task) => isInToday(task, today));
    const done = todays.filter((task) => task.done).length;
    const overdue = tasks.filter((task) => isOverdue(task, today));
    const left = todays.filter((task) => !task.done);
    const percent = todays.length === 0 ? 0 : Math.round((done / todays.length) * 100);
    return { total: todays.length, done, percent, overdue, left };
  }

  return { PROJECTS, todayLocal, toDateString, longDate, describeDue, isOverdue, filterTasks, sortTasks, countTasks, todayStats };
})();