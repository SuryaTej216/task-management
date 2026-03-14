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
    'Task Created':   { icon: '<i class="bi bi-plus-circle-fill"></i>',       bg: 'bg-emerald-100 dark:bg-emerald-900/40', text: 'text-emerald-600 dark:text-emerald-400' },
    'Task Updated':   { icon: '<i class="bi bi-pencil-square"></i>',          bg: 'bg-blue-100 dark:bg-blue-900/40',       text: 'text-blue-600 dark:text-blue-400' },
    'Task Deleted':   { icon: '<i class="bi bi-trash3-fill"></i>',            bg: 'bg-red-100 dark:bg-red-900/40',         text: 'text-red-600 dark:text-red-400' },
    'Task Archived':  { icon: '<i class="bi bi-box-arrow-in-down"></i>',      bg: 'bg-teal-100 dark:bg-teal-900/40',       text: 'text-teal-600 dark:text-teal-400' },
    'Status Changed': { icon: '<i class="bi bi-arrow-repeat"></i>',           bg: 'bg-amber-100 dark:bg-amber-900/40',     text: 'text-amber-600 dark:text-amber-400' },
    'Task Moved':     { icon: '<i class="bi bi-arrow-right-circle-fill"></i>',bg: 'bg-indigo-100 dark:bg-indigo-900/40',    text: 'text-indigo-600 dark:text-indigo-400' },
    'Sprint Started': { icon: '<i class="bi bi-play-circle-fill"></i>',       bg: 'bg-emerald-100 dark:bg-emerald-900/40', text: 'text-emerald-600 dark:text-emerald-400' },
    'Sprint Ended':   { icon: '<i class="bi bi-stop-circle-fill"></i>',       bg: 'bg-purple-100 dark:bg-purple-900/40',   text: 'text-purple-600 dark:text-purple-400' },
    'Export':         { icon: '<i class="bi bi-cloud-download-fill"></i>',     bg: 'bg-sky-100 dark:bg-sky-900/40',         text: 'text-sky-600 dark:text-sky-400' },
    'Import':         { icon: '<i class="bi bi-cloud-upload-fill"></i>',       bg: 'bg-violet-100 dark:bg-violet-900/40',   text: 'text-violet-600 dark:text-violet-400' },
    'PDF Downloaded': { icon: '<i class="bi bi-file-earmark-pdf-fill"></i>',   bg: 'bg-rose-100 dark:bg-rose-900/40',       text: 'text-rose-600 dark:text-rose-400' },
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

  container.innerHTML = completed.map(sprint => {
    const pct = sprint.completionPercentage || 0;
    const perfClass = pct >= 80 ? 'perf-excellent' : pct >= 60 ? 'perf-good' : pct >= 40 ? 'perf-average' : 'perf-poor';
    const perfLabel = pct >= 80 ? 'Excellent' : pct >= 60 ? 'Good' : pct >= 40 ? 'Average' : 'Needs Improvement';
    const duration = getDurationString(sprint.startDate, sprint.endDate);
    const displayEnd = getDisplayEndDate(sprint.endDate);

    return `
      <div class="card-hover bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 p-6 animate-slideUp">
        <!-- Header -->
        <div class="flex items-start justify-between mb-4">
          <div>
            <h3 class="text-lg font-bold text-gray-900 dark:text-white"><i class="bi bi-lightning-charge-fill text-amber-500 mr-1"></i>${escapeHtml(sprint.name)}</h3>
            <p class="text-xs text-gray-400 dark:text-gray-500 mt-1 flex items-center gap-1.5">
              <i class="bi bi-calendar3"></i>
              ${formatDate(sprint.startDate)} — ${formatDate(displayEnd)} <span class="text-gray-300 dark:text-gray-600">•</span> ${duration}
            </p>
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

        <!-- Download PDF -->
        <button onclick="downloadSprintPdf('${sprint.id}')" class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-sm shadow-blue-500/25 hover:shadow-lg hover:shadow-blue-500/30 transition-all cursor-pointer">
          <i class="bi bi-file-earmark-pdf-fill"></i>
          Download PDF Report
        </button>
      </div>`;
  }).join('');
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

// ═════════════════════════════════════════════════════════════
// ══   COMPREHENSIVE PDF REPORT GENERATION                  ══
// ═════════════════════════════════════════════════════════════

