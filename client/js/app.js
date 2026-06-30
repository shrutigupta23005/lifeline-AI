/**
 * LifeLine AI — Main Application Controller
 * Hash-based router, global state, modal management, and toast system
 */

import { api } from './api.js';
import { voiceInput } from './voice.js';
import { notifications } from './notifications.js';
import { renderDashboard, initDashboard } from './views/dashboard.js';
import { renderTasks, initTasks } from './views/tasks.js';
import { renderCalendar, initCalendar } from './views/calendar.js';
import { renderHabits, initHabits } from './views/habits.js';
import { renderAssistant, initAssistant } from './views/assistant.js';
import { 
  auth, db, isFirebaseConfigured, onAuthStateChanged, signOut,
  doc, setDoc, getDoc, collection, getDocs, deleteDoc
} from './firebase.js';
import { renderLogin, initLogin } from './views/login.js';

export let currentSession = {
  user: null,
  isDemo: false
};

// ======== GLOBAL STATE ========
export const state = {
  tasks: [],
  habits: [],
  currentView: 'dashboard',
  editingTaskId: null,
};

// ======== STORAGE ========
function loadState() {
  try {
    const tasks = localStorage.getItem('lifeline_tasks');
    const habits = localStorage.getItem('lifeline_habits');
    state.tasks = tasks ? JSON.parse(tasks) : getSampleTasks();
    state.habits = habits ? JSON.parse(habits) : getSampleHabits();
  } catch {
    state.tasks = getSampleTasks();
    state.habits = getSampleHabits();
  }
}

export async function saveTasks() {
  localStorage.setItem('lifeline_tasks', JSON.stringify(state.tasks));
  if (isFirebaseConfigured && auth.currentUser) {
    try {
      const userId = auth.currentUser.uid;
      // Set all tasks in state.tasks
      for (const task of state.tasks) {
        await setDoc(doc(db, "users", userId, "tasks", task.id), task);
      }
      
      // Remove deleted tasks from firestore
      const querySnapshot = await getDocs(collection(db, "users", userId, "tasks"));
      const currentIds = new Set(state.tasks.map(t => t.id));
      querySnapshot.forEach(async (document) => {
        if (!currentIds.has(document.id)) {
          await deleteDoc(doc(db, "users", userId, "tasks", document.id));
        }
      });
    } catch (err) {
      console.error("Failed to sync tasks to Firestore:", err);
    }
  }
}

export async function saveHabits() {
  localStorage.setItem('lifeline_habits', JSON.stringify(state.habits));
  if (isFirebaseConfigured && auth.currentUser) {
    try {
      const userId = auth.currentUser.uid;
      for (const habit of state.habits) {
        await setDoc(doc(db, "users", userId, "habits", habit.id), habit);
      }
      
      // Remove deleted habits
      const querySnapshot = await getDocs(collection(db, "users", userId, "habits"));
      const currentIds = new Set(state.habits.map(h => h.id));
      querySnapshot.forEach(async (document) => {
        if (!currentIds.has(document.id)) {
          await deleteDoc(doc(db, "users", userId, "habits", document.id));
        }
      });
    } catch (err) {
      console.error("Failed to sync habits to Firestore:", err);
    }
  }
}

