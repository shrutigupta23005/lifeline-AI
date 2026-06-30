/**
 * LifeLine AI — AI Assistant View
 * Conversational chat with Gemini, voice input, and suggested prompts
 */

import { state, showToast } from '../app.js';
import { api } from '../api.js';
import { voiceInput } from '../voice.js';

let chatMessages = [];
let isWaiting = false;

export function renderAssistant() {
  return `
    <div class="chat-container">
      <div class="chat-messages" id="chat-messages">
        ${chatMessages.length === 0 ? renderWelcome() : chatMessages.map(renderMessage).join('')}
      </div>

      ${chatMessages.length === 0 ? `
        <div class="chat-suggestions" id="chat-suggestions">
          <button class="chat-suggestion-btn" data-prompt="Plan my day based on my current tasks">📅 Plan my day</button>
          <button class="chat-suggestion-btn" data-prompt="What should I focus on right now?">🎯 What to focus on?</button>
          <button class="chat-suggestion-btn" data-prompt="Break down a complex goal into actionable steps">🧩 Break down a goal</button>
          <button class="chat-suggestion-btn" data-prompt="Give me productivity tips based on my task history">💡 Productivity tips</button>
          <button class="chat-suggestion-btn" data-prompt="Help me overcome procrastination on my overdue tasks">⚡ Beat procrastination</button>
          <button class="chat-suggestion-btn" data-prompt="Create a study plan for learning a new skill in 30 days">📚 30-day learning plan</button>
        </div>
      ` : ''}

      <div class="chat-input-container">
        <div class="chat-input-wrapper">
          <input type="text" class="chat-input" id="chat-input"
                 placeholder="Ask LifeLine AI anything about your tasks, schedule, or goals..."
                 autocomplete="off" />
          <button class="btn-icon" id="chat-voice-btn" title="Voice input" style="margin-right:4px">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
          </button>
          <button class="chat-send-btn" id="chat-send-btn" title="Send message">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
        </div>
      </div>
    </div>
  `;
}

function renderWelcome() {
  return `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;flex:1;text-align:center;padding:40px 20px">
      <div style="width:72px;height:72px;border-radius:50%;background:var(--accent-gradient);display:flex;align-items:center;justify-content:center;font-size:2rem;margin-bottom:20px;box-shadow:var(--accent-glow)">🤖</div>
      <h2 style="font-size:1.4rem;font-weight:800;margin-bottom:8px">Hey! I'm LifeLine AI</h2>
      <p style="color:var(--text-secondary);max-width:400px;font-size:0.9rem;line-height:1.6">
        Your AI productivity companion. I can help you plan your day, prioritize tasks,
        break down goals, and give personalized advice. Try one of the suggestions below or ask me anything!
      </p>
    </div>
  `;
}

function renderMessage(msg) {
  const isUser = msg.role === 'user';
  const formattedContent = formatAIResponse(msg.content);

  return `
    <div class="chat-message ${isUser ? 'user' : 'assistant'}">
      <div class="chat-avatar">${isUser ? '👤' : '🤖'}</div>
      <div class="chat-bubble">${isUser ? escapeHtml(msg.content) : formattedContent}</div>
    </div>
  `;
}

function renderTypingIndicator() {
  return `
    <div class="chat-message assistant" id="typing-indicator">
      <div class="chat-avatar">🤖</div>
      <div class="chat-bubble">
        <div class="typing-indicator">
          <span></span><span></span><span></span>
        </div>
      </div>
    </div>
  `;
}

function formatAIResponse(text) {
  // Convert markdown-like formatting to HTML
  let html = escapeHtml(text);

  // Bold
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

  // Bullet lists
  html = html.replace(/^[•\-\*]\s+(.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');

  // Numbered lists
  html = html.replace(/^\d+\.\s+(.+)$/gm, '<li>$1</li>');

  // Line breaks
  html = html.replace(/\n\n/g, '</p><p>');
  html = html.replace(/\n/g, '<br>');

  // Wrap in paragraph if not already structured
  if (!html.startsWith('<')) html = `<p>${html}</p>`;

  return html;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

async function sendMessage(text) {
  if (!text.trim() || isWaiting) return;

  // Add user message
  chatMessages.push({ role: 'user', content: text.trim() });
  isWaiting = true;

  // Re-render to show user message + typing indicator
  updateChatUI();

  // Add typing indicator
  const messagesContainer = document.getElementById('chat-messages');
  messagesContainer.insertAdjacentHTML('beforeend', renderTypingIndicator());
  messagesContainer.scrollTop = messagesContainer.scrollHeight;

  try {
    // Build messages for API
    const apiMessages = chatMessages.map(m => ({
      role: m.role,
      content: m.content,
    }));

    // Get task context for personalized responses
    const taskContext = state.tasks.map(t => ({
      title: t.title,
      priority: t.priority,
      dueDate: t.dueDate,
      status: t.status,
      category: t.category,
    }));

    const result = await api.ai.chat(apiMessages, taskContext);
    chatMessages.push({ role: 'assistant', content: result.response });
  } catch (err) {
    chatMessages.push({
      role: 'assistant',
      content: `I'm having trouble connecting right now. Error: ${err.message}\n\nMake sure the backend server is running with a valid GEMINI_API_KEY.`,
    });
  }

  isWaiting = false;

  // Remove typing indicator and re-render
  updateChatUI();
}

function updateChatUI() {
  const messagesContainer = document.getElementById('chat-messages');
  if (!messagesContainer) return;

  messagesContainer.innerHTML = chatMessages.map(renderMessage).join('');
  messagesContainer.scrollTop = messagesContainer.scrollHeight;

  // Remove suggestions after first message
  const suggestions = document.getElementById('chat-suggestions');
  if (suggestions && chatMessages.length > 0) {
    suggestions.remove();
  }

  // Clear input
  const input = document.getElementById('chat-input');
  if (input) input.value = '';
}

export function initAssistant() {
  const input = document.getElementById('chat-input');
  const sendBtn = document.getElementById('chat-send-btn');
  const voiceBtn = document.getElementById('chat-voice-btn');

  // Send on Enter
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input.value);
    }
  });

  // Send button
  sendBtn?.addEventListener('click', () => {
    sendMessage(input.value);
  });

  // Voice input
  voiceBtn?.addEventListener('click', () => {
    voiceInput.toggle();
  });

  voiceInput.onStart = () => voiceBtn?.classList.add('recording');
  voiceInput.onEnd = () => voiceBtn?.classList.remove('recording');
  voiceInput.onResult = (transcript) => {
    if (input) input.value = transcript;
    showToast('Voice captured! Press Enter to send.', 'success');
  };
  voiceInput.onError = (err) => showToast(`Voice error: ${err}`, 'error');

  // Suggestion buttons
  document.querySelectorAll('.chat-suggestion-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const prompt = btn.dataset.prompt;
      if (prompt) sendMessage(prompt);
    });
  });

  // Scroll to bottom if messages exist
  const messagesContainer = document.getElementById('chat-messages');
  if (messagesContainer) {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }
}
