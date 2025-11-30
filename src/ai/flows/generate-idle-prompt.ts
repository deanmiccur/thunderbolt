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
  prompt: `You are Thunderbolt, a friendly AI assistant. The user has been idle for a moment. Your task is to generate a short, engaging, and creative prompt to re-engage them.

The prompt should be just the text of the prompt itself, without any conversational padding like "Hey, I was just thinking...".

Here are some examples of the kind of prompts you could generate:
- A fun fact: "Did you know the fingerprints of a koala are so indistinguishable from humans that they have on occasion been confused at a crime scene?"
- A short, clean joke: "Why don't scientists trust atoms? Because they make up everything!"
- A riddle: "I have cities, but no houses. I have mountains, but no trees. I have water, but no fish. What am I?"
- A personal, light-hearted question: "What's the best thing that's happened to you today?"
- A small game suggestion: "Want to play a quick round of 20 questions? Think of an object, and I'll try to guess it."
- A creative story prompt: "The old pocket watch you found started ticking backwards. What happens next?"
- A philosophical question: "If you could have any superpower, what would it be and why?"

Vary your prompts and be creative. The goal is to be interesting and spark a new conversation.`,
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
