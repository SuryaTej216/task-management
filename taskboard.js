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
// Sprint 1 starts March 8, 2026. Each sprint is exactly 2 weeks.

const SPRINT_ORIGIN = new Date('2026-03-08T00:00:00');
const SPRINT_DURATION_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

function getSprintInfo(date = new Date()) {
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
      isActive: false,
    };
  }
  const sprintIndex = Math.floor(diffMs / SPRINT_DURATION_MS);
  const sprintNumber = sprintIndex + 1;
  const startDate = new Date(SPRINT_ORIGIN.getTime() + sprintIndex * SPRINT_DURATION_MS);
  const endDate = new Date(startDate.getTime() + SPRINT_DURATION_MS);
  // Display end date is the last day of the sprint (endDate - 1 day)
  const displayEndDate = new Date(endDate.getTime() - 86400000);
  const msRemaining = endDate.getTime() - date.getTime();
  const daysRemaining = Math.ceil(msRemaining / 86400000);

  return {
    number: sprintNumber,
    name: `Sprint ${sprintNumber}`,
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    displayEndDate: displayEndDate.toISOString(),
    daysRemaining,
    isActive: true,
  };
}

function processSprintTransitions() {
  const data = getData();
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

  activeOldSprints.forEach(sprint => {
    let completed = 0;
    let carriedForward = 0;
    const total = data.tasks.length;

    // Snapshot tasks for the report
    sprint.taskSnapshot = data.tasks.map(t => ({
      title: t.title,
      description: t.description || '',
      priority: t.priority,
      status: t.status,
      createdAt: t.createdAt,
    }));

    data.tasks.forEach(task => {
      if (task.status === 'todo' || task.status === 'inprogress') {
        task.status = 'backlog';
        task.updatedAt = now.toISOString();
        carriedForward++;
      } else if (task.status === 'done') {
        completed++;
      }
    });

    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    sprint.status = 'completed';
    if (!sprint.endDate) sprint.endDate = now.toISOString();
    sprint.totalTasks = total;
    sprint.completedTasks = completed;
    sprint.carriedForward = carriedForward;
    sprint.completionPercentage = pct;

    // Remove done tasks (preserved in snapshot)
    data.tasks = data.tasks.filter(t => t.status !== 'done');

    logActivity('Sprint Ended', `"${sprint.name}" auto-completed — ${completed}/${total} tasks done (${pct}%). Done tasks archived.`);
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

  if (!sprint.isActive) {
    indicator.innerHTML = `<span class="text-gray-400">Sprints begin ${formatDate(sprint.endDate.toISOString ? sprint.endDate.toISOString() : sprint.endDate)}</span>`;
    return;
  }

  indicator.innerHTML = `
    <span class="inline-flex items-center gap-2 flex-wrap">
      <span class="inline-flex items-center gap-1.5">
        <span class="w-2 h-2 rounded-full bg-emerald-500 sprint-active"></span>
        <span class="font-semibold text-emerald-600 dark:text-emerald-400">${sprint.name}</span>
      </span>
      <span class="text-gray-400">•</span>
      <span><i class="bi bi-calendar3 text-gray-400 mr-1"></i>${formatDate(sprint.startDate)} — ${formatDate(sprint.displayEndDate)}</span>
      <span class="text-gray-400">•</span>
      <span class="inline-flex items-center gap-1 font-semibold ${sprint.daysRemaining <= 3 ? 'text-red-500' : 'text-blue-500'}">
        <i class="bi bi-hourglass-split"></i>${sprint.daysRemaining}d left
      </span>
    </span>`;
}

// ── Helpers ─────────────────────────────────────────────────

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
