// ============================================================
// TaskFlow — Task Board Logic
// ============================================================

let currentView = 'board';
let sortField = 'createdAt';
let sortDir = 'desc';
let activeFilter = null;

document.addEventListener('DOMContentLoaded', () => {
  // Check URL for filter
  const params = new URLSearchParams(window.location.search);
  const filter = params.get('filter');
  if (filter && STATUS_META[filter]) {
    activeFilter = filter;
  }

  // Process automatic sprint transitions on page load
  processSprintTransitions();

  setView(currentView);
  renderTaskBoard();
  initDragAndDrop();
});

// ── View Toggle ─────────────────────────────────────────────

function setView(view) {
  currentView = view;
  const tableEl = document.getElementById('view-table');
  const boardEl = document.getElementById('view-board');
  const tabTable = document.getElementById('tab-table');
  const tabBoard = document.getElementById('tab-board');

  if (view === 'table') {
    tableEl.classList.remove('hidden');
    boardEl.classList.add('hidden');
    tabTable.classList.add('active');
    tabBoard.classList.remove('active');
  } else {
    tableEl.classList.add('hidden');
    boardEl.classList.remove('hidden');
    tabTable.classList.remove('active');
    tabBoard.classList.add('active');
  }
  renderTaskBoard();
}

// ── Main Render ─────────────────────────────────────────────

function renderTaskBoard() {
  const data = getData();
  let tasks = data.tasks || [];

  // Sprint indicator (automatic)
  renderSprintIndicator();

  // Filter indicator
  const filterEl = document.getElementById('filter-indicator');
  const filterLabel = document.getElementById('filter-label');
  if (activeFilter) {
    filterEl.classList.remove('hidden');
    filterEl.classList.add('flex');
    const meta = STATUS_META[activeFilter];
    filterLabel.textContent = meta.label;
    filterLabel.className = `text-xs font-bold px-2 py-1 rounded-lg ${meta.bg} ${meta.text}`;
    tasks = tasks.filter(t => t.status === activeFilter);
  } else {
    filterEl.classList.add('hidden');
    filterEl.classList.remove('flex');
  }

  if (currentView === 'table') {
    renderTableView(tasks);
  } else {
    renderBoardView(tasks);
  }
}

function clearFilter() {
  activeFilter = null;
  window.history.replaceState({}, '', 'taskboard.html');
  renderTaskBoard();
}

// ── Table View ──────────────────────────────────────────────