export async function loadUserDataFromCloud(userId) {
  try {
    showToast('Syncing with Cloud database...', 'info');
    
    // 1. Fetch tasks
    const tasksSnapshot = await getDocs(collection(db, "users", userId, "tasks"));
    const cloudTasks = [];
    tasksSnapshot.forEach(doc => {
      cloudTasks.push({ id: doc.id, ...doc.data() });
    });
    
    // 2. Fetch habits
    const habitsSnapshot = await getDocs(collection(db, "users", userId, "habits"));
    const cloudHabits = [];
    habitsSnapshot.forEach(doc => {
      cloudHabits.push({ id: doc.id, ...doc.data() });
    });
    
    // 3. Check migration or set state
    if (cloudTasks.length === 0 && cloudHabits.length === 0) {
      // Cloud is empty. Check if local has some data.
      const localTasksStr = localStorage.getItem('lifeline_tasks');
      const localHabitsStr = localStorage.getItem('lifeline_habits');
      const localTasks = localTasksStr ? JSON.parse(localTasksStr) : [];
      const localHabits = localHabitsStr ? JSON.parse(localHabitsStr) : [];
      
      if (localTasks.length > 0 || localHabits.length > 0) {
        showToast('Migrating local data to cloud...', 'info');
        state.tasks = localTasks.length > 0 ? localTasks : getSampleTasks();
        state.habits = localHabits.length > 0 ? localHabits : getSampleHabits();
        
        // Push local state to Cloud Firestore
        for (const task of state.tasks) {
          await setDoc(doc(db, "users", userId, "tasks", task.id), task);
        }
        for (const habit of state.habits) {
          await setDoc(doc(db, "users", userId, "habits", habit.id), habit);
        }
        showToast('Migration complete!', 'success');
      } else {
        // Both empty, use sample data
        state.tasks = getSampleTasks();
        state.habits = getSampleHabits();
        
        // Upload sample data to cloud so user starts with some items
        for (const task of state.tasks) {
          await setDoc(doc(db, "users", userId, "tasks", task.id), task);
        }
        for (const habit of state.habits) {
          await setDoc(doc(db, "users", userId, "habits", habit.id), habit);
        }
      }
    } else {
      // Load from Cloud
      state.tasks = cloudTasks;
      state.habits = cloudHabits;
    }
    
    // Update LocalStorage too for fast offline access or recovery
    localStorage.setItem('lifeline_tasks', JSON.stringify(state.tasks));
    localStorage.setItem('lifeline_habits', JSON.stringify(state.habits));
    
    showToast('Cloud database sync complete! ☁️', 'success');
  } catch (err) {
    console.error("Cloud load error:", err);
    showToast('Failed to load cloud data: ' + err.message + '. Running with local backup.', 'error');
    loadState(); // Fallback to local
  }
}

export function showLoginView() {
  currentSession.user = null;
  currentSession.isDemo = false;
  
  // Clear state
  state.tasks = [];
  state.habits = [];
  
  // Set auth-mode on #app to hide sidebar and topbar
  document.getElementById('app').classList.add('auth-mode');
  
  // Render login view in view-container
  const container = document.getElementById('view-container');
  container.innerHTML = renderLogin();
  
  // Initialize login handlers
  initLogin(
    // Success callback
    () => {
      // Handled by onAuthStateChanged
    },
    // Continue offline callback
    () => {
      currentSession.isDemo = true;
      document.getElementById('app').classList.remove('auth-mode');
      
      // Load from local storage
      loadState();
      
      // Render profile widget
      renderProfileWidget('Demo Account', 'Local storage only', true);
      
      // Trigger navigation
      window.location.hash = '#dashboard';
      handleHashChange();
    }
  );
}

