const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const CHAT_LLM_MODEL = process.env.CHAT_LLM_MODEL || 'gemini-2.5-flash';

export const env = {
  GEMINI_API_KEY,
  CHAT_LLM_MODEL
};