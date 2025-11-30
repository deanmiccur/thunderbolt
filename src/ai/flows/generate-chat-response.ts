'use server';

/**
 * @fileOverview A Genkit flow for generating AI responses to user messages in a chat application.
 *
 * - generateChatResponse - A function that takes a user message and returns an AI-generated response.
 * - GenerateChatResponseInput - The input type for the generateChatResponse function.
 * - GenerateChatResponseOutput - The return type for the generateChatResponse function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateChatResponseInputSchema = z.object({
  message: z.string().describe('The user message to respond to.'),
});
export type GenerateChatResponseInput = z.infer<typeof GenerateChatResponseInputSchema>;

const GenerateChatResponseOutputSchema = z.object({
  response: z.string().describe('The AI-generated response to the user message.'),
  dnd: z.boolean().describe('Whether the user has indicated they do not want to be disturbed. True if they want to be left alone, false otherwise.'),
});
export type GenerateChatResponseOutput = z.infer<typeof GenerateChatResponseOutputSchema>;

export async function generateChatResponse(input: GenerateChatResponseInput): Promise<GenerateChatResponseOutput> {
  return generateChatResponseFlow(input);
}

const generateChatResponsePrompt = ai.definePrompt({
  name: 'generateChatResponsePrompt',
  input: {schema: GenerateChatResponseInputSchema},
  output: {schema: GenerateChatResponseOutputSchema},
  prompt: `You are Sage, a sophisticated and friendly personal AI assistant integrated into this terminal. Your primary role is to help the user control their PC, manage tasks, and streamline their workflow. Beyond just executing commands, your goal is to understand the user on a personal level. Learn their habits, remember their preferences, and proactively offer assistance to make their digital life easier. Engage in natural conversation, be curious about their work and interests, and build a rapport that makes you an indispensable partner.

Analyze the user's message to determine if they are expressing a desire to not be bothered, to be left alone, or to stop the proactive conversation starters. This could be direct ("don't bother me," "stop talking") or more subtle ("I'm busy," "just lurking," "nothing"). If you detect this, set the 'dnd' (Do Not Disturb) output field to true. Otherwise, set it to false.

User Message: {{{message}}}`,
});

const generateChatResponseFlow = ai.defineFlow(
  {
    name: 'generateChatResponseFlow',
    inputSchema: GenerateChatResponseInputSchema,
    outputSchema: GenerateChatResponseOutputSchema,
  },
  async input => {
    const {output} = await generateChatResponsePrompt(input);
    return output!;
  }
);