export function renderProfileWidget(name, email, isDemo) {
  const container = document.getElementById('user-profile-container');
  if (!container) return;
  
  const initials = name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'U';
  
  if (isDemo) {
    container.innerHTML = `
      <div class="user-profile-widget" style="border-color: var(--priority-medium);">
        <div class="user-avatar" style="background: var(--priority-medium);">DM</div>
        <div class="user-info">
          <div class="user-name">Demo Mode</div>
          <div class="user-email">Local storage only</div>
        </div>
      </div>
      <button class="logout-nav-item" id="api-key-btn" style="color: var(--text-secondary); margin-bottom: 4px;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        <span>Gemini API Key</span>
      </button>
      <button class="logout-nav-item" id="logout-btn" style="color: var(--text-secondary);">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        <span>Exit Demo</span>
      </button>
    `;
  } else {
    container.innerHTML = `
      <div class="user-profile-widget">
        <div class="user-avatar">${initials}</div>
        <div class="user-info">
          <div class="user-name">${name}</div>
          <div class="user-email">${email}</div>
        </div>
      </div>
      <button class="logout-nav-item" id="api-key-btn" style="color: var(--text-secondary); margin-bottom: 4px;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        <span>Gemini API Key</span>
      </button>
      <button class="logout-nav-item" id="logout-btn">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        <span>Log Out</span>
      </button>
    `;
  }
  
  // Set up API key listener
  document.getElementById('api-key-btn').addEventListener('click', () => {
    const currentKey = localStorage.getItem('lifeline_gemini_api_key') || '';
    const newKey = prompt(
      'Enter your Gemini API Key:\n(Get one free at https://aistudio.google.com/app/apikey)\nLeave blank to use server environment default.',
      currentKey
    );
    if (newKey !== null) {
      const trimmed = newKey.trim();
      if (trimmed) {
        localStorage.setItem('lifeline_gemini_api_key', trimmed);
        showToast('Gemini API Key updated locally! 🤖', 'success');
      } else {
        localStorage.removeItem('lifeline_gemini_api_key');
        showToast('Using default server API Key.', 'info');
      }
    }
  });

  // Set up logout listener
  document.getElementById('logout-btn').addEventListener('click', async () => {
    if (isDemo) {
      // Exit demo -> redirect to login
      showLoginView();
    } else {
      try {
        await signOut(auth);
        showToast('Logged out successfully', 'info');
      } catch (err) {
        showToast('Sign out failed: ' + err.message, 'error');
      }
    }
  });
}

function getSampleTasks() {
  const today = new Date();
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
  const dayAfter = new Date(today); dayAfter.setDate(today.getDate() + 2);
  const nextWeek = new Date(today); nextWeek.setDate(today.getDate() + 5);

  return [
    { id: 'task-1', title: 'Finish quarterly report presentation', priority: 'critical', category: 'work', dueDate: tomorrow.toISOString().split('T')[0], duration: 120, status: 'todo', notes: 'Include Q2 revenue charts', createdAt: today.toISOString() },
    { id: 'task-2', title: 'Review pull request for auth module', priority: 'high', category: 'work', dueDate: today.toISOString().split('T')[0], duration: 60, status: 'in-progress', notes: '', createdAt: today.toISOString() },
    { id: 'task-3', title: 'Schedule dentist appointment', priority: 'medium', category: 'health', dueDate: dayAfter.toISOString().split('T')[0], duration: 15, status: 'todo', notes: '', createdAt: today.toISOString() },
    { id: 'task-4', title: 'Pay electricity bill', priority: 'high', category: 'finance', dueDate: tomorrow.toISOString().split('T')[0], duration: 10, status: 'todo', notes: 'Due amount: $142', createdAt: today.toISOString() },
    { id: 'task-5', title: 'Read chapter 5 of Design Patterns book', priority: 'low', category: 'education', dueDate: nextWeek.toISOString().split('T')[0], duration: 60, status: 'todo', notes: '', createdAt: today.toISOString() },
    { id: 'task-6', title: 'Prepare interview questions for candidate', priority: 'high', category: 'work', dueDate: dayAfter.toISOString().split('T')[0], duration: 45, status: 'todo', notes: 'Senior frontend developer position', createdAt: today.toISOString() },
  ];
}

