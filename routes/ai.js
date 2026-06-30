import { Router } from 'express';
import { generateContent, generateJSON, chat } from '../lib/gemini.js';

const router = Router();

// Middleware to extract API key from client header
router.use((req, res, next) => {
  req.geminiApiKey = req.headers['x-gemini-api-key'] || null;
  next();
});

/**
 * POST /api/ai/prioritize
 * Analyze tasks and return AI-prioritized ordering
 */
router.post('/prioritize', async (req, res) => {
  try {
    const { tasks } = req.body;
    if (!tasks || !Array.isArray(tasks) || tasks.length === 0) {
      return res.status(400).json({ error: 'Please provide an array of tasks' });
    }

    const taskSummary = tasks.map((t, i) =>
      `${i + 1}. "${t.title}" — Priority: ${t.priority || 'medium'}, Due: ${t.dueDate || 'no deadline'}, Category: ${t.category || 'general'}, Effort: ${t.effort || 'unknown'}`
    ).join('\n');

    const prompt = `Analyze these tasks and return them in optimal priority order. Consider deadline urgency, importance, effort, and dependencies.

Tasks:
${taskSummary}

Return a JSON array of objects with these fields:
- "id": the original task id
- "rank": priority rank (1 = do first)
- "reason": brief explanation of why this ranking (1 sentence)
- "urgencyScore": 1-10 score
- "suggestedTimeSlot": best time of day to do this ("morning", "afternoon", "evening")`;

    const result = await generateJSON(prompt, '', req.geminiApiKey);
    res.json({ prioritizedTasks: result });
  } catch (error) {
    console.error('Prioritize error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/ai/schedule
 * Generate an optimized daily schedule
 */
router.post('/schedule', async (req, res) => {
  try {
    const { tasks, preferences } = req.body;
    if (!tasks || !Array.isArray(tasks)) {
      return res.status(400).json({ error: 'Please provide an array of tasks' });
    }

    const taskList = tasks.map((t, i) =>
      `${i + 1}. "${t.title}" — Est. duration: ${t.duration || '30 min'}, Priority: ${t.priority || 'medium'}, Due: ${t.dueDate || 'flexible'}`
    ).join('\n');

    const prefs = preferences || {};
    const prompt = `Create an optimized daily schedule for today. The user's work hours are ${prefs.workStart || '9:00 AM'} to ${prefs.workEnd || '6:00 PM'}.

Tasks to schedule:
${taskList}

Include breaks and buffer time between tasks. Return a JSON array of schedule blocks:
- "time": "HH:MM AM/PM"
- "endTime": "HH:MM AM/PM"
- "taskTitle": task name or "Break"/"Buffer"
- "taskId": original task id (null for breaks)
- "type": "task" | "break" | "buffer"
- "tip": brief productivity tip for this time slot`;

    const result = await generateJSON(prompt, '', req.geminiApiKey);
    res.json({ schedule: result });
  } catch (error) {
    console.error('Schedule error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/ai/plan
 * Break down a complex goal into actionable sub-tasks
 */
router.post('/plan', async (req, res) => {
  try {
    const { goal, deadline, context } = req.body;
    if (!goal) {
      return res.status(400).json({ error: 'Please provide a goal to plan' });
    }

    const prompt = `Break down this goal into a detailed action plan with specific, actionable sub-tasks.

Goal: "${goal}"
${deadline ? `Deadline: ${deadline}` : ''}
${context ? `Additional context: ${context}` : ''}

Return a JSON object:
{
  "goalTitle": "refined goal title",
  "totalEstimatedHours": number,
  "milestones": [
    {
      "title": "milestone name",
      "deadline": "suggested date (YYYY-MM-DD)",
      "tasks": [
        {
          "title": "specific actionable task",
          "estimatedMinutes": number,
          "priority": "high" | "medium" | "low",
          "category": "category name"
        }
      ]
    }
  ],
  "tips": ["relevant productivity tip 1", "tip 2"]
}`;

    const result = await generateJSON(prompt, '', req.geminiApiKey);
    res.json({ plan: result });
  } catch (error) {
    console.error('Plan error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/ai/chat
 * Conversational productivity assistant
 */
router.post('/chat', async (req, res) => {
  try {
    const { messages, taskContext } = req.body;
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Please provide messages array' });
    }

    let contextPrefix = '';
    if (taskContext && taskContext.length > 0) {
      const taskSummary = taskContext.map(t =>
        `• "${t.title}" (${t.priority} priority, due: ${t.dueDate || 'no deadline'}, status: ${t.status})`
      ).join('\n');
      contextPrefix = `The user currently has these tasks:\n${taskSummary}\n\nUse this context to provide personalized advice.`;
    }

    // Inject context into the first user message
    const enrichedMessages = messages.map((m, i) => {
      if (i === 0 && m.role === 'user' && contextPrefix) {
        return { ...m, content: `[Context: ${contextPrefix}]\n\n${m.content}` };
      }
      return m;
    });

    const response = await chat(enrichedMessages, req.geminiApiKey);
    res.json({ response });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/ai/recommendations
 * Personalized productivity recommendations
 */
router.post('/recommendations', async (req, res) => {
  try {
    const { tasks, habits, completionHistory } = req.body;

    const taskInfo = tasks && tasks.length > 0
      ? `Current tasks: ${tasks.map(t => `"${t.title}" (${t.status}, due: ${t.dueDate || 'none'})`).join(', ')}`
      : 'No current tasks.';

    const habitInfo = habits && habits.length > 0
      ? `Active habits: ${habits.map(h => `"${h.title}" (streak: ${h.streak || 0} days)`).join(', ')}`
      : 'No habits tracked yet.';

    const historyInfo = completionHistory
      ? `Recent completion rate: ${completionHistory.rate || 'unknown'}%, Tasks completed this week: ${completionHistory.weeklyCount || 0}`
      : '';

    const prompt = `Based on this user's productivity profile, provide 4 personalized recommendations.

${taskInfo}
${habitInfo}
${historyInfo}

Return a JSON array of recommendation objects:
- "title": short recommendation title
- "description": detailed actionable advice (2-3 sentences)
- "category": "focus" | "schedule" | "habits" | "wellbeing" | "efficiency"
- "icon": a single relevant emoji
- "impact": "high" | "medium" | "low"`;

    const result = await generateJSON(prompt, '', req.geminiApiKey);
    res.json({ recommendations: result });
  } catch (error) {
    console.error('Recommendations error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/ai/parse-task
 * Parse natural language into structured task data
 */
router.post('/parse-task', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Please provide text to parse' });
    }

    const today = new Date().toISOString().split('T')[0];
    const prompt = `Parse this natural language text into a structured task. Today's date is ${today}.

Text: "${text}"

Return a JSON object:
{
  "title": "clean task title",
  "dueDate": "YYYY-MM-DD or null if not specified",
  "priority": "critical" | "high" | "medium" | "low",
  "category": "work" | "personal" | "health" | "finance" | "education" | "other",
  "estimatedMinutes": number or null,
  "notes": "any additional context extracted"
}`;

    const result = await generateJSON(prompt, '', req.geminiApiKey);
    res.json({ task: result });
  } catch (error) {
    console.error('Parse task error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
