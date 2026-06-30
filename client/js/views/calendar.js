/**
 * LifeLine AI — Calendar View
 * Monthly calendar grid with task indicators
 */

import { state, formatDate } from '../app.js';

let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();

export function renderCalendar() {
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const firstDay = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();
  const today = new Date();

  // Build calendar days
  let days = [];

  // Previous month padding
  for (let i = firstDay - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i;
    const m = currentMonth === 0 ? 11 : currentMonth - 1;
    const y = currentMonth === 0 ? currentYear - 1 : currentYear;
    days.push({ day, month: m, year: y, otherMonth: true });
  }

  // Current month
  for (let d = 1; d <= daysInMonth; d++) {
    days.push({ day: d, month: currentMonth, year: currentYear, otherMonth: false });
  }

  // Next month padding
  const remaining = 42 - days.length;
  for (let d = 1; d <= remaining; d++) {
    const m = currentMonth === 11 ? 0 : currentMonth + 1;
    const y = currentMonth === 11 ? currentYear + 1 : currentYear;
    days.push({ day: d, month: m, year: y, otherMonth: true });
  }

  // Get tasks for each day
  function getTasksForDay(day, month, year) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return state.tasks.filter(t => t.dueDate === dateStr && t.status !== 'done');
  }

  function isToday(day, month, year) {
    return day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
  }

  return `
    <div class="calendar-header">
      <div class="calendar-nav">
        <button class="btn btn-ghost btn-sm" id="cal-prev">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <h3>${monthNames[currentMonth]} ${currentYear}</h3>
        <button class="btn btn-ghost btn-sm" id="cal-next">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>
      <button class="btn btn-sm btn-secondary" id="cal-today">Today</button>
    </div>

    <div class="glass-card" style="padding:16px">
      <div class="calendar-grid">
        ${dayNames.map(d => `<div class="calendar-day-header">${d}</div>`).join('')}
        ${days.map(d => {
          const tasks = getTasksForDay(d.day, d.month, d.year);
          const todayClass = isToday(d.day, d.month, d.year) ? 'today' : '';
          const otherClass = d.otherMonth ? 'other-month' : '';

          return `
            <div class="calendar-day ${todayClass} ${otherClass}">
              <div class="calendar-day-number">${d.day}</div>
              ${tasks.slice(0, 3).map(t => `
                <span class="calendar-task-dot ${t.priority}">${t.title}</span>
              `).join('')}
              ${tasks.length > 3 ? `<span class="calendar-task-dot medium">+${tasks.length - 3} more</span>` : ''}
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <!-- Day detail - task legend -->
    <div style="margin-top:20px;display:flex;gap:16px;flex-wrap:wrap">
      <div style="display:flex;align-items:center;gap:6px;font-size:0.78rem;color:var(--text-tertiary)">
        <span class="calendar-task-dot critical" style="display:inline-block;width:12px;height:12px;padding:0;font-size:0">&nbsp;</span> Critical
      </div>
      <div style="display:flex;align-items:center;gap:6px;font-size:0.78rem;color:var(--text-tertiary)">
        <span class="calendar-task-dot high" style="display:inline-block;width:12px;height:12px;padding:0;font-size:0">&nbsp;</span> High
      </div>
      <div style="display:flex;align-items:center;gap:6px;font-size:0.78rem;color:var(--text-tertiary)">
        <span class="calendar-task-dot medium" style="display:inline-block;width:12px;height:12px;padding:0;font-size:0">&nbsp;</span> Medium
      </div>
      <div style="display:flex;align-items:center;gap:6px;font-size:0.78rem;color:var(--text-tertiary)">
        <span class="calendar-task-dot low" style="display:inline-block;width:12px;height:12px;padding:0;font-size:0">&nbsp;</span> Low
      </div>
    </div>
  `;
}

export function initCalendar() {
  document.getElementById('cal-prev')?.addEventListener('click', () => {
    currentMonth--;
    if (currentMonth < 0) { currentMonth = 11; currentYear--; }
    reRender();
  });

  document.getElementById('cal-next')?.addEventListener('click', () => {
    currentMonth++;
    if (currentMonth > 11) { currentMonth = 0; currentYear++; }
    reRender();
  });

  document.getElementById('cal-today')?.addEventListener('click', () => {
    const now = new Date();
    currentMonth = now.getMonth();
    currentYear = now.getFullYear();
    reRender();
  });
}

function reRender() {
  const container = document.getElementById('view-container');
  container.innerHTML = renderCalendar();
  initCalendar();
}