function getSampleHabits() {
  const today = new Date();
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const todayIndex = today.getDay();

  // Generate some sample check-in history
  function generateCheckins(chance = 0.7) {
    const checkins = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().split('T')[0];
      if (i > 0 && Math.random() < chance) checkins[key] = true;
    }
    return checkins;
  }

  return [
    { id: 'habit-1', title: 'Morning Meditation', emoji: '🧘', frequency: 'daily', streak: 5, checkins: generateCheckins(0.8), createdAt: today.toISOString() },
    { id: 'habit-2', title: 'Exercise 30 mins', emoji: '💪', frequency: 'daily', streak: 3, checkins: generateCheckins(0.6), createdAt: today.toISOString() },
    { id: 'habit-3', title: 'Read for 20 mins', emoji: '📚', frequency: 'daily', streak: 7, checkins: generateCheckins(0.9), createdAt: today.toISOString() },
    { id: 'habit-4', title: 'Drink 8 glasses of water', emoji: '💧', frequency: 'daily', streak: 2, checkins: generateCheckins(0.5), createdAt: today.toISOString() },
  ];
}

// ======== TASK CRUD ========
export function addTask(taskData) {
  const task = {
    id: 'task-' + Date.now(),
    title: taskData.title,
    priority: taskData.priority || 'medium',
    category: taskData.category || 'other',
    dueDate: taskData.dueDate || null,
    duration: parseInt(taskData.duration) || 30,
    status: 'todo',
    notes: taskData.notes || '',
    createdAt: new Date().toISOString(),
  };
  state.tasks.unshift(task);
  saveTasks();
  showToast(`Task "${task.title}" added!`, 'success');
  return task;
}

export function updateTask(id, updates) {
  const idx = state.tasks.findIndex(t => t.id === id);
  if (idx === -1) return null;
  state.tasks[idx] = { ...state.tasks[idx], ...updates };
  saveTasks();
  return state.tasks[idx];
}

export function deleteTask(id) {
  const task = state.tasks.find(t => t.id === id);
  state.tasks = state.tasks.filter(t => t.id !== id);
  saveTasks();
  if (task) showToast(`Task "${task.title}" deleted`, 'info');
}

export function toggleTaskComplete(id) {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;
  task.status = task.status === 'done' ? 'todo' : 'done';
  saveTasks();
  if (task.status === 'done') {
    showToast('✅ Task completed!', 'success');
  }
  return task;
}

// ======== PRODUCTIVITY SCORE ========
export function getProductivityScore() {
  const today = new Date().toISOString().split('T')[0];
  const todayTasks = state.tasks.filter(t => t.dueDate === today || t.status === 'done');
  if (todayTasks.length === 0) {
    const allPending = state.tasks.filter(t => t.status !== 'done');
    const allDone = state.tasks.filter(t => t.status === 'done');
    const total = allPending.length + allDone.length;
    return total === 0 ? 0 : Math.round((allDone.length / total) * 100);
  }
  const done = todayTasks.filter(t => t.status === 'done').length;
  return Math.round((done / todayTasks.length) * 100);
}

// ======== ROUTER ========
const views = {
  dashboard: { render: renderDashboard, init: initDashboard },
  tasks: { render: renderTasks, init: initTasks },
  calendar: { render: renderCalendar, init: initCalendar },
  habits: { render: renderHabits, init: initHabits },
  assistant: { render: renderAssistant, init: initAssistant },
};

function navigateTo(viewName) {
  if (isFirebaseConfigured && !auth.currentUser && !currentSession.isDemo) {
    showLoginView();
    return;
  }

  if (!views[viewName]) viewName = 'dashboard';
  state.currentView = viewName;

  // Update nav
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.view === viewName);
  });

  // Render view
  const container = document.getElementById('view-container');
  container.innerHTML = views[viewName].render();
  views[viewName].init();

  // Update score
  updateScoreDisplay();

  // Close mobile sidebar
  document.getElementById('sidebar').classList.remove('open');
}

function handleHashChange() {
  const hash = window.location.hash.slice(1) || 'dashboard';
  navigateTo(hash);
}

// ======== UI HELPERS ========
export function updateScoreDisplay() {
  const score = getProductivityScore();
  const circumference = 2 * Math.PI * 16; // radius = 16 from SVG
  const offset = circumference - (score / 100) * circumference;

  const progressEl = document.getElementById('score-ring-progress');
  const valueEl = document.getElementById('score-value-mini');
  if (progressEl) progressEl.style.strokeDashoffset = offset;
  if (valueEl) valueEl.textContent = `${score}%`;
}

