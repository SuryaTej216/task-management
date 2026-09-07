// ============================================================
// TaskFlow — Archive Logic
// ============================================================

let currentSection = 'logs';

document.addEventListener('DOMContentLoaded', () => {
  renderArchive();
});

function showSection(section) {
  currentSection = section;
  const logsEl = document.getElementById('section-logs');
  const sprintsEl = document.getElementById('section-sprints');
  const tabLogs = document.getElementById('tab-logs');
  const tabSprints = document.getElementById('tab-sprints');

  if (section === 'logs') {
    logsEl.classList.remove('hidden');
    sprintsEl.classList.add('hidden');
    tabLogs.classList.add('active');
    tabSprints.classList.remove('active');
  } else {
    logsEl.classList.add('hidden');
    sprintsEl.classList.remove('hidden');
    tabLogs.classList.remove('active');
    tabSprints.classList.add('active');
  }
}

function renderArchive() {
  renderLogs();
  renderSprints();
}

// ── Activity Logs ───────────────────────────────────────────

function renderLogs() {
  const data = getData();
  const logs = data.activityLogs || [];
  const container = document.getElementById('logs-container');
  const emptyEl = document.getElementById('logs-empty');

  if (logs.length === 0) {
    container.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }
  emptyEl.classList.add('hidden');

  // Group logs by date
  const grouped = {};
  logs.forEach(log => {
    const dateKey = new Date(log.timestamp).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    if (!grouped[dateKey]) grouped[dateKey] = [];
    grouped[dateKey].push(log);
  });

  let html = '';
  for (const [date, items] of Object.entries(grouped)) {
    html += `
      <div class="mb-6">
        <div class="flex items-center gap-3 mb-4">
          <div class="h-px flex-1 bg-gray-200 dark:bg-gray-800"></div>
          <span class="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">${date}</span>
          <div class="h-px flex-1 bg-gray-200 dark:bg-gray-800"></div>
        </div>
        <div class="space-y-3">
          ${items.map(log => renderLogItem(log)).join('')}
        </div>
      </div>`;
  }
  container.innerHTML = html;
}

