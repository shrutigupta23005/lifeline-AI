/**
 * LifeLine AI — Habits View
 * Habit cards with streak tracking, weekly check-ins, and heatmap
 */

import { state, saveHabits, showToast } from '../app.js';

export function renderHabits() {
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  // Generate last 7 days
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    last7Days.push({
      date: d.toISOString().split('T')[0],
      dayName: dayNames[d.getDay()],
      isToday: i === 0,
    });
  }

  // Generate heatmap data (last 12 weeks = 84 days)
  function generateHeatmap() {
    const cells = [];
    for (let i = 83; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];

      // Count how many habits were checked in on this day
      let count = 0;
      state.habits.forEach(h => {
        if (h.checkins && h.checkins[dateStr]) count++;
      });

      let level = 0;
      if (count >= 4) level = 4;
      else if (count >= 3) level = 3;
      else if (count >= 2) level = 2;
      else if (count >= 1) level = 1;

      cells.push({ date: dateStr, level });
    }
    return cells;
  }

  const heatmapData = generateHeatmap();

  // Calculate overall stats
  const totalCheckins = state.habits.reduce((sum, h) => sum + Object.keys(h.checkins || {}).length, 0);
  const bestStreak = Math.max(...state.habits.map(h => h.streak || 0), 0);

  return `
    <div class="section-header" style="margin-bottom:20px">
      <h3 class="section-title"><span class="icon">📊</span> Habit Tracker</h3>
      <button class="btn btn-primary btn-sm" id="add-habit-btn">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Add Habit
      </button>
    </div>

    <!-- Stats row -->
    <div style="display:flex;gap:16px;margin-bottom:24px;flex-wrap:wrap">
      <div class="glass-card-sm" style="flex:1;min-width:140px;text-align:center">
        <div style="font-size:1.6rem;font-weight:800;background:var(--accent-gradient);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">${state.habits.length}</div>
        <div style="font-size:0.75rem;color:var(--text-tertiary);text-transform:uppercase;letter-spacing:0.5px">Active Habits</div>
      </div>
      <div class="glass-card-sm" style="flex:1;min-width:140px;text-align:center">
        <div style="font-size:1.6rem;font-weight:800;color:var(--priority-high)">🔥 ${bestStreak}</div>
        <div style="font-size:0.75rem;color:var(--text-tertiary);text-transform:uppercase;letter-spacing:0.5px">Best Streak</div>
      </div>
      <div class="glass-card-sm" style="flex:1;min-width:140px;text-align:center">
        <div style="font-size:1.6rem;font-weight:800;color:var(--accent-secondary)">${totalCheckins}</div>
        <div style="font-size:0.75rem;color:var(--text-tertiary);text-transform:uppercase;letter-spacing:0.5px">Total Check-ins</div>
      </div>
    </div>

    <!-- Activity Heatmap -->
    <div class="glass-card heatmap-container" style="margin-bottom:24px">
      <div class="section-header" style="margin-bottom:12px">
        <h3 class="section-title" style="font-size:0.9rem"><span class="icon">🗓️</span> Activity Heatmap (12 weeks)</h3>
      </div>
      <div class="heatmap-grid">
        ${heatmapData.map(cell => `
          <div class="heatmap-cell level-${cell.level}" title="${cell.date}: ${cell.level} habits"></div>
        `).join('')}
      </div>
      <div style="display:flex;align-items:center;gap:6px;margin-top:10px;font-size:0.7rem;color:var(--text-tertiary)">
        <span>Less</span>
        <div class="heatmap-cell" style="width:12px;height:12px"></div>
        <div class="heatmap-cell level-1" style="width:12px;height:12px"></div>
        <div class="heatmap-cell level-2" style="width:12px;height:12px"></div>
        <div class="heatmap-cell level-3" style="width:12px;height:12px"></div>
        <div class="heatmap-cell level-4" style="width:12px;height:12px"></div>
        <span>More</span>
      </div>
    </div>

    <!-- Habit Cards -->
    <div class="habits-grid">
      ${state.habits.map(habit => {
        const checkedToday = habit.checkins && habit.checkins[todayStr];
        const weekProgress = last7Days.filter(d => habit.checkins && habit.checkins[d.date]).length;
        const weekPercent = Math.round((weekProgress / 7) * 100);

        return `
          <div class="glass-card habit-card" data-habit-id="${habit.id}">
            <div class="habit-card-header">
              <span class="habit-emoji">${habit.emoji || '✨'}</span>
              <div class="habit-streak">
                <span class="fire">🔥</span>
                <span>${habit.streak || 0}</span>
              </div>
            </div>
            <div class="habit-card-title">${habit.title}</div>
            <div class="habit-card-freq">${habit.frequency || 'Daily'} • ${weekPercent}% this week</div>

            <div class="habit-week-dots">
              ${last7Days.map(d => {
                const checked = habit.checkins && habit.checkins[d.date];
                return `
                  <div class="habit-week-dot ${checked ? 'checked' : ''} ${d.isToday ? 'today' : ''}"
                       data-habit-id="${habit.id}" data-date="${d.date}" title="${d.date}">
                    ${d.dayName}
                  </div>
                `;
              }).join('')}
            </div>

            <div class="habit-progress-bar">
              <div class="habit-progress-fill" style="width:${weekPercent}%"></div>
            </div>

            <button class="btn ${checkedToday ? 'btn-secondary' : 'btn-primary'} btn-sm habit-checkin-btn"
                    data-habit-id="${habit.id}" data-date="${todayStr}">
              ${checkedToday ? '✅ Done Today' : '📌 Check In'}
            </button>
          </div>
        `;
      }).join('')}

      ${state.habits.length === 0 ? `
        <div class="empty-state" style="grid-column:1/-1">
          <div class="empty-state-icon">🌱</div>
          <h3>No habits yet</h3>
          <p>Click "Add Habit" to start building positive routines.</p>
        </div>
      ` : ''}
    </div>
  `;
}