function downloadSprintPdf(sprintId) {
  const data = getData();
  const sprint = data.sprints.find(s => s.id === sprintId);
  if (!sprint) { showToast('Sprint not found', 'error'); return; }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentW = pageW - margin * 2;

  // Inclusive display end date
  const displayEndDate = getDisplayEndDate(sprint.endDate);

  const tasks = sprint.taskSnapshot || [];
  const pct = sprint.completionPercentage || 0;
  const perfLabel = pct >= 80 ? 'Excellent Performance' : pct >= 60 ? 'Good Performance' : pct >= 40 ? 'Average Performance' : 'Needs Improvement';
  const perfColor = pct >= 80 ? [16, 185, 129] : pct >= 60 ? [59, 130, 246] : pct >= 40 ? [245, 158, 11] : [239, 68, 68];
  const barColor = pct >= 80 ? [16, 185, 129] : pct >= 60 ? [59, 130, 246] : pct >= 40 ? [245, 158, 11] : [239, 68, 68];

  // Priority/Status helpers
  const priorityColors = {
    low:      { r: 14, g: 165, b: 233, label: 'Low',      bg: [224, 242, 254] },
    medium:   { r: 59, g: 130, b: 246, label: 'Medium',   bg: [219, 234, 254] },
    high:     { r: 249, g: 115, b: 22, label: 'High',     bg: [255, 237, 213] },
    critical: { r: 239, g: 68, b: 68,  label: 'Critical', bg: [254, 226, 226] },
  };
  const statusColors = {
    todo:       { r: 59, g: 130, b: 246, label: 'Todo',        bg: [219, 234, 254] },
    inprogress: { r: 245, g: 158, b: 11, label: 'In Progress', bg: [254, 243, 199] },
    done:       { r: 16, g: 185, b: 129, label: 'Done',        bg: [209, 250, 229] },
    backlog:    { r: 99, g: 102, b: 241, label: 'Backlog',     bg: [224, 231, 255] },
  };

  // ════════════════════════════════════════════════════════════
  // PAGE 1 — COVER PAGE
  // ════════════════════════════════════════════════════════════

  // Full-page gradient header
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, pageW, 110, 'F');
  // Darker accent strip
  doc.setFillColor(30, 64, 175);
  doc.rect(0, 100, pageW, 10, 'F');

  // ── Draw TaskFlow Logo ──
  drawLogo(doc, margin, 18, 1.2);

  // "Sprint Report" subtitle
  doc.setFontSize(13);
  doc.setTextColor(191, 219, 254);
  doc.setFont(undefined, 'normal');
  doc.text('SPRINT REPORT', margin + 42, 31);

  // Sprint title large
  doc.setFontSize(32);
  doc.setTextColor(255, 255, 255);
  doc.setFont(undefined, 'bold');
  doc.text(sprint.name, margin, 60);

  // Date range
  doc.setFontSize(13);
  doc.setTextColor(191, 219, 254);
  doc.setFont(undefined, 'normal');
  doc.text(`${formatDate(sprint.startDate)}  —  ${formatDate(displayEndDate)}`, margin, 75);

  // Duration badge
  const duration = getDurationString(sprint.startDate, sprint.endDate);
  doc.setFontSize(10);
  doc.text(`Duration: ${duration}`, margin, 90);

  // Performance badge on right
  doc.setFillColor(...perfColor);
  const perfBadgeW = doc.getTextWidth(perfLabel) + 16;
  doc.roundedRect(pageW - margin - perfBadgeW, 55, perfBadgeW, 12, 6, 6, 'F');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.setFont(undefined, 'bold');
  doc.text(perfLabel, pageW - margin - perfBadgeW / 2, 63, { align: 'center' });

  let y = 130;

  // ── Report Info Box ──
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentW, 30, 4, 4, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentW, 30, 4, 4, 'S');

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.setFont(undefined, 'normal');
  doc.text('Report Generated:', margin + 6, y + 12);
  doc.text('Application:', margin + 6, y + 22);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(formatDateTime(new Date().toISOString()), margin + 50, y + 12);
  doc.text('TaskFlow — Sprint Management System', margin + 40, y + 22);

  y += 45;

  // ════════════════════════════════════════════════════════════
  // SECTION: EXECUTIVE SUMMARY
  // ════════════════════════════════════════════════════════════
  y = drawSectionHeader(doc, 'Executive Summary', margin, y, contentW);

  // Auto-generated summary paragraph
  const summaryText = generateSummaryText(sprint, tasks, pct, perfLabel, displayEndDate);
  doc.setFontSize(9.5);
  doc.setTextColor(55, 65, 81);
  doc.setFont(undefined, 'normal');
  const summaryLines = doc.splitTextToSize(summaryText, contentW);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 5 + 8;

  // ── KPI Metric Cards ──
  const kpiW = (contentW - 15) / 4;
  const kpis = [
    { label: 'TOTAL TASKS',     value: sprint.totalTasks.toString(),            color: [71, 85, 105],   bg: [241, 245, 249], accent: [100, 116, 139] },
    { label: 'COMPLETED',       value: sprint.completedTasks.toString(),        color: [5, 150, 105],   bg: [209, 250, 229], accent: [16, 185, 129]  },
    { label: 'CARRIED FORWARD', value: sprint.carriedForward.toString(),        color: [180, 83, 9],    bg: [254, 243, 199], accent: [245, 158, 11]  },
    { label: 'COMPLETION',      value: `${pct}%`,                              color: perfColor,       bg: [219, 234, 254], accent: perfColor         },
  ];

  kpis.forEach((kpi, i) => {
    const x = margin + i * (kpiW + 5);
    // Card background
    doc.setFillColor(...kpi.bg);
    doc.roundedRect(x, y, kpiW, 38, 4, 4, 'F');
    // Accent line at top
    doc.setFillColor(...kpi.accent);
    doc.rect(x, y, kpiW, 3, 'F');
    // Value
    doc.setFontSize(22);
    doc.setTextColor(...kpi.color);
    doc.setFont(undefined, 'bold');
    doc.text(kpi.value, x + kpiW / 2, y + 20, { align: 'center' });
    // Label
    doc.setFontSize(6);
    doc.setTextColor(100, 116, 139);
    doc.setFont(undefined, 'bold');
    doc.text(kpi.label, x + kpiW / 2, y + 32, { align: 'center' });
  });
  y += 50;

  // ── Progress Bar ──
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.setFont(undefined, 'bold');
  doc.text('Overall Progress', margin, y);
  doc.setFontSize(10);
  doc.text(`${pct}%`, margin + contentW, y, { align: 'right' });
  y += 5;

  doc.setFillColor(226, 232, 240);
  doc.roundedRect(margin, y, contentW, 8, 4, 4, 'F');
  const fillW = Math.max(0, (pct / 100) * contentW);
  if (fillW > 0) {
    doc.setFillColor(...barColor);
    doc.roundedRect(margin, y, fillW, 8, 4, 4, 'F');
  }
  y += 18;

  // Performance rating
  doc.setFillColor(...perfColor);
  const ratingW = doc.getTextWidth(`★  ${perfLabel}`) * 1.2 + 20;
  doc.roundedRect(margin, y, ratingW, 10, 5, 5, 'F');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.setFont(undefined, 'bold');
  doc.text(`★  ${perfLabel}`, margin + ratingW / 2, y + 7, { align: 'center' });
  y += 22;

  // ════════════════════════════════════════════════════════════
  // PAGE 2+ — TASK BREAKDOWN BY STATUS
  // ════════════════════════════════════════════════════════════
  if (tasks.length > 0) {
    y = checkPageBreak(doc, y, 60, pageH, margin);
    y = drawSectionHeader(doc, 'Task Breakdown by Status', margin, y, contentW);

    const statusGroups = [
      { key: 'done',       label: 'Completed',   icon: '✓', color: statusColors.done },
      { key: 'inprogress', label: 'In Progress',  icon: '▶', color: statusColors.inprogress },
      { key: 'todo',       label: 'Todo',         icon: '○', color: statusColors.todo },
      { key: 'backlog',    label: 'Backlog',       icon: '◆', color: statusColors.backlog },
    ];

    statusGroups.forEach(group => {
      const groupTasks = tasks.filter(t => t.status === group.key);
      if (groupTasks.length === 0) return;

      y = checkPageBreak(doc, y, 30, pageH, margin);

      const groupPct = tasks.length > 0 ? Math.round((groupTasks.length / tasks.length) * 100) : 0;

      // Group header bar
      doc.setFillColor(...group.color.bg);
      doc.roundedRect(margin, y, contentW, 12, 3, 3, 'F');
      doc.setFillColor(group.color.r, group.color.g, group.color.b);
      doc.rect(margin, y, 4, 12, 'F');

      doc.setFontSize(9);
      doc.setTextColor(group.color.r, group.color.g, group.color.b);
      doc.setFont(undefined, 'bold');
      doc.text(`${group.icon}  ${group.label}`, margin + 8, y + 8);

      doc.setTextColor(100, 116, 139);
      doc.setFont(undefined, 'normal');
      doc.text(`${groupTasks.length} task${groupTasks.length !== 1 ? 's' : ''} (${groupPct}%)`, margin + contentW - 5, y + 8, { align: 'right' });
      y += 16;

      // List tasks in this group
      groupTasks.forEach((task, idx) => {
        y = checkPageBreak(doc, y, 18, pageH, margin);

        // Alternating background
        if (idx % 2 === 0) {
          doc.setFillColor(248, 250, 252);
          doc.rect(margin + 4, y - 3, contentW - 4, 14, 'F');
        }

        // Bullet
        doc.setFillColor(group.color.r, group.color.g, group.color.b);
        doc.circle(margin + 8, y + 3, 1.5, 'F');

        // Title
        doc.setFontSize(8.5);
        doc.setTextColor(30, 41, 59);
        doc.setFont(undefined, 'bold');
        const truncTitle = task.title.length > 45 ? task.title.substring(0, 45) + '...' : task.title;
        doc.text(truncTitle, margin + 14, y + 4);

        // Priority badge
        const pc = priorityColors[task.priority] || priorityColors.medium;
        doc.setFillColor(pc.r, pc.g, pc.b);
        doc.roundedRect(margin + contentW - 45, y - 1, 22, 7, 3, 3, 'F');
        doc.setFontSize(5.5);
        doc.setTextColor(255, 255, 255);
        doc.setFont(undefined, 'bold');
        doc.text(pc.label.toUpperCase(), margin + contentW - 34, y + 4, { align: 'center' });

        // Date
        doc.setFontSize(6.5);
        doc.setTextColor(148, 163, 184);
        doc.setFont(undefined, 'normal');
        doc.text(formatDate(task.createdAt), margin + contentW - 18, y + 4);

        y += 12;
      });

      y += 6;
    });
  }

  // ════════════════════════════════════════════════════════════
  // TASK BREAKDOWN BY PRIORITY
  // ════════════════════════════════════════════════════════════
  if (tasks.length > 0) {
    y = checkPageBreak(doc, y, 70, pageH, margin);
    y = drawSectionHeader(doc, 'Task Breakdown by Priority', margin, y, contentW);

    const priorityOrder = ['critical', 'high', 'medium', 'low'];
    const pCounts = {};
    priorityOrder.forEach(p => { pCounts[p] = tasks.filter(t => t.priority === p).length; });
    const maxCount = Math.max(...Object.values(pCounts), 1);

    // Horizontal bar chart
    priorityOrder.forEach(p => {
      y = checkPageBreak(doc, y, 16, pageH, margin);
      const pc = priorityColors[p] || priorityColors.medium;
      const count = pCounts[p];
      const barPercent = (count / maxCount);

      // Label
      doc.setFontSize(8);
      doc.setTextColor(55, 65, 81);
      doc.setFont(undefined, 'bold');
      doc.text(pc.label, margin, y + 5);

      // Bar background
      const barX = margin + 25;
      const barMaxW = contentW - 50;
      doc.setFillColor(241, 245, 249);
      doc.roundedRect(barX, y, barMaxW, 8, 4, 4, 'F');

      // Bar fill
      const barFillW = Math.max(barPercent * barMaxW, count > 0 ? 8 : 0);
      if (barFillW > 0) {
        doc.setFillColor(pc.r, pc.g, pc.b);
        doc.roundedRect(barX, y, barFillW, 8, 4, 4, 'F');
      }

      // Count label
      doc.setFontSize(8);
      doc.setTextColor(55, 65, 81);
      doc.setFont(undefined, 'bold');
      doc.text(`${count}`, barX + barMaxW + 5, y + 5.5);

      y += 14;
    });

    // Priority summary line
    y += 4;
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.setFont(undefined, 'normal');
    const critCount = pCounts.critical || 0;
    const highCount = pCounts.high || 0;
    doc.text(`${critCount + highCount} high-priority task${critCount + highCount !== 1 ? 's' : ''} out of ${tasks.length} total (${tasks.length > 0 ? Math.round(((critCount + highCount) / tasks.length) * 100) : 0}%)`, margin, y);
    y += 14;
  }

  // ════════════════════════════════════════════════════════════
  // FULL TASK AUDIT TABLE
  // ════════════════════════════════════════════════════════════
  if (tasks.length > 0) {
    y = checkPageBreak(doc, y, 50, pageH, margin);
    y = drawSectionHeader(doc, 'Complete Task Audit', margin, y, contentW);

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.setFont(undefined, 'normal');
    doc.text(`Detailed inventory of all ${tasks.length} task${tasks.length !== 1 ? 's' : ''} at sprint close`, margin, y);
    y += 8;

    // Table header
    const colX = { num: margin, title: margin + 10, desc: margin + 70, priority: margin + 115, status: margin + 140, created: margin + 165 };
    const rowH = 10;

    y = drawTableHeader(doc, colX, y, contentW, margin, rowH);

    tasks.forEach((task, idx) => {
      // Add new page if needed
      if (y > pageH - 30) {
        drawPageFooter(doc, sprint, pageW, pageH);
        doc.addPage();
        y = 20;
        // Logo on continuation pages
        drawLogoSmall(doc, margin, 8);
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(`${sprint.name} — Task Audit (continued)`, margin + 15, 13);
        y = 22;
        y = drawTableHeader(doc, colX, y, contentW, margin, rowH);
      }

      // Alternating row background
      if (idx % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y - 2, contentW, rowH, 'F');
      }

      // Row number
      doc.setFontSize(7);
      doc.setTextColor(156, 163, 175);
      doc.setFont(undefined, 'normal');
      doc.text(`${idx + 1}`, colX.num + 3, y + 5);

      // Title (truncate)
      doc.setTextColor(30, 41, 59);
      doc.setFont(undefined, 'bold');
      const truncTitle = task.title.length > 28 ? task.title.substring(0, 28) + '...' : task.title;
      doc.text(truncTitle, colX.title, y + 5);

      // Description (truncate)
      doc.setFontSize(6);
      doc.setTextColor(148, 163, 184);
      doc.setFont(undefined, 'normal');
      const truncDesc = (task.description || '—').length > 22 ? task.description.substring(0, 22) + '...' : (task.description || '—');
      doc.text(truncDesc, colX.desc, y + 5);

      // Priority badge
      const pc = priorityColors[task.priority] || priorityColors.medium;
      doc.setFillColor(pc.r, pc.g, pc.b);
      doc.roundedRect(colX.priority, y - 0.5, 22, 7, 3, 3, 'F');
      doc.setFontSize(5.5);
      doc.setTextColor(255, 255, 255);
      doc.setFont(undefined, 'bold');
      doc.text(pc.label.toUpperCase(), colX.priority + 11, y + 4.5, { align: 'center' });

      // Status badge
      const sc = statusColors[task.status] || statusColors.todo;
      doc.setFillColor(sc.r, sc.g, sc.b);
      doc.roundedRect(colX.status, y - 0.5, 22, 7, 3, 3, 'F');
      doc.setFontSize(5.5);
      doc.setTextColor(255, 255, 255);
      doc.setFont(undefined, 'bold');
      doc.text(sc.label.toUpperCase(), colX.status + 11, y + 4.5, { align: 'center' });

      // Created date
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.setFont(undefined, 'normal');
      doc.text(formatDate(task.createdAt), colX.created, y + 5);

      y += rowH;
    });

    y += 10;

    // Audit summary box
    y = checkPageBreak(doc, y, 25, pageH, margin);
    const doneCount = tasks.filter(t => t.status === 'done').length;
    const carriedCount = tasks.length - doneCount;

    doc.setFillColor(241, 245, 249);
    doc.roundedRect(margin, y, contentW, 20, 4, 4, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, y, contentW, 20, 4, 4, 'S');

    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);
    doc.setFont(undefined, 'bold');
    doc.text('Audit Summary', margin + 6, y + 8);

    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.setFont(undefined, 'normal');
    doc.text(`${doneCount} completed  •  ${carriedCount} carried forward  •  ${tasks.length} total tasks  •  ${pct}% completion rate`, margin + 6, y + 15);
    y += 28;
  }

  // ════════════════════════════════════════════════════════════
  // SPRINT TIMELINE SECTION
  // ════════════════════════════════════════════════════════════
  y = checkPageBreak(doc, y, 50, pageH, margin);
  y = drawSectionHeader(doc, 'Sprint Timeline', margin, y, contentW);

  // Timeline box
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentW, 35, 4, 4, 'F');

  // Start date
  doc.setFillColor(16, 185, 129);
  doc.circle(margin + 15, y + 17, 4, 'F');
  doc.setFontSize(6);
  doc.setTextColor(255, 255, 255);
  doc.setFont(undefined, 'bold');
  doc.text('S', margin + 14, y + 19);

  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  doc.setFont(undefined, 'bold');
  doc.text('Sprint Start', margin + 24, y + 13);
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.setFont(undefined, 'normal');
  doc.text(formatDate(sprint.startDate), margin + 24, y + 21);

  // Connecting line
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.5);
  const lineStartX = margin + 55;
  const lineEndX = margin + contentW - 55;
  doc.setLineDashPattern([2, 2], 0);
  doc.line(lineStartX, y + 17, lineEndX, y + 17);
  doc.setLineDashPattern([], 0);

  // Duration label in middle
  doc.setFontSize(7);
  doc.setTextColor(59, 130, 246);
  doc.setFont(undefined, 'bold');
  doc.text(duration, margin + contentW / 2, y + 14, { align: 'center' });
  doc.text(`${sprint.totalTasks} tasks`, margin + contentW / 2, y + 21, { align: 'center' });

  // End date
  doc.setFillColor(...perfColor);
  doc.circle(margin + contentW - 15, y + 17, 4, 'F');
  doc.setFontSize(6);
  doc.setTextColor(255, 255, 255);
  doc.setFont(undefined, 'bold');
  doc.text('E', margin + contentW - 16, y + 19);

  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  doc.setFont(undefined, 'bold');
  doc.text('Sprint End', margin + contentW - 50, y + 13);
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.setFont(undefined, 'normal');
  doc.text(formatDate(displayEndDate), margin + contentW - 50, y + 21);

  y += 50;

  // ════════════════════════════════════════════════════════════
  // FOOTER ON ALL PAGES
  // ════════════════════════════════════════════════════════════
  const lastPage = doc.internal.getNumberOfPages();
  for (let p = 1; p <= lastPage; p++) {
    doc.setPage(p);
    drawPageFooter(doc, sprint, pageW, pageH);
  }

  // Save
  doc.save(`${sprint.name.replace(/[^a-zA-Z0-9]/g, '_')}_Report.pdf`);

  logActivity('PDF Downloaded', `Sprint report downloaded for "${sprint.name}"`);
  showToast('PDF report downloaded!', 'success');
}

