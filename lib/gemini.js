import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

function getClient(apiKey) {
  const key = apiKey || process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error('Gemini API key is missing. Please set it in your .env file or enter it in the settings panel.');
  }
  return new GoogleGenAI({ apiKey: key });
}

const SYSTEM_INSTRUCTION = `You are LifeLine AI, an expert productivity coach and task management assistant. Your personality is encouraging, direct, and action-oriented. You help users:

1. Prioritize tasks intelligently based on deadlines, importance, and effort
2. Create optimized daily schedules
3. Break down complex goals into actionable steps
4. Provide personalized productivity recommendations
5. Stay motivated and accountable

Always respond in a structured, actionable way. Use bullet points and clear formatting.
When analyzing tasks, consider: urgency (deadline proximity), importance (impact), effort required, and dependencies.
Be concise but thorough. Never be vague — always give specific, actionable advice.`;

/**
 * Generate AI content using Gemini
 */
export async function generateContent(prompt, context = '', apiKey = null) {
  try {
    const aiClient = getClient(apiKey);
    const fullPrompt = context ? `${context}\n\n${prompt}` : prompt;
    const response = await aiClient.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: fullPrompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
        maxOutputTokens: 2048,
      },
    });
    return response.text;
  } catch (error) {
    console.error('Gemini API error:', error);
    throw new Error(error.message || 'AI service temporarily unavailable');
  }
}

/**
 * Generate structured JSON output from Gemini
 */
export async function generateJSON(prompt, context = '', apiKey = null) {
  try {
    const aiClient = getClient(apiKey);
    const fullPrompt = context
      ? `${context}\n\n${prompt}\n\nRespond ONLY with valid JSON. No markdown, no code fences, no explanation.`
      : `${prompt}\n\nRespond ONLY with valid JSON. No markdown, no code fences, no explanation.`;
    
    const response = await aiClient.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: fullPrompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.3,
        maxOutputTokens: 4096,
        responseMimeType: 'application/json',
      },
    });
    
    const text = response.text;
    return JSON.parse(text);
  } catch (error) {
    console.error('Gemini JSON generation error:', error);
    throw new Error(error.message || 'AI service temporarily unavailable');
  }
}

/**
 * Chat with conversational context
 */
export async function chat(messages, apiKey = null) {
  try {
    const aiClient = getClient(apiKey);
    const chatSession = aiClient.chats.create({
      model: 'gemini-2.0-flash',
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.8,
        maxOutputTokens: 1024,
      },
      history: messages.slice(0, -1).map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }],
      })),
    });

    const lastMessage = messages[messages.length - 1];
    const response = await chatSession.sendMessage({ message: lastMessage.content });
    return response.text;
  } catch (error) {
    console.error('Gemini chat error:', error);
    throw new Error(error.message || 'AI service temporarily unavailable');
  }
}
