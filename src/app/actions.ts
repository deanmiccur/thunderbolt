'use server';
import { generateChatResponse } from '@/ai/flows/generate-chat-response';
import { generateIdlePrompt } from '@/ai/flows/generate-idle-prompt';

export async function getAIResponse(message: string, history: {role: 'user' | 'assistant', content: string}[], userInfo: string[]): Promise<{ success: boolean; response: string; dnd?: boolean; shellCommand?: string; newUserInfo?: string[]; error?: string }> {
  if (!message) {
    return { success: false, response: '', error: 'Message cannot be empty.' };
  }
  try {
    const result = await generateChatResponse({ message, history, userInfo });
    return { success: true, response: result.response, dnd: result.dnd, shellCommand: result.shellCommand, newUserInfo: result.newUserInfo };
  } catch (error) {
    console.error('Error getting AI response:', error);
    // In a real app, you might want to log this error to a service
    return { success: false, response: '', error: 'An unexpected error occurred while processing your message. Please try again.' };
  }
}


export async function getIdlePrompt(): Promise<{ success: boolean; response: string; error?: string }> {
  try {
    const result = await generateIdlePrompt();
    return { success: true, response: result.prompt };
  } catch (error) {
    console.error('Error getting idle prompt:', error);
    return { success: false, response: '', error: 'An unexpected error occurred while generating a prompt.' };
  }
}

    