// ═════════════════════════════════════════════════════════════
// PDF HELPER FUNCTIONS
// ═════════════════════════════════════════════════════════════

/**
 * Draw the TaskFlow logo using vector shapes.
 * A blue rounded-rect with white bar-chart bars inside.
 */
function drawLogo(doc, x, y, scale = 1) {
  const s = scale;
  // Blue rounded background
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(x, y, 30 * s, 14 * s, 3 * s, 3 * s, 'F');

  // Bar chart icon (3 bars)
  doc.setFillColor(37, 99, 235);
  doc.roundedRect(x + 3 * s, y + 8 * s, 3 * s, 5 * s, 1, 1, 'F');
  doc.roundedRect(x + 8 * s, y + 4 * s, 3 * s, 9 * s, 1, 1, 'F');
  doc.roundedRect(x + 13 * s, y + 1.5 * s, 3 * s, 11.5 * s, 1, 1, 'F');

  // "TaskFlow" text
  doc.setFontSize(14 * s);
  doc.setTextColor(255, 255, 255);
  doc.setFont(undefined, 'bold');
  doc.text('TaskFlow', x + 19 * s, y + 10.5 * s);
}

/**
 * Small logo for continuation pages
 */
function drawLogoSmall(doc, x, y) {
  doc.setFillColor(37, 99, 235);
  doc.roundedRect(x, y, 10, 10, 2, 2, 'F');
  // Mini bars
  doc.setFillColor(255, 255, 255);
  doc.rect(x + 2, y + 6, 1.5, 3, 'F');
  doc.rect(x + 4.5, y + 3.5, 1.5, 5.5, 'F');
  doc.rect(x + 7, y + 1.5, 1.5, 7.5, 'F');
}

