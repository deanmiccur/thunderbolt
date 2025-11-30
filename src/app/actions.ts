'use server';
import { generateChatResponse } from '@/ai/flows/generate-chat-response';

export async function getAIResponse(message: string): Promise<{ success: boolean; response: string; error?: string }> {
  if (!message) {
    return { success: false, response: '', error: 'Message cannot be empty.' };
  }
  try {
    const result = await generateChatResponse({ message });
    return { success: true, response: result.response };
  } catch (error) {
    console.error('Error getting AI response:', error);
    // In a real app, you might want to log this error to a service
    return { success: false, response: '', error: 'An unexpected error occurred while processing your message. Please try again.' };
  }
}