function renderLogItem(log) {
  const iconMap = {
    'Task Created':    { icon: '<i class="bi bi-plus-circle-fill"></i>',       bg: 'bg-emerald-100 dark:bg-emerald-900/40', text: 'text-emerald-600 dark:text-emerald-400' },
    'Task Updated':    { icon: '<i class="bi bi-pencil-square"></i>',          bg: 'bg-blue-100 dark:bg-blue-900/40',       text: 'text-blue-600 dark:text-blue-400' },
    'Task Deleted':    { icon: '<i class="bi bi-trash3-fill"></i>',            bg: 'bg-red-100 dark:bg-red-900/40',         text: 'text-red-600 dark:text-red-400' },
    'Task Archived':   { icon: '<i class="bi bi-box-arrow-in-down"></i>',      bg: 'bg-teal-100 dark:bg-teal-900/40',       text: 'text-teal-600 dark:text-teal-400' },
    'Status Changed':  { icon: '<i class="bi bi-arrow-repeat"></i>',           bg: 'bg-amber-100 dark:bg-amber-900/40',     text: 'text-amber-600 dark:text-amber-400' },
    'Task Moved':      { icon: '<i class="bi bi-arrow-right-circle-fill"></i>',bg: 'bg-indigo-100 dark:bg-indigo-900/40',    text: 'text-indigo-600 dark:text-indigo-400' },
    'Sprint Started':  { icon: '<i class="bi bi-play-circle-fill"></i>',       bg: 'bg-emerald-100 dark:bg-emerald-900/40', text: 'text-emerald-600 dark:text-emerald-400' },
    'Sprint Ended':    { icon: '<i class="bi bi-stop-circle-fill"></i>',       bg: 'bg-purple-100 dark:bg-purple-900/40',   text: 'text-purple-600 dark:text-purple-400' },
    'Sprint Paused':   { icon: '<i class="bi bi-pause-circle-fill"></i>',      bg: 'bg-amber-100 dark:bg-amber-900/40',     text: 'text-amber-600 dark:text-amber-400' },
    'Sprint Resumed':  { icon: '<i class="bi bi-play-circle-fill"></i>',       bg: 'bg-emerald-100 dark:bg-emerald-900/40', text: 'text-emerald-600 dark:text-emerald-400' },
    'Sprint Deleted':  { icon: '<i class="bi bi-x-circle-fill"></i>',          bg: 'bg-red-100 dark:bg-red-900/40',         text: 'text-red-600 dark:text-red-400' },
    'Sprint Settings': { icon: '<i class="bi bi-gear-fill"></i>',              bg: 'bg-cyan-100 dark:bg-cyan-900/40',       text: 'text-cyan-600 dark:text-cyan-400' },
    'Export':          { icon: '<i class="bi bi-cloud-download-fill"></i>',     bg: 'bg-sky-100 dark:bg-sky-900/40',         text: 'text-sky-600 dark:text-sky-400' },
    'Import':          { icon: '<i class="bi bi-cloud-upload-fill"></i>',       bg: 'bg-violet-100 dark:bg-violet-900/40',   text: 'text-violet-600 dark:text-violet-400' },
    'PDF Downloaded':  { icon: '<i class="bi bi-file-earmark-pdf-fill"></i>',   bg: 'bg-rose-100 dark:bg-rose-900/40',       text: 'text-rose-600 dark:text-rose-400' },
  };

  const meta = iconMap[log.action] || iconMap['Task Updated'];
  const time = new Date(log.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  return `
    <div class="timeline-item animate-slideUp">
      <div class="absolute left-0 w-8 h-8 rounded-full ${meta.bg} flex items-center justify-center ${meta.text}">
        ${meta.icon}
      </div>
      <div class="bg-white dark:bg-gray-900 rounded-xl border border-gray-200/80 dark:border-gray-800 px-4 py-3">
        <div class="flex items-center justify-between">
          <span class="text-sm font-bold text-gray-900 dark:text-white">${log.action}</span>
          <span class="text-xs text-gray-400 dark:text-gray-500">${time}</span>
        </div>
        ${log.details ? `<p class="text-xs text-gray-500 dark:text-gray-400 mt-1">${escapeHtml(log.details)}</p>` : ''}
      </div>
    </div>`;
}

// ── Sprint Archive ──────────────────────────────────────────

/**
 * Get inclusive display end date (endDate minus 1 day) for user-facing display.
 * Sprint 1: Mar 8 — Mar 21 (not Mar 22)
 */
function getDisplayEndDate(endDateStr) {
  if (!endDateStr) return '—';
  const d = new Date(endDateStr);
  d.setDate(d.getDate() - 1);
  return d.toISOString();
}

function renderSprints() {
  const data = getData();
  const completed = (data.sprints || []).filter(s => s.status === 'completed').sort((a, b) => new Date(b.endDate) - new Date(a.endDate));
  const container = document.getElementById('sprints-container');
  const emptyEl = document.getElementById('sprints-empty');

  if (completed.length === 0) {
    container.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }
  emptyEl.classList.add('hidden');

  container.innerHTML = completed.map((sprint, idx) => {
    const pct = sprint.completionPercentage || 0;
    const perfClass = pct >= 80 ? 'perf-excellent' : pct >= 60 ? 'perf-good' : pct >= 40 ? 'perf-average' : 'perf-poor';
    const perfLabel = pct >= 80 ? 'Excellent' : pct >= 60 ? 'Good' : pct >= 40 ? 'Average' : 'Needs Improvement';
    const duration = getDurationString(sprint.startDate, sprint.endDate);
    const displayEnd = getDisplayEndDate(sprint.endDate);

    // Extract sprint number from name (e.g. 'Sprint 14' -> 14)
    const sprintNumMatch = sprint.name.match(/\d+/);
    const sprintNum = sprintNumMatch ? sprintNumMatch[0] : (completed.length - idx);

    return `
      <div class="card-hover bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 p-6 animate-slideUp">
        <!-- Header -->
        <div class="flex items-start justify-between mb-4">
          <div class="flex items-center gap-3">
            <span class="sprint-number-badge-lg">#${sprintNum}</span>
            <div>
              <h3 class="text-lg font-bold text-gray-900 dark:text-white"><i class="bi bi-lightning-charge-fill text-amber-500 mr-1"></i>${escapeHtml(sprint.name)}</h3>
              <p class="text-xs text-gray-400 dark:text-gray-500 mt-1 flex items-center gap-1.5">
                <i class="bi bi-calendar3"></i>
                ${formatDate(sprint.startDate)} — ${formatDate(displayEnd)} <span class="text-gray-300 dark:text-gray-600">•</span> ${duration}
              </p>
            </div>
          </div>
          <span class="text-xs font-bold px-2.5 py-1 rounded-lg ${perfClass}"><i class="bi bi-trophy-fill mr-1"></i>${perfLabel}</span>
        </div>

        <!-- Progress Bar -->
        <div class="mb-4">
          <div class="flex items-center justify-between mb-1.5">
            <span class="text-xs font-semibold text-gray-500 dark:text-gray-400"><i class="bi bi-bar-chart-fill mr-1"></i>Completion</span>
            <span class="text-xs font-extrabold text-gray-900 dark:text-white">${pct}%</span>
          </div>
          <div class="w-full h-2.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
            <div class="h-full rounded-full transition-all duration-700 ${pct >= 80 ? 'bg-emerald-500' : pct >= 60 ? 'bg-blue-500' : pct >= 40 ? 'bg-amber-500' : 'bg-red-500'}" style="width: ${pct}%"></div>
          </div>
        </div>

        <!-- Metrics Grid -->
        <div class="grid grid-cols-3 gap-3 mb-5">
          <div class="text-center bg-gray-50 dark:bg-gray-800 rounded-xl px-3 py-2.5">
            <p class="text-lg font-extrabold text-gray-900 dark:text-white">${sprint.totalTasks}</p>
            <p class="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase"><i class="bi bi-list-task mr-0.5"></i>Total</p>
          </div>
          <div class="text-center bg-emerald-50 dark:bg-emerald-900/20 rounded-xl px-3 py-2.5">
            <p class="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">${sprint.completedTasks}</p>
            <p class="text-[10px] font-semibold text-emerald-500 dark:text-emerald-500 uppercase"><i class="bi bi-check-circle-fill mr-0.5"></i>Done</p>
          </div>
          <div class="text-center bg-amber-50 dark:bg-amber-900/20 rounded-xl px-3 py-2.5">
            <p class="text-lg font-extrabold text-amber-600 dark:text-amber-400">${sprint.carriedForward}</p>
            <p class="text-[10px] font-semibold text-amber-500 dark:text-amber-500 uppercase"><i class="bi bi-arrow-right-circle mr-0.5"></i>Carried</p>
          </div>
        </div>

        <!-- Card Action -->
        <button onclick="openSprintModal('${sprint.id}')" class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-sm shadow-blue-500/25 hover:shadow-lg hover:shadow-blue-500/30 transition-all cursor-pointer">
          <i class="bi bi-eye-fill"></i>
          View Sprint Report
        </button>
      </div>`;
  }).join('');
}

function openSprintModal(sprintId) {
  const data = getData();
  const sprint = data.sprints.find(s => s.id === sprintId);
  if (!sprint) return;

  const modal = document.getElementById('view-sprint-modal');
  const sprintNumMatch = sprint.name.match(/\d+/);
  const sprintNum = sprintNumMatch ? sprintNumMatch[0] : '—';
  const displayEnd = getDisplayEndDate(sprint.endDate);
  const pct = sprint.completionPercentage || 0;
  const tasks = sprint.taskSnapshot || [];

  document.getElementById('view-sprint-badge').textContent = `#${sprintNum}`;
  document.getElementById('view-sprint-title').textContent = sprint.name;
  document.getElementById('view-sprint-dates').textContent = `${formatDate(sprint.startDate)} — ${formatDate(displayEnd)}`;

  const bodyEl = document.getElementById('view-sprint-body');

  const taskRowsHtml = tasks.length > 0 ? tasks.map((t, idx) => `
    <tr class="${idx % 2 === 0 ? 'bg-white dark:bg-gray-900' : 'bg-gray-50/50 dark:bg-gray-800/50'} text-xs">
      <td class="px-3 py-2.5 font-bold text-gray-500 dark:text-gray-400 text-center">${idx + 1}</td>
      <td class="px-4 py-2.5 font-bold text-gray-900 dark:text-white">${escapeHtml(t.title)}</td>
      <td class="px-3 py-2.5 text-center">
        <span class="px-2.5 py-1 text-[10px] font-bold rounded-md uppercase ${t.priority === 'critical' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : t.priority === 'high' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' : t.priority === 'medium' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' : 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400'}">${t.priority}</span>
      </td>
      <td class="px-3 py-2.5 text-center">
        <span class="px-2.5 py-1 text-[10px] font-bold rounded-md uppercase ${t.status === 'done' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : t.status === 'inprogress' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400'}">${t.status}</span>
      </td>
    </tr>
  `).join('') : `<tr><td colspan="4" class="px-4 py-8 text-center text-xs text-gray-400">No task snapshot recorded for this sprint.</td></tr>`;

  bodyEl.innerHTML = `
    <!-- Metric Overview Cards -->
    <div class="grid grid-cols-4 gap-3">
      <div class="bg-gray-50 dark:bg-gray-900 rounded-xl p-3.5 text-center border border-gray-200 dark:border-gray-800">
        <p class="text-xl font-extrabold text-gray-900 dark:text-white">${sprint.totalTasks}</p>
        <p class="text-[10px] font-semibold text-gray-400 uppercase mt-0.5">Total Tasks</p>
      </div>
      <div class="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-3.5 text-center border border-emerald-200 dark:border-emerald-800/40">
        <p class="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">${sprint.completedTasks}</p>
        <p class="text-[10px] font-semibold text-emerald-500 uppercase mt-0.5">Completed</p>
      </div>
      <div class="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-3.5 text-center border border-amber-200 dark:border-amber-800/40">
        <p class="text-xl font-extrabold text-amber-600 dark:text-amber-400">${sprint.carriedForward}</p>
        <p class="text-[10px] font-semibold text-amber-500 uppercase mt-0.5">Carried Forward</p>
      </div>
      <div class="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-3.5 text-center border border-blue-200 dark:border-blue-800/40">
        <p class="text-xl font-extrabold text-blue-600 dark:text-blue-400">${pct}%</p>
        <p class="text-[10px] font-semibold text-blue-500 uppercase mt-0.5">Completion Rate</p>
      </div>
    </div>

    <!-- Progress Bar -->
    <div>
      <div class="flex items-center justify-between text-xs mb-1 font-semibold">
        <span class="text-gray-600 dark:text-gray-300">Sprint Goal Completion</span>
        <span class="text-blue-600 dark:text-blue-400 font-bold">${pct}%</span>
      </div>
      <div class="w-full h-3 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
        <div class="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full" style="width: ${pct}%"></div>
      </div>
    </div>

    <!-- Task Audit Table -->
    <div>
      <h4 class="text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
        <i class="bi bi-list-check"></i>Task Audit Snapshot (${tasks.length})
      </h4>
      <div class="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden shadow-sm">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-gray-100 dark:bg-gray-800 text-[11px] font-bold text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700">
              <th class="px-3 py-2.5 w-12 text-center">#</th>
              <th class="px-4 py-2.5">Task Title</th>
              <th class="px-3 py-2.5 text-center w-28">Priority</th>
              <th class="px-3 py-2.5 text-center w-28">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200 dark:divide-gray-800">
            ${taskRowsHtml}
          </tbody>
        </table>
      </div>
    </div>
  `;

  modal.classList.remove('hidden');
}

function closeSprintModal() {
  document.getElementById('view-sprint-modal').classList.add('hidden');
}

// ── Duration Helper ─────────────────────────────────────────

function getDurationString(start, end) {
  if (!start || !end) return '—';
  const diffMs = new Date(end) - new Date(start);
  const days = Math.floor(diffMs / 86400000);
  const hours = Math.floor((diffMs % 86400000) / 3600000);
  if (days > 0) return `${days}d ${hours}h`;
  return `${hours}h`;
}

// ── Helpers ─────────────────────────────────────────────────

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
