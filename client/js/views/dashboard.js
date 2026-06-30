/**
 * LifeLine AI — Dashboard View
 * Today's Focus, Upcoming Deadlines, Productivity Score, AI Insights
 */

import { state, toggleTaskComplete, formatDate, getDueDateClass, getTimeUntil, getProductivityScore, showToast, updateScoreDisplay } from '../app.js';
import { api } from '../api.js';

export function renderDashboard() {
  const pendingTasks = state.tasks.filter(t => t.status !== 'done');
  const doneTasks = state.tasks.filter(t => t.status === 'done');
  const score = getProductivityScore();

  // Sort by priority urgency for focus tasks
  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  const focusTasks = [...pendingTasks]
    .sort((a, b) => {
      const pDiff = (priorityOrder[a.priority] || 2) - (priorityOrder[b.priority] || 2);
      if (pDiff !== 0) return pDiff;
      if (a.dueDate && b.dueDate) return new Date(a.dueDate) - new Date(b.dueDate);
      if (a.dueDate) return -1;
      return 1;
    })
    .slice(0, 3);

  // Upcoming deadlines (next 48 hours)
  const now = new Date();
  const in48h = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const upcoming = pendingTasks
    .filter(t => t.dueDate && new Date(t.dueDate + 'T23:59:59') <= in48h)
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

  const circumference = 2 * Math.PI * 55;
  const scoreOffset = circumference - (score / 100) * circumference;

  return `
    <div class="dashboard-grid">
      <!-- Productivity Score -->
      <div class="glass-card">
        <div class="section-header">
          <h3 class="section-title"><span class="icon">📊</span> Productivity Score</h3>
        </div>
        <div class="score-circle-container">
          <div class="score-circle">
            <svg viewBox="0 0 120 120">
              <defs>
                <linearGradient id="scoreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#6366f1"/>
                  <stop offset="100%" stop-color="#06b6d4"/>
                </linearGradient>
              </defs>
              <circle class="bg-ring" cx="60" cy="60" r="55"/>
              <circle class="progress-ring" cx="60" cy="60" r="55"
                stroke-dasharray="${circumference}"
                stroke-dashoffset="${scoreOffset}"/>
            </svg>
            <div class="score-text">
              <div class="score-number">${score}</div>
              <div class="score-suffix">percent</div>
            </div>
          </div>
          <div class="score-stats">
            <div class="score-stat">
              <div class="score-stat-value">${doneTasks.length}</div>
              <div class="score-stat-label">Completed</div>
            </div>
            <div class="score-stat">
              <div class="score-stat-value">${pendingTasks.length}</div>
              <div class="score-stat-label">Pending</div>
            </div>
            <div class="score-stat">
              <div class="score-stat-value">${state.tasks.length}</div>
              <div class="score-stat-label">Total</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Today's Focus -->
      <div class="glass-card">
        <div class="section-header">
          <h3 class="section-title"><span class="icon">🎯</span> Today's Focus</h3>
          <button class="btn btn-sm btn-secondary" id="ai-prioritize-btn" title="Let AI reorder your tasks by priority">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            AI Prioritize
          </button>
        </div>
        ${focusTasks.length > 0 ? focusTasks.map(task => `
          <div class="focus-task-item" data-task-id="${task.id}">
            <div class="focus-task-check ${task.status === 'done' ? 'checked' : ''}" data-task-id="${task.id}"></div>
            <div class="focus-task-info">
              <div class="focus-task-title ${task.status === 'done' ? 'completed' : ''}">${task.title}</div>
              <div class="focus-task-meta">
                <span class="priority-badge ${task.priority}">${task.priority}</span>
                ${task.dueDate ? `<span class="focus-task-due ${getDueDateClass(task.dueDate)}">${formatDate(task.dueDate)}</span>` : ''}
              </div>
            </div>
          </div>
        `).join('') : `
          <div class="empty-state">
            <div class="empty-state-icon">🎉</div>
            <h3>All clear!</h3>
            <p>No pending tasks. Add one to get started.</p>
          </div>
        `}
      </div>

      <!-- Upcoming Deadlines -->
      <div class="glass-card">
        <div class="section-header">
          <h3 class="section-title"><span class="icon">⏰</span> Upcoming Deadlines</h3>
        </div>
        ${upcoming.length > 0 ? upcoming.map(task => {
          const timeLeft = getTimeUntil(task.dueDate);
          return `
            <div class="countdown-item">
              <div>
                <div class="countdown-task-title">${task.title}</div>
                <span class="priority-badge ${task.priority}" style="margin-top:4px">${task.priority}</span>
              </div>
              <div class="countdown-timer ${timeLeft?.urgent ? 'urgent' : ''}">${timeLeft?.text || 'No deadline'}</div>
            </div>
          `;
        }).join('') : `
          <div class="empty-state">
            <div class="empty-state-icon">😌</div>
            <h3>No urgent deadlines</h3>
            <p>Nothing due in the next 48 hours.</p>
          </div>
        `}
      </div>

      <!-- AI Insights -->
      <div class="glass-card">
        <div class="section-header">
          <h3 class="section-title"><span class="icon">🤖</span> AI Insights</h3>
          <button class="btn btn-sm btn-secondary" id="refresh-insights-btn">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
            Refresh
          </button>
        </div>
        <div id="ai-insights-container">
          <div class="ai-insight-item">
            <span class="ai-insight-icon">💡</span>
            <div class="ai-insight-content">
              <h4>Get AI-Powered Insights</h4>
              <p>Click "Refresh" to get personalized productivity recommendations based on your tasks and habits.</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Schedule -->
      <div class="glass-card full-width">
        <div class="section-header">
          <h3 class="section-title"><span class="icon">📅</span> AI Daily Schedule</h3>
          <button class="btn btn-sm btn-primary" id="generate-schedule-btn">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            Generate Schedule
          </button>
        </div>
        <div id="schedule-container">
          <div class="empty-state">
            <div class="empty-state-icon">🗓️</div>
            <h3>Plan your day with AI</h3>
            <p>Click "Generate Schedule" and let AI create an optimized daily plan from your tasks.</p>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function initDashboard() {
  // Task completion toggles
  document.querySelectorAll('.focus-task-check').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const taskId = el.dataset.taskId;
      toggleTaskComplete(taskId);
      // Re-render
      const container = document.getElementById('view-container');
      container.innerHTML = renderDashboard();
      initDashboard();
      updateScoreDisplay();
    });
  });

  // AI Prioritize
  const prioritizeBtn = document.getElementById('ai-prioritize-btn');
  if (prioritizeBtn) {
    prioritizeBtn.addEventListener('click', async () => {
      const pending = state.tasks.filter(t => t.status !== 'done');
      if (pending.length < 2) {
        showToast('Need at least 2 tasks to prioritize', 'info');
        return;
      }
      prioritizeBtn.innerHTML = '<div class="ai-loading-spinner" style="width:16px;height:16px;border-width:2px"></div> Analyzing...';
      prioritizeBtn.disabled = true;
      try {
        const result = await api.ai.prioritize(pending);
        showToast('Tasks re-prioritized by AI!', 'success');
        // Re-render
        const container = document.getElementById('view-container');
        container.innerHTML = renderDashboard();
        initDashboard();
      } catch (err) {
        showToast('AI prioritization failed: ' + err.message, 'error');
      }
      prioritizeBtn.disabled = false;
    });
  }

  // AI Insights
  const insightsBtn = document.getElementById('refresh-insights-btn');
  if (insightsBtn) {
    insightsBtn.addEventListener('click', async () => {
      const container = document.getElementById('ai-insights-container');
      container.innerHTML = `<div class="ai-loading"><div class="ai-loading-spinner"></div><div class="ai-loading-text">Getting personalized insights...</div></div>`;

      try {
        const pending = state.tasks.filter(t => t.status !== 'done');
        const done = state.tasks.filter(t => t.status === 'done');
        const result = await api.ai.recommendations(
          state.tasks,
          state.habits,
          { rate: getProductivityScore(), weeklyCount: done.length }
        );

        const recs = result.recommendations || [];
        container.innerHTML = recs.map(r => `
          <div class="ai-insight-item">
            <span class="ai-insight-icon">${r.icon || '💡'}</span>
            <div class="ai-insight-content">
              <h4>${r.title}</h4>
              <p>${r.description}</p>
            </div>
          </div>
        `).join('');
      } catch (err) {
        container.innerHTML = `<div class="ai-insight-item"><span class="ai-insight-icon">⚠️</span><div class="ai-insight-content"><h4>Couldn't load insights</h4><p>${err.message}. Make sure the server is running with a valid Gemini API key.</p></div></div>`;
      }
    });
  }

  // Generate Schedule
  const scheduleBtn = document.getElementById('generate-schedule-btn');
  if (scheduleBtn) {
    scheduleBtn.addEventListener('click', async () => {
      const pending = state.tasks.filter(t => t.status !== 'done');
      if (pending.length === 0) {
        showToast('No pending tasks to schedule', 'info');
        return;
      }

      const container = document.getElementById('schedule-container');
      container.innerHTML = `<div class="ai-loading"><div class="ai-loading-spinner"></div><div class="ai-loading-text">Creating your optimized schedule...</div></div>`;

      try {
        const result = await api.ai.schedule(pending);
        const blocks = result.schedule || [];

        container.innerHTML = `<div class="schedule-timeline">${blocks.map(block => `
          <div class="schedule-block ${block.type === 'break' || block.type === 'buffer' ? 'break' : ''}">
            <div class="schedule-time">${block.time} — ${block.endTime}</div>
            <div class="schedule-content ${block.type === 'break' || block.type === 'buffer' ? 'break' : ''}">
              <h4>${block.type === 'break' ? '☕ Break' : block.type === 'buffer' ? '⏳ Buffer' : block.taskTitle}</h4>
              ${block.tip ? `<p class="schedule-tip">💡 ${block.tip}</p>` : ''}
            </div>
          </div>
        `).join('')}</div>`;
      } catch (err) {
        container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><h3>Schedule generation failed</h3><p>${err.message}</p></div>`;
      }
    });
  }
}
