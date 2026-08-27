import { google } from '@ai-sdk/google';
import { LanguageModel } from 'ai';

const MODEL_ALIASES: Record<string, string> = {
  'gemini-1.5-flash': 'gemini-2.5-flash',
  'gemini-1.5-pro': 'gemini-2.5-pro',
  'gemini-2.0-flash': 'gemini-3.6-flash',
  'gemini-2.0-flash-exp': 'gemini-3.6-flash',
};

export function getGeminiModel(modelId: string = 'gemini-2.5-flash'): LanguageModel | null {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey.trim() === '') {
    return null; // Signals mock/fallback mode
  }

  // Model ID mapping & alias normalization
  let cleanModelId = modelId.startsWith('models/') ? modelId.replace('models/', '') : modelId;
  if (MODEL_ALIASES[cleanModelId]) {
    cleanModelId = MODEL_ALIASES[cleanModelId];
  }

  try {
    return google(cleanModelId) as unknown as LanguageModel;
  } catch (error) {
    console.error(`Error initializing Gemini model ${modelId} (${cleanModelId}):`, error);
    return null;
  }
}

export function isGeminiConfigured(): boolean {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;
  return Boolean(apiKey && apiKey.trim().length > 5);
}