/**
 * Draw a section header with accent line
 */
function drawSectionHeader(doc, title, x, y, contentW) {
  doc.setFillColor(37, 99, 235);
  doc.rect(x, y, 4, 12, 'F');

  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.setFont(undefined, 'bold');
  doc.text(title, x + 8, y + 9);

  // Underline
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(x, y + 15, x + contentW, y + 15);

  return y + 22;
}

/**
 * Draw table header row
 */
function drawTableHeader(doc, colX, y, contentW, margin, rowH) {
  doc.setFillColor(30, 64, 175);
  doc.roundedRect(margin, y, contentW, rowH + 2, 3, 3, 'F');

  doc.setFontSize(6.5);
  doc.setTextColor(255, 255, 255);
  doc.setFont(undefined, 'bold');
  doc.text('#', colX.num + 3, y + 7);
  doc.text('TASK TITLE', colX.title, y + 7);
  doc.text('DESCRIPTION', colX.desc, y + 7);
  doc.text('PRIORITY', colX.priority, y + 7);
  doc.text('STATUS', colX.status, y + 7);
  doc.text('CREATED', colX.created, y + 7);

  return y + rowH + 4;
}

/**
 * Draw page footer
 */
function drawPageFooter(doc, sprint, pageW, pageH) {
  // Thin blue line
  doc.setDrawColor(59, 130, 246);
  doc.setLineWidth(0.3);
  doc.line(20, pageH - 16, pageW - 20, pageH - 16);

  // Left: branding
  doc.setFontSize(7);
  doc.setTextColor(156, 163, 175);
  doc.setFont(undefined, 'normal');
  doc.text(`Generated on ${formatDateTime(new Date().toISOString())}  •  TaskFlow Sprint Report`, 20, pageH - 10);

  // Right: page number
  const pageNum = doc.internal.getCurrentPageInfo().pageNumber;
  const totalPages = doc.internal.getNumberOfPages();
  doc.text(`${sprint.name}  •  Page ${pageNum} of ${totalPages}`, pageW - 20, pageH - 10, { align: 'right' });
}