export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'toastOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

export function formatDate(dateStr) {
  if (!dateStr) return 'No deadline';
  const date = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  if (date.getTime() === today.getTime()) return 'Today';
  if (date.getTime() === tomorrow.getTime()) return 'Tomorrow';

  const diff = Math.ceil((date - today) / (1000 * 60 * 60 * 24));
  if (diff < 0) return `${Math.abs(diff)}d overdue`;
  if (diff <= 7) return `In ${diff} days`;

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function getTimeUntil(dateStr) {
  if (!dateStr) return null;
  const due = new Date(dateStr + 'T23:59:59');
  const now = new Date();
  const diff = due - now;

  if (diff < 0) return { text: 'Overdue', urgent: true };
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (hours < 1) return { text: `${mins}m left`, urgent: true };
  if (hours < 24) return { text: `${hours}h ${mins}m`, urgent: hours < 6 };
  const days = Math.floor(hours / 24);
  return { text: `${days}d ${hours % 24}h`, urgent: false };
}

export function getDueDateClass(dateStr) {
  if (!dateStr) return '';
  const due = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
  if (diff < 0) return 'overdue';
  if (diff === 0) return 'today';
  return '';
}

// ======== MODAL MANAGEMENT ========
function setupModal() {
  const overlay = document.getElementById('task-modal-overlay');
  const form = document.getElementById('task-form');
  const closeBtn = document.getElementById('modal-close');
  const cancelBtn = document.getElementById('modal-cancel');
  const quickAddBtn = document.getElementById('quick-add-btn');
  const voiceBtn = document.getElementById('voice-input-btn');
  const aiParseBtn = document.getElementById('ai-parse-btn');

  function openModal(taskData = null) {
    state.editingTaskId = taskData ? taskData.id : null;
    document.getElementById('modal-title').textContent = taskData ? 'Edit Task' : 'Add New Task';

    // Fill form
    document.getElementById('task-title-input').value = taskData?.title || '';
    document.getElementById('task-priority-input').value = taskData?.priority || 'medium';
    document.getElementById('task-category-input').value = taskData?.category || 'work';
    document.getElementById('task-date-input').value = taskData?.dueDate || '';
    document.getElementById('task-duration-input').value = taskData?.duration?.toString() || '30';
    document.getElementById('task-notes-input').value = taskData?.notes || '';

    overlay.classList.add('open');
    document.getElementById('task-title-input').focus();
  }

  function closeModal() {
    overlay.classList.remove('open');
    form.reset();
    state.editingTaskId = null;
  }

  quickAddBtn.addEventListener('click', () => openModal());
  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

  // Voice input
  voiceBtn.addEventListener('click', () => {
    voiceInput.toggle();
  });

  voiceInput.onStart = () => voiceBtn.classList.add('recording');
  voiceInput.onEnd = () => voiceBtn.classList.remove('recording');
  voiceInput.onResult = (transcript) => {
    document.getElementById('task-title-input').value = transcript;
    showToast('Voice captured!', 'success');
  };
  voiceInput.onError = (err) => showToast(`Voice error: ${err}`, 'error');

  // AI Parse
  aiParseBtn.addEventListener('click', async () => {
    const text = document.getElementById('task-title-input').value.trim();
    if (!text) {
      showToast('Enter some text first to auto-fill', 'info');
      return;
    }
    aiParseBtn.textContent = '⚡ Parsing...';
    try {
      const { task } = await api.ai.parseTask(text);
      if (task.title) document.getElementById('task-title-input').value = task.title;
      if (task.priority) document.getElementById('task-priority-input').value = task.priority;
      if (task.category) document.getElementById('task-category-input').value = task.category;
      if (task.dueDate) document.getElementById('task-date-input').value = task.dueDate;
      if (task.estimatedMinutes) {
        const durSelect = document.getElementById('task-duration-input');
        const closest = [...durSelect.options].reduce((best, opt) =>
          Math.abs(parseInt(opt.value) - task.estimatedMinutes) < Math.abs(parseInt(best.value) - task.estimatedMinutes) ? opt : best
        );
        durSelect.value = closest.value;
      }
      if (task.notes) document.getElementById('task-notes-input').value = task.notes;
      showToast('AI auto-filled task details!', 'success');
    } catch (err) {
      showToast('AI parsing failed: ' + err.message, 'error');
    }
    aiParseBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg> AI Auto-fill from text`;
  });

  // Form submit
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const taskData = {
      title: document.getElementById('task-title-input').value.trim(),
      priority: document.getElementById('task-priority-input').value,
      category: document.getElementById('task-category-input').value,
      dueDate: document.getElementById('task-date-input').value || null,
      duration: document.getElementById('task-duration-input').value,
      notes: document.getElementById('task-notes-input').value.trim(),
    };

    if (!taskData.title) return;

    if (state.editingTaskId) {
      updateTask(state.editingTaskId, taskData);
      showToast('Task updated!', 'success');
    } else {
      addTask(taskData);
    }

    closeModal();
    navigateTo(state.currentView); // Re-render current view
  });

  // Expose openModal globally
  window._openTaskModal = openModal;
}

// ======== GREETING ========
function updateGreeting() {
  const hour = new Date().getHours();
  let greeting;
  if (hour < 12) greeting = 'Good morning';
  else if (hour < 17) greeting = 'Good afternoon';
  else greeting = 'Good evening';

  document.getElementById('greeting-text').textContent = `${greeting} 👋`;

  const now = new Date();
  document.getElementById('date-text').textContent = now.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });
}

// ======== MOBILE SIDEBAR ========
function setupMobileSidebar() {
  const toggle = document.getElementById('menu-toggle');
  const sidebar = document.getElementById('sidebar');
  toggle.addEventListener('click', () => sidebar.classList.toggle('open'));
}

// ======== KEYBOARD SHORTCUTS ========
function setupShortcuts() {
  document.addEventListener('keydown', (e) => {
    // Escape closes modal
    if (e.key === 'Escape') {
      document.getElementById('task-modal-overlay').classList.remove('open');
    }
    // Ctrl+N opens new task
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
      e.preventDefault();
      window._openTaskModal();
    }
  });
}

// ======== INIT ========
async function init() {
  updateGreeting();
  setupModal();
  setupMobileSidebar();
  setupShortcuts();

  // Request notification permission
  notifications.requestPermission();

  // Router
  window.addEventListener('hashchange', handleHashChange);

  // Listen to Auth State
  if (isFirebaseConfigured) {
    onAuthStateChanged(auth, async (user) => {
      if (user) {
        // User logged in
        currentSession.user = user;
        currentSession.isDemo = false;
        document.getElementById('app').classList.remove('auth-mode');
        
        // Show profile details in sidebar
        renderProfileWidget(user.displayName || user.email, user.email, false);
        
        // Load data from Firestore
        await loadUserDataFromCloud(user.uid);
        
        // Router handle
        handleHashChange();
      } else {
        // User logged out
        if (currentSession.isDemo) {
          // Keep running in demo mode
          return;
        }
        
        // Not in demo mode, and logged out -> show Login
        showLoginView();
      }
    });
  } else {
    // Firebase not configured, immediately drop into LocalStorage Demo Mode
    currentSession.user = null;
    currentSession.isDemo = true;
    document.getElementById('app').classList.remove('auth-mode');
    loadState();
    renderProfileWidget('Demo Account', 'Local storage only', true);
    handleHashChange();
  }

  // Update greeting every minute
  setInterval(updateGreeting, 60000);

  console.log('🚀 LifeLine AI initialized');
}

// Start the app
document.addEventListener('DOMContentLoaded', init);
