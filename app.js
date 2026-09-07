// ============================================================
// TaskFlow — Shared Application Module
// ============================================================

const APP_STORAGE_KEY = 'taskflow_data';
const THEME_KEY = 'taskflow_theme';
const SPRINT_SETTINGS_KEY = 'taskflow_sprint_settings';

// ── Sprint Settings ─────────────────────────────────────────

function getDefaultSprintSettings() {
  return {
    durationDays: 14,
    originDate: '2026-03-08',
    numberOffset: 0,
    paused: false,
    pausedAt: null,
    archiveDone: true,
    moveToBacklog: true,
    generateReport: true,
  };
}

function getSprintSettings() {
  try {
    const raw = localStorage.getItem(SPRINT_SETTINGS_KEY);
    if (!raw) return getDefaultSprintSettings();
    const parsed = JSON.parse(raw);
    if (!parsed.durationDays || !parsed.originDate) return getDefaultSprintSettings();
    // Clamp duration to valid range
    parsed.durationDays = Math.max(1, Math.min(60, parseInt(parsed.durationDays) || 14));
    // Ensure numberOffset exists
    parsed.numberOffset = parseInt(parsed.numberOffset) || 0;
    // Ensure paused fields exist
    if (typeof parsed.paused !== 'boolean') parsed.paused = false;
    if (parsed.paused && !parsed.pausedAt) parsed.pausedAt = new Date().toISOString();
    // Ensure end sprint action preferences exist (default to true)
    if (typeof parsed.archiveDone !== 'boolean') parsed.archiveDone = true;
    if (typeof parsed.moveToBacklog !== 'boolean') parsed.moveToBacklog = true;
    if (typeof parsed.generateReport !== 'boolean') parsed.generateReport = true;
    return parsed;
  } catch {
    return getDefaultSprintSettings();
  }
}

function saveSprintSettings(settings) {
  settings.durationDays = Math.max(1, Math.min(60, parseInt(settings.durationDays) || 14));
  settings.numberOffset = parseInt(settings.numberOffset) || 0;
  if (typeof settings.archiveDone !== 'boolean') settings.archiveDone = true;
  if (typeof settings.moveToBacklog !== 'boolean') settings.moveToBacklog = true;
  if (typeof settings.generateReport !== 'boolean') settings.generateReport = true;
  localStorage.setItem(SPRINT_SETTINGS_KEY, JSON.stringify(settings));
}

// ── Data Model ──────────────────────────────────────────────

function getDefaultData() {
  return { tasks: [], sprints: [], activityLogs: [] };
}

function getData() {
  try {
    const raw = localStorage.getItem(APP_STORAGE_KEY);
    if (!raw) return getDefaultData();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.sprints) || !Array.isArray(parsed.activityLogs)) {
      return getDefaultData();
    }
    return parsed;
  } catch {
    return getDefaultData();
  }
}

let _saveTimeout = null;
function saveData(data) {
  clearTimeout(_saveTimeout);
  _saveTimeout = setTimeout(() => {
    localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(data));
  }, 150);
}

function saveDataImmediate(data) {
  localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(data));
}

// ── Activity Logging ────────────────────────────────────────

function logActivity(action, details = '') {
  const data = getData();
  data.activityLogs.unshift({
    id: generateId(),
    action,
    details,
    timestamp: new Date().toISOString()
  });
  saveDataImmediate(data);
}

// ── Utilities ───────────────────────────────────────────────

function generateId() {
  return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric'
  });
}

function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

function getRelativeTime(dateStr) {
  const now = new Date();
  const then = new Date(dateStr);
  const diffMs = now - then;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(dateStr);
}

const STATUS_META = {
  todo:       { label: 'Todo',        color: 'blue',    bg: 'bg-blue-100 dark:bg-blue-900/40',    text: 'text-blue-700 dark:text-blue-300',    border: 'border-blue-400',  dot: 'bg-blue-500',    icon: '<i class="bi bi-clipboard2 me-1"></i>' },
  inprogress: { label: 'In Progress', color: 'amber',   bg: 'bg-amber-100 dark:bg-amber-900/40',   text: 'text-amber-700 dark:text-amber-300',  border: 'border-amber-400', dot: 'bg-amber-500',   icon: '<i class="bi bi-play-circle-fill me-1"></i>' },
  done:       { label: 'Done',        color: 'emerald', bg: 'bg-emerald-100 dark:bg-emerald-900/40', text: 'text-emerald-700 dark:text-emerald-300', border: 'border-emerald-400', dot: 'bg-emerald-500', icon: '<i class="bi bi-check-circle-fill me-1"></i>' },
  backlog:    { label: 'Backlog',     color: 'indigo',  bg: 'bg-indigo-100 dark:bg-indigo-900/40',  text: 'text-indigo-700 dark:text-indigo-300', border: 'border-indigo-400', dot: 'bg-indigo-500',  icon: '<i class="bi bi-archive-fill me-1"></i>' },
};