export function initHabits() {
  // Check-in buttons
  document.querySelectorAll('.habit-checkin-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const habitId = btn.dataset.habitId;
      const date = btn.dataset.date;
      toggleCheckin(habitId, date);
    });
  });

  // Week dots (toggle past days)
  document.querySelectorAll('.habit-week-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      const habitId = dot.dataset.habitId;
      const date = dot.dataset.date;
      toggleCheckin(habitId, date);
    });
  });

  // Add habit button
  document.getElementById('add-habit-btn')?.addEventListener('click', () => {
    const title = prompt('Habit name:');
    if (!title) return;
    const emoji = prompt('Emoji (e.g. 🏃, 📚, 💧):', '✨') || '✨';

    state.habits.push({
      id: 'habit-' + Date.now(),
      title,
      emoji,
      frequency: 'daily',
      streak: 0,
      checkins: {},
      createdAt: new Date().toISOString(),
    });

    saveHabits();
    showToast(`Habit "${title}" added!`, 'success');
    reRender();
  });
}

function toggleCheckin(habitId, date) {
  const habit = state.habits.find(h => h.id === habitId);
  if (!habit) return;

  if (!habit.checkins) habit.checkins = {};

  if (habit.checkins[date]) {
    delete habit.checkins[date];
  } else {
    habit.checkins[date] = true;
  }

  // Recalculate streak
  habit.streak = calculateStreak(habit);
  saveHabits();
  reRender();
}

function calculateStreak(habit) {
  let streak = 0;
  const today = new Date();

  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];

    if (habit.checkins && habit.checkins[dateStr]) {
      streak++;
    } else if (i > 0) {
      break; // streak broken (skip today if not checked in yet)
    }
  }

  return streak;
}

function reRender() {
  const container = document.getElementById('view-container');
  container.innerHTML = renderHabits();
  initHabits();
}
