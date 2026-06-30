/**
 * LifeLine AI — Tasks View
 * Task list with filters, inline actions, and AI prioritization
 */

import { state, toggleTaskComplete, deleteTask, formatDate, getDueDateClass, showToast, updateScoreDisplay, saveTasks } from '../app.js';
import { api } from '../api.js';

let currentFilter = 'all';
let currentSort = 'priority';

export function renderTasks() {
  const counts = {
    all: state.tasks.length,
    todo: state.tasks.filter(t => t.status === 'todo').length,
    'in-progress': state.tasks.filter(t => t.status === 'in-progress').length,
    done: state.tasks.filter(t => t.status === 'done').length,
  };

  return `
    <div class="tasks-header">
      <div class="tasks-filters">
        <button class="filter-btn ${currentFilter === 'all' ? 'active' : ''}" data-filter="all">All (${counts.all})</button>
        <button class="filter-btn ${currentFilter === 'todo' ? 'active' : ''}" data-filter="todo">To Do (${counts.todo})</button>
        <button class="filter-btn ${currentFilter === 'in-progress' ? 'active' : ''}" data-filter="in-progress">In Progress (${counts['in-progress']})</button>
        <button class="filter-btn ${currentFilter === 'done' ? 'active' : ''}" data-filter="done">Done (${counts.done})</button>
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-sm btn-secondary" id="sort-toggle-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="6" x2="11" y2="6"/><line x1="4" y1="12" x2="16" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>
          Sort: ${currentSort}
        </button>
        <button class="btn btn-sm btn-primary" id="ai-bulk-prioritize-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
          AI Prioritize
        </button>
      </div>
    </div>

    <div class="task-list" id="task-list">
      ${getFilteredTasks().map(renderTaskItem).join('') || `
        <div class="empty-state">
          <div class="empty-state-icon">📝</div>
          <h3>No tasks found</h3>
          <p>${currentFilter !== 'all' ? 'Try a different filter or' : 'Click "Add Task" to'} get started.</p>
        </div>
      `}
    </div>
  `;
}

function getFilteredTasks() {
  let filtered = [...state.tasks];

  if (currentFilter !== 'all') {
    filtered = filtered.filter(t => t.status === currentFilter);
  }

  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };

  switch (currentSort) {
    case 'priority':
      filtered.sort((a, b) => (priorityOrder[a.priority] || 2) - (priorityOrder[b.priority] || 2));
      break;
    case 'dueDate':
      filtered.sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      });
      break;
    case 'title':
      filtered.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case 'newest':
      filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      break;
  }

  return filtered;
}

function renderTaskItem(task) {
  const categoryEmojis = { work: '💼', personal: '🏠', health: '💪', finance: '💰', education: '📚', other: '📌' };
  const emoji = categoryEmojis[task.category] || '📌';

  return `
    <div class="task-item" data-task-id="${task.id}">
      <div class="task-checkbox ${task.status === 'done' ? 'checked' : ''}" data-task-id="${task.id}" title="Toggle complete"></div>
      <div class="task-item-content">
        <div class="task-item-title ${task.status === 'done' ? 'completed' : ''}">${task.title}</div>
        <div class="task-item-meta">
          <span class="priority-badge ${task.priority}">${task.priority}</span>
          <span class="category-tag">${emoji} ${task.category}</span>
          ${task.dueDate ? `<span class="focus-task-due ${getDueDateClass(task.dueDate)}">${formatDate(task.dueDate)}</span>` : ''}
          ${task.duration ? `<span style="font-size:0.72rem;color:var(--text-tertiary)">⏱ ${task.duration}m</span>` : ''}
          ${task.status === 'in-progress' ? '<span class="status-badge in-progress">In Progress</span>' : ''}
        </div>
      </div>
      <div class="task-item-actions">
        <button class="btn-icon task-progress-btn" data-task-id="${task.id}" title="${task.status === 'in-progress' ? 'Mark as To Do' : 'Start Working'}">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>
        </button>
        <button class="btn-icon task-edit-btn" data-task-id="${task.id}" title="Edit task">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button class="btn-icon task-delete-btn" data-task-id="${task.id}" title="Delete task" style="color:var(--priority-critical)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    </div>
  `;
}

export function initTasks() {
  // Filter buttons
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.filter;
      reRender();
    });
  });

  // Sort toggle
  const sortBtn = document.getElementById('sort-toggle-btn');
  if (sortBtn) {
    sortBtn.addEventListener('click', () => {
      const sortOptions = ['priority', 'dueDate', 'title', 'newest'];
      const idx = sortOptions.indexOf(currentSort);
      currentSort = sortOptions[(idx + 1) % sortOptions.length];
      reRender();
    });
  }

  // Task checkboxes
  document.querySelectorAll('.task-checkbox').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleTaskComplete(el.dataset.taskId);
      reRender();
      updateScoreDisplay();
    });
  });

  // Progress toggle
  document.querySelectorAll('.task-progress-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const task = state.tasks.find(t => t.id === btn.dataset.taskId);
      if (task) {
        task.status = task.status === 'in-progress' ? 'todo' : 'in-progress';
        saveTasks();
        reRender();
      }
    });
  });

  // Edit buttons
  document.querySelectorAll('.task-edit-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const task = state.tasks.find(t => t.id === btn.dataset.taskId);
      if (task && window._openTaskModal) window._openTaskModal(task);
    });
  });

  // Delete buttons
  document.querySelectorAll('.task-delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteTask(btn.dataset.taskId);
      reRender();
      updateScoreDisplay();
    });
  });

  // AI Bulk Prioritize
  const aiBtn = document.getElementById('ai-bulk-prioritize-btn');
  if (aiBtn) {
    aiBtn.addEventListener('click', async () => {
      const pending = state.tasks.filter(t => t.status !== 'done');
      if (pending.length < 2) {
        showToast('Need at least 2 tasks to prioritize', 'info');
        return;
      }

      aiBtn.innerHTML = '<div class="ai-loading-spinner" style="width:14px;height:14px;border-width:2px"></div> Analyzing...';
      aiBtn.disabled = true;

      try {
        const result = await api.ai.prioritize(pending);
        const prioritized = result.prioritizedTasks || [];

        // Update priorities based on AI analysis
        prioritized.forEach(p => {
          const task = state.tasks.find(t => t.id === p.id);
          if (task && p.urgencyScore) {
            if (p.urgencyScore >= 8) task.priority = 'critical';
            else if (p.urgencyScore >= 6) task.priority = 'high';
            else if (p.urgencyScore >= 4) task.priority = 'medium';
            else task.priority = 'low';
          }
        });

        saveTasks();
        showToast('Tasks re-prioritized by AI! 🤖', 'success');
        reRender();
      } catch (err) {
        showToast('AI prioritization failed: ' + err.message, 'error');
      }

      aiBtn.disabled = false;
      aiBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg> AI Prioritize`;
    });
  }
}

function reRender() {
  const container = document.getElementById('view-container');
  container.innerHTML = renderTasks();
  initTasks();
}
