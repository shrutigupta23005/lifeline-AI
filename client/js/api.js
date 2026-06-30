/**
 * LifeLine AI — API Client Module
 * All backend API calls as async functions
 */

const API_BASE = '/api';

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  
  const geminiApiKey = localStorage.getItem('lifeline_gemini_api_key');
  const headers = {
    'Content-Type': 'application/json',
    ...(geminiApiKey ? { 'x-gemini-api-key': geminiApiKey } : {})
  };

  const config = {
    headers,
    ...options,
  };

  try {
    const response = await fetch(url, config);
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Request failed: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Unable to connect to server. Please check your connection.');
    }
    throw error;
  }
}

export const api = {
  // AI Endpoints
  ai: {
    prioritize: (tasks) =>
      request('/ai/prioritize', { method: 'POST', body: JSON.stringify({ tasks }) }),

    schedule: (tasks, preferences = {}) =>
      request('/ai/schedule', { method: 'POST', body: JSON.stringify({ tasks, preferences }) }),

    plan: (goal, deadline = null, context = '') =>
      request('/ai/plan', { method: 'POST', body: JSON.stringify({ goal, deadline, context }) }),

    chat: (messages, taskContext = []) =>
      request('/ai/chat', { method: 'POST', body: JSON.stringify({ messages, taskContext }) }),

    recommendations: (tasks = [], habits = [], completionHistory = null) =>
      request('/ai/recommendations', { method: 'POST', body: JSON.stringify({ tasks, habits, completionHistory }) }),

    parseTask: (text) =>
      request('/ai/parse-task', { method: 'POST', body: JSON.stringify({ text }) }),
  },

  // Health check
  health: () => request('/health'),
};