/**
 * Check if we need a page break, and add one if so
 */
function checkPageBreak(doc, y, needed, pageH, margin) {
  if (y + needed > pageH - 25) {
    doc.addPage();
    // Small logo on new page
    drawLogoSmall(doc, margin, 8);
    return 25;
  }
  return y;
}

/**
 * Generate a human-readable summary paragraph
 */
function generateSummaryText(sprint, tasks, pct, perfLabel, displayEndDate) {
  const doneCount = tasks.filter(t => t.status === 'done').length;
  const ipCount = tasks.filter(t => t.status === 'inprogress').length;
  const todoCount = tasks.filter(t => t.status === 'todo').length;
  const backlogCount = tasks.filter(t => t.status === 'backlog').length;
  const critCount = tasks.filter(t => t.priority === 'critical').length;
  const highCount = tasks.filter(t => t.priority === 'high').length;

  let text = `${sprint.name} ran from ${formatDate(sprint.startDate)} to ${formatDate(displayEndDate)}, spanning ${getDurationString(sprint.startDate, sprint.endDate)}. `;
  text += `During this sprint, the team managed ${sprint.totalTasks} task${sprint.totalTasks !== 1 ? 's' : ''} in total. `;
  text += `Of these, ${doneCount} ${doneCount === 1 ? 'was' : 'were'} completed successfully, achieving a ${pct}% completion rate — rated as "${perfLabel}". `;

  if (sprint.carriedForward > 0) {
    text += `${sprint.carriedForward} task${sprint.carriedForward !== 1 ? 's were' : ' was'} carried forward to the next sprint. `;
  }

  if (critCount > 0 || highCount > 0) {
    text += `The sprint included ${critCount} critical and ${highCount} high-priority task${critCount + highCount !== 1 ? 's' : ''}. `;
  }

  if (ipCount > 0) {
    text += `${ipCount} task${ipCount !== 1 ? 's were' : ' was'} still in progress at sprint close. `;
  }

  return text;
}

// ── Helpers ─────────────────────────────────────────────────

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