function renderTableView(tasks) {
  const tbody = document.getElementById('table-body');
  const emptyEl = document.getElementById('table-empty');

  // Sort
  const sorted = [...tasks].sort((a, b) => {
    let va = a[sortField], vb = b[sortField];
    if (sortField === 'priority') {
      const order = { critical: 0, high: 1, medium: 2, low: 3 };
      va = order[va] ?? 4; vb = order[vb] ?? 4;
    }
    if (typeof va === 'string') va = va.toLowerCase();
    if (typeof vb === 'string') vb = vb.toLowerCase();
    if (va < vb) return sortDir === 'asc' ? -1 : 1;
    if (va > vb) return sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  // Sort indicators
  ['title', 'priority', 'status', 'createdAt'].forEach(f => {
    const el = document.getElementById(`sort-${f}`);
    if (el) el.textContent = sortField === f ? (sortDir === 'asc' ? '▲' : '▼') : '';
  });

  if (sorted.length === 0) {
    tbody.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }
  emptyEl.classList.add('hidden');

  tbody.innerHTML = sorted.map(task => {
    const pmeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
    const smeta = STATUS_META[task.status] || STATUS_META.todo;
    return `
      <tr class="border-b border-gray-100 dark:border-gray-800/60 animate-fadeIn">
        <td class="px-5 py-3.5">
          <div class="font-semibold text-gray-900 dark:text-white"><i class="bi bi-card-text text-gray-400 dark:text-gray-500 mr-1.5"></i>${escapeHtml(task.title)}</div>
          ${task.description ? `<div class="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate max-w-[250px] pl-5">${escapeHtml(task.description)}</div>` : ''}
        </td>
        <td class="px-5 py-3.5"><span class="priority-badge priority-${task.priority} ${pmeta.bg} ${pmeta.text}">${pmeta.icon || ''}${pmeta.label}</span></td>
        <td class="px-5 py-3.5">
          <span class="status-badge ${smeta.bg} ${smeta.text}">${smeta.icon || ''}${smeta.label}</span>
          <select onchange="changeStatus('${task.id}', this.value)" class="ml-1 text-[10px] font-semibold rounded-md px-1.5 py-1 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 outline-none cursor-pointer">
            <option value="todo" ${task.status === 'todo' ? 'selected' : ''}>→ Todo</option>
            <option value="inprogress" ${task.status === 'inprogress' ? 'selected' : ''}>→ In Progress</option>
            <option value="done" ${task.status === 'done' ? 'selected' : ''}>→ Done</option>
            <option value="backlog" ${task.status === 'backlog' ? 'selected' : ''}>→ Backlog</option>
          </select>
        </td>
        <td class="px-5 py-3.5 text-xs text-gray-500 dark:text-gray-400"><i class="bi bi-calendar3 mr-1"></i>${formatDate(task.createdAt)}</td>
        <td class="px-5 py-3.5 text-right">
          <div class="flex items-center justify-end gap-1">
            <button onclick="editTask('${task.id}')" class="p-1.5 rounded-lg text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors cursor-pointer" title="Edit">
              <i class="bi bi-pencil-square"></i>
            </button>
            <button onclick="deleteTask('${task.id}')" class="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors cursor-pointer" title="Delete">
              <i class="bi bi-trash3"></i>
            </button>
          </div>
        </td>
      </tr>`;
  }).join('');
}

function sortTable(field) {
  if (sortField === field) {
    sortDir = sortDir === 'asc' ? 'desc' : 'asc';
  } else {
    sortField = field;
    sortDir = 'asc';
  }
  renderTaskBoard();
}

// ── Board View (Kanban) ─────────────────────────────────────

function renderBoardView(tasks) {
  const statuses = ['todo', 'inprogress', 'done', 'backlog'];
  let totalCards = 0;

  statuses.forEach(status => {
    const container = document.getElementById(`col-tasks-${status}`);
    const countEl = document.getElementById(`col-count-${status}`);
    const col = document.getElementById(`col-${status}`);
    const filtered = tasks.filter(t => t.status === status);
    countEl.textContent = filtered.length;
    totalCards += filtered.length;

    if (activeFilter && activeFilter !== status) {
      col.classList.add('hidden');
    } else {
      col.classList.remove('hidden');
    }

    container.innerHTML = filtered.map(task => {
      const pmeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
      return `
        <div class="task-card bg-gray-50 dark:bg-gray-800 rounded-xl p-3.5 border border-gray-100 dark:border-gray-700/60 cursor-grab"
             draggable="true" data-task-id="${task.id}">
          <div class="flex items-start justify-between gap-2">
            <p class="text-sm font-semibold text-gray-900 dark:text-white leading-snug"><i class="bi bi-card-text text-gray-400 dark:text-gray-500 mr-1"></i>${escapeHtml(task.title)}</p>
            <div class="flex gap-0.5 flex-shrink-0">
              <button onclick="event.stopPropagation();editTask('${task.id}')" class="p-1 rounded text-gray-300 dark:text-gray-600 hover:text-blue-500 transition-colors cursor-pointer" title="Edit">
                <i class="bi bi-pencil text-[11px]"></i>
              </button>
              <button onclick="event.stopPropagation();deleteTask('${task.id}')" class="p-1 rounded text-gray-300 dark:text-gray-600 hover:text-red-500 transition-colors cursor-pointer" title="Delete">
                <i class="bi bi-x-lg text-[11px]"></i>
              </button>
            </div>
          </div>
          ${task.description ? `<p class="text-xs text-gray-400 dark:text-gray-500 mt-1.5 line-clamp-2">${escapeHtml(task.description)}</p>` : ''}
          <div class="flex items-center justify-between mt-3">
            <span class="priority-badge priority-${task.priority} ${pmeta.bg} ${pmeta.text}">${pmeta.icon || ''}${pmeta.label}</span>
            <span class="text-[10px] text-gray-400 dark:text-gray-500"><i class="bi bi-clock mr-0.5"></i>${getRelativeTime(task.createdAt)}</span>
          </div>
        </div>`;
    }).join('');
  });

  const boardEmpty = document.getElementById('board-empty');
  const kanbanBoard = document.querySelector('.kanban-board');
  if (totalCards === 0 && !activeFilter) {
    boardEmpty.classList.remove('hidden');
    kanbanBoard.classList.add('hidden');
  } else {
    boardEmpty.classList.add('hidden');
    kanbanBoard.classList.remove('hidden');
  }

  // Re-attach drag listeners
  attachCardDragListeners();
}

// ── Drag and Drop ───────────────────────────────────────────

function initDragAndDrop() {
  const columns = document.querySelectorAll('.kanban-column');
  columns.forEach(col => {
    col.addEventListener('dragover', e => {
      e.preventDefault();
      col.classList.add('drag-over');
    });
    col.addEventListener('dragleave', e => {
      if (!col.contains(e.relatedTarget)) {
        col.classList.remove('drag-over');
      }
    });
    col.addEventListener('drop', e => {
      e.preventDefault();
      col.classList.remove('drag-over');
      const taskId = e.dataTransfer.getData('text/plain');
      const newStatus = col.dataset.status;
      if (taskId && newStatus) {
        changeStatus(taskId, newStatus);
      }
    });
  });
}

function attachCardDragListeners() {
  document.querySelectorAll('.task-card[draggable="true"]').forEach(card => {
    card.addEventListener('dragstart', e => {
      e.dataTransfer.setData('text/plain', card.dataset.taskId);
      e.dataTransfer.effectAllowed = 'move';
      requestAnimationFrame(() => card.classList.add('dragging'));
    });
    card.addEventListener('dragend', () => {
      card.classList.remove('dragging');
    });
  });
}

// ── Task CRUD ───────────────────────────────────────────────

function openTaskModal(editId = null) {
  const modal = document.getElementById('task-modal');
  const title = document.getElementById('modal-title');
  const submitBtn = document.getElementById('modal-submit-btn');
  const form = document.getElementById('task-form');
  const editIdField = document.getElementById('task-edit-id');

  form.reset();
  editIdField.value = '';

  if (editId) {
    const data = getData();
    const task = data.tasks.find(t => t.id === editId);
    if (!task) return;
    title.textContent = 'Edit Task';
    submitBtn.textContent = 'Save Changes';
    editIdField.value = editId;
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-desc').value = task.description || '';
    document.getElementById('task-priority').value = task.priority;
    document.getElementById('task-status').value = task.status;
  } else {
    title.textContent = 'Add Task';
    submitBtn.textContent = 'Create Task';
  }

  modal.classList.remove('hidden');
  setTimeout(() => document.getElementById('task-title').focus(), 100);
}

function closeTaskModal() {
  document.getElementById('task-modal').classList.add('hidden');
}

function editTask(id) {
  openTaskModal(id);
}

function handleTaskSubmit(e) {
  e.preventDefault();
  const editId = document.getElementById('task-edit-id').value;
  const titleVal = document.getElementById('task-title').value.trim();
  const descVal = document.getElementById('task-desc').value.trim();
  const priorityVal = document.getElementById('task-priority').value;
  const statusVal = document.getElementById('task-status').value;

  if (!titleVal) { showToast('Title is required', 'error'); return; }

  const data = getData();

  if (editId) {
    // Update existing
    const task = data.tasks.find(t => t.id === editId);
    if (!task) return;
    const oldStatus = task.status;
    task.title = titleVal;
    task.description = descVal;
    task.priority = priorityVal;
    task.status = statusVal;
    task.updatedAt = new Date().toISOString();
    saveDataImmediate(data);

    if (oldStatus !== statusVal) {
      logActivity('Status Changed', `"${titleVal}" moved from ${STATUS_META[oldStatus].label} → ${STATUS_META[statusVal].label}`);
    }
    logActivity('Task Updated', `"${titleVal}" was edited`);
    showToast('Task updated!', 'success');
  } else {
    // Create new
    const task = {
      id: generateId(),
      title: titleVal,
      description: descVal,
      priority: priorityVal,
      status: statusVal,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    data.tasks.push(task);
    saveDataImmediate(data);
    logActivity('Task Created', `"${titleVal}" added as ${STATUS_META[statusVal].label}`);
    showToast('Task created!', 'success');
  }

  closeTaskModal();
  renderTaskBoard();
}

function changeStatus(taskId, newStatus) {
  const data = getData();
  const task = data.tasks.find(t => t.id === taskId);
  if (!task || task.status === newStatus) return;

  const oldStatus = task.status;
  task.status = newStatus;
  task.updatedAt = new Date().toISOString();
  saveDataImmediate(data);

  logActivity('Status Changed', `"${task.title}" moved from ${STATUS_META[oldStatus].label} → ${STATUS_META[newStatus].label}`);
  renderTaskBoard();
}

function deleteTask(id) {
  const data = getData();
  const task = data.tasks.find(t => t.id === id);
  if (!task) return;

  showConfirm('Delete Task', `Are you sure you want to delete "${task.title}"? This action cannot be undone.`, () => {
    data.tasks = data.tasks.filter(t => t.id !== id);
    saveDataImmediate(data);
    logActivity('Task Deleted', `"${task.title}" was deleted`);
    showToast('Task deleted', 'info');
    renderTaskBoard();
  });
}

// ── Automatic Sprint System ─────────────────────────────────
// Sprint origin and duration are configurable via Sprint Settings.

function getSprintOrigin() {
  const settings = getSprintSettings();
  return new Date(settings.originDate + 'T00:00:00');
}

function getSprintDurationMs() {
  const settings = getSprintSettings();
  return settings.durationDays * 24 * 60 * 60 * 1000;
}

function getSprintInfo(date = new Date()) {
  const SPRINT_ORIGIN = getSprintOrigin();
  const SPRINT_DURATION_MS = getSprintDurationMs();
  const settings = getSprintSettings();
  const diffMs = date.getTime() - SPRINT_ORIGIN.getTime();
  if (diffMs < 0) {
    // Before Sprint 1
    return {
      number: 0,
      name: 'Pre-Sprint',
      startDate: null,
      endDate: SPRINT_ORIGIN,
      displayEndDate: new Date(SPRINT_ORIGIN.getTime() - 86400000).toISOString(),
      daysRemaining: Math.ceil(Math.abs(diffMs) / 86400000),
      durationDays: settings.durationDays,
      isPaused: settings.paused,
      isActive: false,
    };
  }
  const sprintIndex = Math.floor(diffMs / SPRINT_DURATION_MS);
  const rawNumber = sprintIndex + 1;
  const sprintNumber = Math.max(1, rawNumber + (settings.numberOffset || 0));
  const startDate = new Date(SPRINT_ORIGIN.getTime() + sprintIndex * SPRINT_DURATION_MS);
  const endDate = new Date(startDate.getTime() + SPRINT_DURATION_MS);
  // Display end date is the last day of the sprint (endDate - 1 day)
  const displayEndDate = new Date(endDate.getTime() - 86400000);
  const msRemaining = endDate.getTime() - date.getTime();
  const daysRemaining = Math.ceil(msRemaining / 86400000);

  return {
    number: sprintNumber,
    rawNumber,
    name: `Sprint ${sprintNumber}`,
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    displayEndDate: displayEndDate.toISOString(),
    daysRemaining,
    durationDays: settings.durationDays,
    isPaused: settings.paused,
    isActive: true,
  };
}

function processSprintTransitions() {
  const data = getData();
  const settings = getSprintSettings();
  // Skip auto-transitions when paused
  if (settings.paused) return;
  const currentSprint = getSprintInfo();
  if (!currentSprint.isActive) return;

  // Check: do we already have the current auto-sprint recorded and active?
  const existingSprint = data.sprints.find(s =>
    s.status === 'active' &&
    s.startDate === currentSprint.startDate &&
    s.endDate === currentSprint.endDate
  );
  if (existingSprint) return; // Current sprint already active, nothing to do

  // Close ALL active sprints whose end date has passed
  const now = new Date();
  const activeOldSprints = data.sprints.filter(s => s.status === 'active');

  const archiveDone = settings.archiveDone !== false;
  const moveToBacklog = settings.moveToBacklog !== false;
  const generateReport = settings.generateReport !== false;

  activeOldSprints.forEach(sprint => {
    let completed = 0;
    let carriedForward = 0;
    const total = data.tasks.length;

    // Snapshot tasks for the report if requested
    if (generateReport) {
      sprint.taskSnapshot = data.tasks.map(t => ({
        title: t.title,
        description: t.description || '',
        priority: t.priority,
        status: t.status,
        createdAt: t.createdAt,
      }));
    }

    data.tasks.forEach(task => {
      if (task.status === 'todo' || task.status === 'inprogress') {
        if (moveToBacklog) {
          task.status = 'backlog';
          task.updatedAt = now.toISOString();
          carriedForward++;
        }
      } else if (task.status === 'done') {
        completed++;
      }
    });

    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    sprint.status = 'completed';
    if (!sprint.endDate) sprint.endDate = now.toISOString();
    sprint.totalTasks = total;
    sprint.completedTasks = completed;
    sprint.carriedForward = moveToBacklog ? carriedForward : 0;
    sprint.completionPercentage = pct;

    // Remove done tasks if requested
    if (archiveDone) {
      data.tasks = data.tasks.filter(t => t.status !== 'done');
    }

    // Remove sprint report from data.sprints if report was opted out
    if (!generateReport) {
      data.sprints = data.sprints.filter(s => s.id !== sprint.id);
    }

    logActivity('Sprint Ended', `"${sprint.name}" auto-completed — ${completed}/${total} tasks done (${pct}%).`);
  });

  // Create the current sprint
  data.sprints.push({
    id: generateId(),
    name: currentSprint.name,
    startDate: currentSprint.startDate,
    endDate: currentSprint.endDate,
    status: 'active',
    totalTasks: 0,
    completedTasks: 0,
    carriedForward: 0,
    completionPercentage: 0,
  });
  logActivity('Sprint Started', `"${currentSprint.name}" auto-started (${formatDate(currentSprint.startDate)} — ${formatDate(currentSprint.displayEndDate)})`);

  saveDataImmediate(data);
}

function renderSprintIndicator() {
  const indicator = document.getElementById('sprint-indicator');
  const sprint = getSprintInfo();
  const settings = getSprintSettings();
  const durationLabel = settings.durationDays === 7 ? '1-week' : settings.durationDays === 14 ? '2-week' : settings.durationDays === 21 ? '3-week' : settings.durationDays === 28 ? '4-week' : `${settings.durationDays}-day`;

  const gearBtn = `<button onclick="openSprintSettings()" class="sprint-settings-btn p-1 rounded-lg text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all cursor-pointer" title="Sprint Settings"><svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg></button>`;

  if (!sprint.isActive) {
    indicator.innerHTML = `
      <span class="inline-flex items-center gap-2 flex-wrap">
        <span class="text-gray-400">Sprints begin ${formatDate(sprint.endDate.toISOString ? sprint.endDate.toISOString() : sprint.endDate)}</span>
        <span class="text-gray-400">•</span>
        <span class="text-xs text-gray-400">${durationLabel} sprints</span>
        ${gearBtn}
      </span>`;
    return;
  }

  // Paused state badge
  const pausedBadge = settings.paused
    ? `<span class="sprint-paused-badge"><i class="bi bi-pause-circle-fill mr-0.5"></i>PAUSED</span>`
    : '';

  const statusDot = settings.paused
    ? `<span class="w-2 h-2 rounded-full bg-amber-500"></span>`
    : `<span class="w-2 h-2 rounded-full bg-emerald-500 sprint-active"></span>`;
  const statusColor = settings.paused
    ? 'text-amber-600 dark:text-amber-400'
    : 'text-emerald-600 dark:text-emerald-400';

  indicator.innerHTML = `
    <span class="inline-flex items-center gap-2 flex-wrap">
      <span class="sprint-number-badge" title="Sprint Number">#${sprint.number}</span>
      ${pausedBadge}
      <span class="inline-flex items-center gap-1.5">
        ${statusDot}
        <span class="font-semibold ${statusColor}">${sprint.name}</span>
      </span>
      <span class="text-gray-400">•</span>
      <span><i class="bi bi-calendar3 text-gray-400 mr-1"></i>${formatDate(sprint.startDate)} — ${formatDate(sprint.displayEndDate)}</span>
      <span class="text-gray-400">•</span>
      <span class="inline-flex items-center gap-1 font-semibold ${sprint.daysRemaining <= 3 ? 'text-red-500' : 'text-blue-500'}">
        <i class="bi bi-hourglass-split"></i>${sprint.daysRemaining}d left
      </span>
      <span class="text-gray-400">•</span>
      <span class="text-xs text-gray-400">${durationLabel} sprints</span>
      <span class="inline-flex items-center gap-1 ml-1">
        ${gearBtn}
      </span>
    </span>`;
}

// ── Sprint Settings Wizard ──────────────────────────────────

let wizardCurrentStep = 1;
const WIZARD_TOTAL_STEPS = 3;
const WIZARD_STEP_TITLES = ['Duration', 'Config', 'Actions'];

let currentSprintSettingDefaults = {
  archiveDone: true,
  moveToBacklog: true,
  generateReport: true,
};

function openSprintSettings() {
  const modal = document.getElementById('sprint-settings-modal');
  const settings = getSprintSettings();
  const sprint = getSprintInfo();

  currentSprintSettingDefaults = {
    archiveDone: settings.archiveDone !== false,
    moveToBacklog: settings.moveToBacklog !== false,
    generateReport: settings.generateReport !== false,
  };

  // Step 1: Duration
  document.getElementById('sprint-custom-days').value = settings.durationDays;
  updateDurationPresetUI(settings.durationDays);
  updateSprintSettingsPreview(settings.durationDays);

  // Step 2: Sprint Number & Dates
  document.getElementById('sprint-number-input').value = sprint.number;
  populateSprintDates();

  // Step 3: Defaults & Controls
  renderSprintSettingDefaultsUI();
  updateWizardPauseButton();

  // Reset to step 1
  wizardCurrentStep = 1;
  updateWizardUI();

  modal.classList.remove('hidden');
}

function closeSprintSettings() {
  document.getElementById('sprint-settings-modal').classList.add('hidden');
}

// ── Wizard Navigation ───────────────────────────────────────

function nextWizardStep() {
  if (wizardCurrentStep >= WIZARD_TOTAL_STEPS) return;
  wizardCurrentStep++;
  updateWizardUI('right');
}

function prevWizardStep() {
  if (wizardCurrentStep <= 1) return;
  wizardCurrentStep--;
  updateWizardUI('left');
}

function updateWizardUI(direction) {
  // Update step title
  const titleEl = document.getElementById('wizard-step-title');
  if (titleEl) titleEl.textContent = `Step ${wizardCurrentStep} of ${WIZARD_TOTAL_STEPS} — ${WIZARD_STEP_TITLES[wizardCurrentStep - 1]}`;

  // Update step dots and lines
  for (let i = 1; i <= WIZARD_TOTAL_STEPS; i++) {
    const dot = document.getElementById(`wizard-dot-${i}`);
    const label = document.getElementById(`wizard-label-${i}`);
    const panel = document.getElementById(`wizard-step-${i}`);

    // Dot states
    dot.classList.remove('active', 'completed');
    label.classList.remove('active', 'completed');
    if (i < wizardCurrentStep) {
      dot.classList.add('completed');
      dot.innerHTML = '<i class="bi bi-check2 text-xs"></i>';
      label.classList.add('completed');
    } else if (i === wizardCurrentStep) {
      dot.classList.add('active');
      dot.textContent = i;
      label.classList.add('active');
    } else {
      dot.textContent = i;
    }

    // Panel visibility
    panel.classList.remove('active', 'slide-left');
    if (i === wizardCurrentStep) {
      panel.classList.add('active');
      if (direction === 'left') panel.classList.add('slide-left');
    }
  }

  // Update connecting lines
  for (let i = 1; i < WIZARD_TOTAL_STEPS; i++) {
    const line = document.getElementById(`wizard-line-${i}`);
    if (i < wizardCurrentStep) {
      line.classList.add('completed');
    } else {
      line.classList.remove('completed');
    }
  }

  // Update footer buttons
  const backBtn = document.getElementById('wizard-back-btn');
  const spacer = document.getElementById('wizard-back-spacer');
  const nextBtn = document.getElementById('wizard-next-btn');
  const saveBtn = document.getElementById('wizard-save-btn');

  if (wizardCurrentStep === 1) {
    backBtn.classList.add('hidden');
    spacer.classList.remove('hidden');
  } else {
    backBtn.classList.remove('hidden');
    spacer.classList.add('hidden');
  }

  if (wizardCurrentStep === WIZARD_TOTAL_STEPS) {
    nextBtn.classList.add('hidden');
    saveBtn.classList.remove('hidden');
  } else {
    nextBtn.classList.remove('hidden');
    saveBtn.classList.add('hidden');
  }
}

// ── Step 1: Duration ────────────────────────────────────────

function selectDurationPreset(days) {
  document.getElementById('sprint-custom-days').value = days;
  updateDurationPresetUI(days);
  updateSprintSettingsPreview(days);
}

function onCustomDaysInput() {
  const input = document.getElementById('sprint-custom-days');
  let val = parseInt(input.value) || 14;
  val = Math.max(1, Math.min(60, val));
  updateDurationPresetUI(val);
  updateSprintSettingsPreview(val);
}

function updateDurationPresetUI(days) {
  document.querySelectorAll('.sprint-preset-btn').forEach(btn => {
    const btnDays = parseInt(btn.dataset.days);
    if (btnDays === days) {
      btn.classList.add('sprint-preset-active');
    } else {
      btn.classList.remove('sprint-preset-active');
    }
  });
}

function updateSprintSettingsPreview(durationDays) {
  const settings = getSprintSettings();
  const origin = new Date(settings.originDate + 'T00:00:00');
  const durationMs = durationDays * 24 * 60 * 60 * 1000;
  const now = new Date();
  const diffMs = now.getTime() - origin.getTime();

  const previewEl = document.getElementById('sprint-settings-preview');

  if (diffMs < 0) {
    previewEl.innerHTML = `
      <div class="text-center py-3">
        <p class="text-sm text-gray-500 dark:text-gray-400">Sprints haven't started yet</p>
        <p class="text-xs text-gray-400 dark:text-gray-500 mt-1">Origin: ${formatDate(settings.originDate)}</p>
      </div>`;
    return;
  }

  const sprintIndex = Math.floor(diffMs / durationMs);
  const rawNumber = sprintIndex + 1;
  const numInput = document.getElementById('sprint-number-input');
  const desiredNum = parseInt(numInput.value) || rawNumber;
  const startDate = new Date(origin.getTime() + sprintIndex * durationMs);
  const endDate = new Date(startDate.getTime() + durationMs);
  const displayEndDate = new Date(endDate.getTime() - 86400000);
  const msRemaining = endDate.getTime() - now.getTime();
  const daysRemaining = Math.ceil(msRemaining / 86400000);
  const durationLabel = durationDays === 7 ? '1 week' : durationDays === 14 ? '2 weeks' : durationDays === 21 ? '3 weeks' : durationDays === 28 ? '4 weeks' : `${durationDays} days`;

  const pausedLabel = settings.paused ? `<span class="sprint-paused-badge ml-2"><i class="bi bi-pause-circle-fill mr-0.5"></i>PAUSED</span>` : '';

  previewEl.innerHTML = `
    <div class="grid grid-cols-2 gap-3">
      <div class="bg-gray-50 dark:bg-gray-900 rounded-xl p-3 text-center">
        <p class="text-2xl font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">#${desiredNum}</p>
        <p class="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase mt-1">Sprint Number</p>
      </div>
      <div class="bg-gray-50 dark:bg-gray-900 rounded-xl p-3 text-center">
        <p class="text-2xl font-extrabold ${daysRemaining <= 3 ? 'text-red-500' : 'text-emerald-500'}">${daysRemaining}d</p>
        <p class="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase mt-1">Days Left${pausedLabel}</p>
      </div>
    </div>
    <div class="mt-3 bg-gray-50 dark:bg-gray-900 rounded-xl p-3">
      <div class="flex items-center justify-between text-xs">
        <span class="text-gray-500 dark:text-gray-400"><i class="bi bi-calendar3 mr-1"></i>${formatDate(startDate.toISOString())} — ${formatDate(displayEndDate.toISOString())}</span>
        <span class="font-semibold text-blue-500">${durationLabel}</span>
      </div>
    </div>`;
}

// ── Step 2: Sprint Dates ────────────────────────────────────

function populateSprintDates() {
  const sprint = getSprintInfo();
  const startInput = document.getElementById('sprint-start-date');
  const endInput = document.getElementById('sprint-end-date');
  const infoEl = document.getElementById('sprint-date-info');

  if (sprint.isActive && sprint.startDate && sprint.displayEndDate) {
    startInput.value = sprint.startDate.substring(0, 10);
    endInput.value = sprint.displayEndDate.substring(0, 10);
    const days = parseInt(document.getElementById('sprint-custom-days').value) || 14;
    infoEl.textContent = `Current sprint runs for ${days} days.`;
  } else {
    const settings = getSprintSettings();
    startInput.value = settings.originDate;
    const endDateMs = new Date(settings.originDate + 'T00:00:00').getTime() + (settings.durationDays - 1) * 86400000;
    endInput.value = new Date(endDateMs).toISOString().substring(0, 10);
    infoEl.textContent = 'Sprint has not started yet.';
  }
}

function onSprintDateChange() {
  const startInput = document.getElementById('sprint-start-date');
  const endInput = document.getElementById('sprint-end-date');
  const infoEl = document.getElementById('sprint-date-info');

  const startVal = startInput.value;
  const endVal = endInput.value;

  if (!startVal || !endVal) {
    infoEl.textContent = 'Please select both dates.';
    return;
  }

  const startMs = new Date(startVal + 'T00:00:00').getTime();
  const endMs = new Date(endVal + 'T00:00:00').getTime();
  const diffDays = Math.round((endMs - startMs) / 86400000) + 1; // inclusive

  if (diffDays <= 0) {
    infoEl.textContent = '⚠ End date must be after start date.';
    infoEl.classList.add('text-red-500');
    infoEl.classList.remove('text-gray-400', 'dark:text-gray-500');
    return;
  }

  infoEl.classList.remove('text-red-500');
  infoEl.classList.add('text-gray-400', 'dark:text-gray-500');

  // Auto-update the custom days input to match
  document.getElementById('sprint-custom-days').value = diffDays;
  updateDurationPresetUI(diffDays);
  updateSprintSettingsPreview(diffDays);

  infoEl.textContent = `Sprint will run for ${diffDays} day${diffDays !== 1 ? 's' : ''} — duration updated automatically.`;
}

// ── Step 3: Defaults & Controls ─────────────────────────────

function setSprintSettingDefault(key, value) {
  currentSprintSettingDefaults[key] = value;
  renderSprintSettingDefaultsUI();
}

function renderSprintSettingDefaultsUI() {
  const keys = [
    { key: 'archiveDone', yesId: 'setting-archive-yes', noId: 'setting-archive-no' },
    { key: 'moveToBacklog', yesId: 'setting-backlog-yes', noId: 'setting-backlog-no' },
    { key: 'generateReport', yesId: 'setting-report-yes', noId: 'setting-report-no' },
  ];

  keys.forEach(({ key, yesId, noId }) => {
    const yesBtn = document.getElementById(yesId);
    const noBtn = document.getElementById(noId);
    if (!yesBtn || !noBtn) return;

    if (currentSprintSettingDefaults[key]) {
      yesBtn.className = 'px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer end-opt-active-yes';
      noBtn.className = 'px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer end-opt-inactive';
    } else {
      yesBtn.className = 'px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer end-opt-inactive';
      noBtn.className = 'px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer end-opt-active-no';
    }
  });
}

function updateWizardPauseButton() {
  const btn = document.getElementById('wizard-pause-btn');
  if (!btn) return;
  const settings = getSprintSettings();
  if (settings.paused) {
    btn.innerHTML = '<i class="bi bi-play-circle-fill text-base"></i><span>Resume Sprint</span>';
    btn.className = 'wizard-danger-btn flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold border-2 border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 cursor-pointer';
  } else {
    btn.innerHTML = '<i class="bi bi-pause-circle-fill text-base"></i><span>Pause Sprint</span>';
    btn.className = 'wizard-danger-btn flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold border-2 border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 cursor-pointer';
  }
}

function wizardPauseSprint() {
  const sprint = getSprintInfo();
  if (!sprint.isActive) return;

  const settings = getSprintSettings();
  if (settings.paused) {
    // Resume
    settings.paused = false;
    settings.pausedAt = null;
    saveSprintSettings(settings);
    processSprintTransitions();
    logActivity('Sprint Resumed', `"${sprint.name}" resumed`);
    showToast(`${sprint.name} resumed`, 'success');
  } else {
    // Pause
    settings.paused = true;
    settings.pausedAt = new Date().toISOString();
    saveSprintSettings(settings);
    logActivity('Sprint Paused', `"${sprint.name}" paused with ${sprint.daysRemaining} day${sprint.daysRemaining !== 1 ? 's' : ''} remaining`);
    showToast(`${sprint.name} paused`, 'warning');
  }

  updateWizardPauseButton();
  renderTaskBoard();
}

function wizardEndSprint() {
  closeSprintSettings();
  openEndSprintModal();
}

// ── Save Sprint Settings ────────────────────────────────────

function saveSprintSettingsFromModal() {
  const daysInput = document.getElementById('sprint-custom-days');
  const numInput = document.getElementById('sprint-number-input');
  const startInput = document.getElementById('sprint-start-date');
  let days = parseInt(daysInput.value) || 14;
  days = Math.max(1, Math.min(60, days));
  let desiredNum = parseInt(numInput.value) || 1;
  desiredNum = Math.max(1, desiredNum);

  const settings = getSprintSettings();
  const oldDays = settings.durationDays;
  const oldOrigin = settings.originDate;

  // Update origin date if the user changed the start date
  const newOriginDate = startInput.value;
  if (newOriginDate && newOriginDate !== oldOrigin) {
    settings.originDate = newOriginDate;
  }

  // Compute the offset needed to make the current sprint match desiredNum
  const origin = new Date(settings.originDate + 'T00:00:00');
  const durationMs = days * 24 * 60 * 60 * 1000;
  const now = new Date();
  const diffMs = now.getTime() - origin.getTime();
  let rawNumber = 1;
  if (diffMs >= 0) {
    rawNumber = Math.floor(diffMs / durationMs) + 1;
  }
  const oldOffset = settings.numberOffset;
  const newOffset = desiredNum - rawNumber;

  settings.durationDays = days;
  settings.numberOffset = newOffset;
  settings.archiveDone = currentSprintSettingDefaults.archiveDone;
  settings.moveToBacklog = currentSprintSettingDefaults.moveToBacklog;
  settings.generateReport = currentSprintSettingDefaults.generateReport;
  saveSprintSettings(settings);

  closeSprintSettings();

  // Re-process sprint transitions with new settings
  processSprintTransitions();
  renderTaskBoard();

  const durationLabel = days === 7 ? '1 week' : days === 14 ? '2 weeks' : days === 21 ? '3 weeks' : days === 28 ? '4 weeks' : `${days} days`;
  const changes = [];
  if (oldDays !== days) changes.push(`duration → ${durationLabel}`);
  if (oldOffset !== newOffset) changes.push(`sprint number → #${desiredNum}`);
  if (oldOrigin !== settings.originDate) changes.push(`origin → ${formatDate(settings.originDate)}`);

  if (changes.length > 0) {
    logActivity('Sprint Settings', `Settings updated: ${changes.join(', ')}`);
    showToast(`Sprint settings saved`, 'success');
  } else {
    showToast('Sprint settings saved', 'info');
  }
}

// ── Delete / End Current Sprint Options ──────────────────────

let currentEndSprintOptions = {
  archiveDone: true,
  moveToBacklog: true,
  generateReport: true,
};

function deleteCurrentSprint() {
  openEndSprintModal();
}

function openEndSprintModal() {
  const sprint = getSprintInfo();
  if (!sprint.isActive) return;

  const settings = getSprintSettings();
  currentEndSprintOptions = {
    archiveDone: settings.archiveDone !== false,
    moveToBacklog: settings.moveToBacklog !== false,
    generateReport: settings.generateReport !== false,
  };

  const titleEl = document.getElementById('end-sprint-title');
  if (titleEl) titleEl.textContent = `End ${sprint.name}`;

  renderEndSprintOptionsUI();

  const modal = document.getElementById('end-sprint-modal');
  if (modal) modal.classList.remove('hidden');
}

function closeEndSprintModal() {
  const modal = document.getElementById('end-sprint-modal');
  if (modal) modal.classList.add('hidden');
}

function setEndSprintOption(key, value) {
  currentEndSprintOptions[key] = value;
  renderEndSprintOptionsUI();
}

function renderEndSprintOptionsUI() {
  const keys = [
    { key: 'archiveDone', yesId: 'end-opt-archive-yes', noId: 'end-opt-archive-no' },
    { key: 'moveToBacklog', yesId: 'end-opt-backlog-yes', noId: 'end-opt-backlog-no' },
    { key: 'generateReport', yesId: 'end-opt-report-yes', noId: 'end-opt-report-no' },
  ];

  keys.forEach(({ key, yesId, noId }) => {
    const yesBtn = document.getElementById(yesId);
    const noBtn = document.getElementById(noId);
    if (!yesBtn || !noBtn) return;

    if (currentEndSprintOptions[key]) {
      yesBtn.className = 'px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer end-opt-active-yes';
      noBtn.className = 'px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer end-opt-inactive';
    } else {
      yesBtn.className = 'px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer end-opt-inactive';
      noBtn.className = 'px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer end-opt-active-no';
    }
  });
}

function confirmEndSprint() {
  closeEndSprintModal();
  executeEndSprint(currentEndSprintOptions);
}

function executeEndSprint(options) {
  const sprint = getSprintInfo();
  if (!sprint.isActive) return;

  const data = getData();
  const now = new Date();

  // Find the active sprint record
  const activeSprint = data.sprints.find(s => s.status === 'active');

  let completed = 0;
  let carriedForward = 0;
  const total = data.tasks.length;

  if (activeSprint) {
    if (options.generateReport) {
      activeSprint.taskSnapshot = data.tasks.map(t => ({
        title: t.title,
        description: t.description || '',
        priority: t.priority,
        status: t.status,
        createdAt: t.createdAt,
      }));
    }

    data.tasks.forEach(task => {
      if (task.status === 'todo' || task.status === 'inprogress') {
        if (options.moveToBacklog) {
          task.status = 'backlog';
          task.updatedAt = now.toISOString();
          carriedForward++;
        }
      } else if (task.status === 'done') {
        completed++;
      }
    });

    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    activeSprint.status = 'completed';
    activeSprint.endDate = now.toISOString();
    activeSprint.totalTasks = total;
    activeSprint.completedTasks = completed;
    activeSprint.carriedForward = options.moveToBacklog ? carriedForward : 0;
    activeSprint.completionPercentage = pct;

    // Remove done tasks if requested
    if (options.archiveDone) {
      data.tasks = data.tasks.filter(t => t.status !== 'done');
    }

    // Remove report entry if requested No
    if (!options.generateReport) {
      data.sprints = data.sprints.filter(s => s.id !== activeSprint.id);
    }

    const choicesSummary = [
      `Archive Done: ${options.archiveDone ? 'Yes' : 'No'}`,
      `Move to Backlog: ${options.moveToBacklog ? 'Yes' : 'No'}`,
      `Generate Report: ${options.generateReport ? 'Yes' : 'No'}`,
    ];

    logActivity('Sprint Deleted', `"${sprint.name}" ended manually (${choicesSummary.join(', ')})`);
  }

  saveDataImmediate(data);

  // Unpause if paused
  const settings = getSprintSettings();
  if (settings.paused) {
    settings.paused = false;
    settings.pausedAt = null;
    saveSprintSettings(settings);
  }

  // Re-process to create next sprint
  processSprintTransitions();
  renderTaskBoard();

  showToast(`${sprint.name} ended`, 'info');
}

// ── Helpers ─────────────────────────────────────────────────

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