const PRIORITY_META = {
  low:      { label: 'Low',      bg: 'bg-sky-50 dark:bg-sky-900/30',       text: 'text-sky-600 dark:text-sky-300',       icon: '<i class="bi bi-arrow-down-circle-fill me-1"></i>' },
  medium:   { label: 'Medium',   bg: 'bg-blue-100 dark:bg-blue-900/40',     text: 'text-blue-600 dark:text-blue-300',     icon: '<i class="bi bi-dash-circle-fill me-1"></i>' },
  high:     { label: 'High',     bg: 'bg-orange-100 dark:bg-orange-900/40', text: 'text-orange-600 dark:text-orange-300', icon: '<i class="bi bi-arrow-up-circle-fill me-1"></i>' },
  critical: { label: 'Critical', bg: 'bg-red-100 dark:bg-red-900/30',       text: 'text-red-600 dark:text-red-300',       icon: '<i class="bi bi-exclamation-triangle-fill me-1"></i>' },
};

// ── Theme ───────────────────────────────────────────────────

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
  updateThemeIcon();
}

function toggleTheme() {
  document.documentElement.classList.toggle('dark');
  localStorage.setItem(THEME_KEY, document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  updateThemeIcon();
  // Dispatch event so page-specific code can react (e.g. Chart.js)
  window.dispatchEvent(new CustomEvent('themeChanged'));
}

function updateThemeIcon() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  const isDark = document.documentElement.classList.contains('dark');
  btn.innerHTML = isDark
    ? '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>'
    : '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
}

// ── Toast Notifications ─────────────────────────────────────

function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'fixed top-5 right-5 z-[9999] flex flex-col gap-3 pointer-events-none';
    document.body.appendChild(container);
  }

  const palette = {
    success: { bg: 'bg-emerald-500', icon: '<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>' },
    error:   { bg: 'bg-red-500',     icon: '<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>' },
    info:    { bg: 'bg-blue-500',    icon: '<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path stroke-linecap="round" d="M12 16v-4m0-4h.01"/></svg>' },
    warning: { bg: 'bg-amber-500',   icon: '<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>' },
  };
  const p = palette[type] || palette.info;

  const toast = document.createElement('div');
  toast.className = `${p.bg} text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 pointer-events-auto transform translate-x-[120%] transition-transform duration-300 text-sm font-medium max-w-sm`;
  toast.innerHTML = `${p.icon}<span>${message}</span>`;
  container.appendChild(toast);

  requestAnimationFrame(() => { toast.classList.remove('translate-x-[120%]'); });
  setTimeout(() => {
    toast.classList.add('translate-x-[120%]');
    setTimeout(() => toast.remove(), 350);
  }, 3200);
}

// ── Confirmation Modal ──────────────────────────────────────

function showConfirm(title, message, onConfirm) {
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 bg-black/40 backdrop-blur-sm z-[9998] flex items-center justify-center p-4 modal-overlay';
  overlay.innerHTML = `
    <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6 modal-content">
      <h3 class="text-lg font-bold text-gray-900 dark:text-white mb-2">${title}</h3>
      <p class="text-gray-500 dark:text-gray-400 mb-6 text-sm leading-relaxed">${message}</p>
      <div class="flex justify-end gap-3">
        <button id="confirm-cancel" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors cursor-pointer">Cancel</button>
        <button id="confirm-ok" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer">Confirm</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.querySelector('#confirm-cancel').onclick = () => overlay.remove();
  overlay.querySelector('#confirm-ok').onclick = () => { overlay.remove(); onConfirm(); };
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
}

// ── Navigation ──────────────────────────────────────────────

function initNav() {
  const path = window.location.pathname;
  document.querySelectorAll('[data-nav-link]').forEach(link => {
    const href = link.getAttribute('href');
    const isActive = path.endsWith(href) || (href === 'index.html' && (path === '/' || path.endsWith('/') || path.endsWith('/index.html')));
    if (isActive) {
      link.classList.add('!text-blue-600', 'dark:!text-blue-400', '!font-semibold', 'bg-blue-50', 'dark:bg-blue-900/20');
    }
  });
}

function initMobileMenu() {
  const toggle = document.getElementById('mobile-menu-toggle');
  const menu = document.getElementById('mobile-menu');
  if (toggle && menu) {
    toggle.addEventListener('click', () => menu.classList.toggle('hidden'));
  }
}

// ── App Init ────────────────────────────────────────────────

function initApp() {
  if (!localStorage.getItem(APP_STORAGE_KEY)) {
    saveDataImmediate(getDefaultData());
  }
  initTheme();
  initNav();
  initMobileMenu();
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) themeBtn.addEventListener('click', toggleTheme);
}

document.addEventListener('DOMContentLoaded', initApp);
