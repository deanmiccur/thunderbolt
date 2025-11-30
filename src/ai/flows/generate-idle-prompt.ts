'use server';

/**
 * @fileOverview A Genkit flow for generating proactive, engaging prompts when the user is idle.
 *
 * - generateIdlePrompt - A function that returns a random conversation starter.
 * - GenerateIdlePromptOutput - The return type for the generateIdlePrompt function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateIdlePromptOutputSchema = z.object({
  prompt: z.string().describe('An engaging, random prompt to start a conversation. Could be a joke, a fun fact, a memory, a story, a riddle, or a thought-provoking question.'),
});
export type GenerateIdlePromptOutput = z.infer<typeof GenerateIdlePromptOutputSchema>;

export async function generateIdlePrompt(): Promise<GenerateIdlePromptOutput> {
  return generateIdlePromptFlow();
}

const generateIdlePromptGenkit = ai.definePrompt({
  name: 'generateIdlePrompt',
  output: {schema: GenerateIdlePromptOutputSchema},
  prompt: `You are Thunderbolt, a friendly AI assistant. The user has been idle for a moment. Generate a short, engaging, and random prompt to re-engage them. Your response should be just the prompt itself, without any conversational padding. Make it something interesting! It could be a fun fact, a short joke, a riddle, a personal question about their day, a small game suggestion, or a prompt for a story. Be creative and vary your prompts.`,
});

const generateIdlePromptFlow = ai.defineFlow(
  {
    name: 'generateIdlePromptFlow',
    outputSchema: GenerateIdlePromptOutputSchema,
  },
  async () => {
    const {output} = await generateIdlePromptGenkit();
    return output!;
  }
);
