// ============================================================
// TaskFlow — Dashboard Logic
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  renderDashboard();
  window.addEventListener('themeChanged', () => {
    if (chartInstance) renderChart(getStatusCounts());
  });
});

let chartInstance = null;

function getStatusCounts() {
  const tasks = getData().tasks || [];
  return {
    todo: tasks.filter(t => t.status === 'todo').length,
    inprogress: tasks.filter(t => t.status === 'inprogress').length,
    done: tasks.filter(t => t.status === 'done').length,
    backlog: tasks.filter(t => t.status === 'backlog').length,
  };
}

function renderDashboard() {
  const counts = getStatusCounts();
  const data = getData();

  // Status card counts
  document.getElementById('count-todo').textContent = counts.todo;
  document.getElementById('count-inprogress').textContent = counts.inprogress;
  document.getElementById('count-done').textContent = counts.done;
  document.getElementById('count-backlog').textContent = counts.backlog;

  // Chart
  renderChart(counts);

  // Quick stats
  renderQuickStats(data, counts);
}

function renderChart(counts) {
  const canvas = document.getElementById('status-chart');
  const emptyEl = document.getElementById('chart-empty');
  const centerEl = document.getElementById('chart-center');
  const totalEl = document.getElementById('chart-total');
  const total = counts.todo + counts.inprogress + counts.done + counts.backlog;

  if (chartInstance) { chartInstance.destroy(); chartInstance = null; }

  if (total === 0) {
    emptyEl.classList.remove('hidden');
    canvas.classList.add('hidden');
    centerEl.classList.add('hidden');
    return;
  }

  emptyEl.classList.add('hidden');
  canvas.classList.remove('hidden');
  centerEl.classList.remove('hidden');
  totalEl.textContent = total;

  const isDark = document.documentElement.classList.contains('dark');

  chartInstance = new Chart(canvas.getContext('2d'), {
    type: 'doughnut',
    data: {
      labels: ['Todo', 'In Progress', 'Done', 'Backlog'],
      datasets: [{
        data: [counts.todo, counts.inprogress, counts.done, counts.backlog],
        backgroundColor: ['#3b82f6', '#f59e0b', '#10b981', '#6366f1'],
        borderWidth: 0,
        spacing: 4,
        borderRadius: 8,
        hoverOffset: 8,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      cutout: '72%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            padding: 16,
            usePointStyle: true,
            pointStyleWidth: 10,
            color: isDark ? '#94a3b8' : '#64748b',
            font: { family: 'Inter', size: 12, weight: '600' }
          }
        },
        tooltip: {
          backgroundColor: isDark ? '#1e293b' : '#ffffff',
          titleColor: isDark ? '#f1f5f9' : '#0f172a',
          bodyColor: isDark ? '#94a3b8' : '#64748b',
          borderColor: isDark ? '#334155' : '#e2e8f0',
          borderWidth: 1,
          cornerRadius: 12,
          padding: 12,
          bodyFont: { family: 'Inter', weight: '500' },
          titleFont: { family: 'Inter', weight: '700' },
          displayColors: true,
          boxPadding: 6,
          callbacks: {
            label: (ctx) => ` ${ctx.label}: ${ctx.raw} task${ctx.raw !== 1 ? 's' : ''}`
          }
        }
      },
      animation: {
        animateRotate: true,
        duration: 800,
      }
    }
  });
}

function renderQuickStats(data, counts) {
  const statsEl = document.getElementById('quick-stats');
  const total = counts.todo + counts.inprogress + counts.done + counts.backlog;

  if (total === 0 && data.sprints.length === 0) {
    statsEl.classList.add('hidden');
    return;
  }
  statsEl.classList.remove('hidden');

  // Compute current sprint info using settings
  const settings = getSprintSettings();
  const origin = new Date(settings.originDate + 'T00:00:00');
  const durationMs = settings.durationDays * 24 * 60 * 60 * 1000;
  const now = new Date();
  const diffMs = now.getTime() - origin.getTime();
  let sprintLabel = 'None';
  if (diffMs >= 0) {
    const sprintNumber = Math.floor(diffMs / durationMs) + 1;
    sprintLabel = `Sprint #${sprintNumber}`;
  }

  const activeSprint = data.sprints.find(s => s.status === 'active');
  document.getElementById('qs-sprint').textContent = activeSprint ? sprintLabel : 'None';

  const completionPct = total > 0 ? Math.round((counts.done / total) * 100) : 0;
  document.getElementById('qs-completion').textContent = `${completionPct}%`;

  document.getElementById('qs-total-sprints').textContent = data.sprints.length;

  const lastLog = data.activityLogs[0];
  document.getElementById('qs-activity').textContent = lastLog ? getRelativeTime(lastLog.timestamp) : '—';
}

// ── Import / Export ─────────────────────────────────────────

function exportData() {
  const raw = localStorage.getItem(APP_STORAGE_KEY);
  if (!raw) { showToast('No data to export', 'warning'); return; }

  const blob = new Blob([raw], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `taskflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);

  logActivity('Export', 'Application data exported as JSON file');
  showToast('Data exported successfully!', 'success');
}

function importData() {
  document.getElementById('import-file').click();
}

function handleImportFile(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      // Schema validation
      if (!parsed || typeof parsed !== 'object') throw new Error('Invalid');
      if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.sprints) || !Array.isArray(parsed.activityLogs)) {
        showToast('Invalid file structure — expected tasks, sprints, activityLogs arrays', 'error');
        return;
      }

      showConfirm(
        'Import Data',
        'This will replace all existing data with the imported file. This action cannot be undone. Continue?',
        () => {
          saveDataImmediate(parsed);
          logActivity('Import', `Data imported from file: ${file.name}`);
          showToast('Data imported successfully!', 'success');
          renderDashboard();
        }
      );
    } catch {
      showToast('Failed to parse file — invalid JSON format', 'error');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}
