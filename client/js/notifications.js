/**
 * LifeLine AI — Notifications Module
 * Browser Notification API + smart reminders
 */

class NotificationManager {
  constructor() {
    this.supported = 'Notification' in window;
    this.permission = this.supported ? Notification.permission : 'denied';
    this.scheduledTimers = [];
  }

  async requestPermission() {
    if (!this.supported) return false;
    if (this.permission === 'granted') return true;
    const result = await Notification.requestPermission();
    this.permission = result;
    return result === 'granted';
  }

  send(title, options = {}) {
    if (this.permission !== 'granted') return;
    const notification = new Notification(title, {
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      ...options,
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
      if (options.onClick) options.onClick();
    };

    // Auto-close after 8 seconds
    setTimeout(() => notification.close(), 8000);
    return notification;
  }

  /**
   * Schedule a reminder for a task
   */
  scheduleReminder(task, minutesBefore = 30) {
    if (!task.dueDate) return;

    const dueDate = new Date(task.dueDate + 'T23:59:00');
    const reminderTime = new Date(dueDate.getTime() - minutesBefore * 60 * 1000);
    const now = new Date();

    if (reminderTime <= now) return;

    const delay = reminderTime.getTime() - now.getTime();
    const timerId = setTimeout(() => {
      this.send(`⏰ Task Due Soon: ${task.title}`, {
        body: `Due in ${minutesBefore} minutes. Time to wrap this up!`,
        tag: `task-${task.id}`,
      });
    }, delay);

    this.scheduledTimers.push({ taskId: task.id, timerId });
  }

  /**
   * Cancel a scheduled reminder
   */
  cancelReminder(taskId) {
    this.scheduledTimers = this.scheduledTimers.filter(t => {
      if (t.taskId === taskId) {
        clearTimeout(t.timerId);
        return false;
      }
      return true;
    });
  }

  cancelAll() {
    this.scheduledTimers.forEach(t => clearTimeout(t.timerId));
    this.scheduledTimers = [];
  }
}

export const notifications = new NotificationManager();
