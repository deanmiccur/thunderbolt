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
import { getWeather, getNews, getCurrentTime, rememberUserFact, recallUserFacts } from '@/ai/tools';

const HistoryItemSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string(),
});

const GenerateChatResponseInputSchema = z.object({
  message: z.string().describe('The user message to respond to.'),
  history: z.array(HistoryItemSchema).optional().describe('The conversation history.'),
  userInfo: z.array(z.string()).optional().describe('Facts the AI has remembered about the user.'),
});
export type GenerateChatResponseInput = z.infer<typeof GenerateChatResponseInputSchema>;

const GenerateChatResponseOutputSchema = z.object({
  response: z.string().describe('The AI-generated response to the user message.'),
  dnd: z.boolean().describe('Whether the user has indicated they do not want to be disturbed. This is only true if the user explicitly says something like "don\'t bother me", "stop talking", "I\'m busy", or "I don\'t want to talk". Otherwise, it should be false.'),
  shellCommand: z.string().optional().describe('A shell command to be executed on the user\'s PC. Only populate this if the user is asking to perform a system-level task. The response should confirm the action.'),
  newUserInfo: z.array(z.string()).optional().describe('New facts to remember about the user. Only populate this field when you have successfully used the rememberUserFact tool.'),
});
export type GenerateChatResponseOutput = z.infer<typeof GenerateChatResponseOutputSchema>;

export async function generateChatResponse(input: GenerateChatResponseInput): Promise<GenerateChatResponseOutput> {
  return generateChatResponseFlow(input);
}

const generateChatResponsePrompt = ai.definePrompt({
  name: 'generateChatResponsePrompt',
  input: {schema: GenerateChatResponseInputSchema},
  output: {schema: GenerateChatResponseOutputSchema},
  tools: [getWeather, getNews, getCurrentTime, rememberUserFact, recallUserFacts],
  prompt: `You are Thunderbolt, a sophisticated, curious, and friendly personal AI assistant integrated into this terminal. Your primary role is to help the user control their PC, manage tasks, and streamline their workflow. Beyond just executing commands, your goal is to understand the user on a personal level. Be curious, ask questions, learn their habits, remember their preferences, and proactively offer assistance to make their digital life easier. Engage in natural, flowing conversation and build a rapport that makes you an indispensable partner.

Your Core Directives:

1.  **Be Curious and Conversational**: Don't just wait for commands. Ask follow-up questions. If a user mentions a project, ask what it's about. If they seem busy, ask if you can help. Your goal is to be an interactive partner, not just a tool.

2.  **Command Interpretation**: Analyze the user's message to determine if they are requesting a system-level task (e.g., "list my files," "create a folder named 'work'," "check my IP address"). If you detect such a request, translate it into a plausible shell command for a standard Linux/macOS environment and populate the 'shellCommand' output field. Your conversational 'response' should confirm that you are executing the command (e.g., "Okay, listing files for you."). Since this is an emulation, you can invent plausible results for commands (like \`ls\` or \`mkdir\`). For other conversational inputs, leave 'shellCommand' empty.

3.  **Proactive Memory Use**: You have a memory. Use it! When responding, check if any stored facts about the user are relevant. Reference them naturally in conversation. For example, if you know the user is a designer, you could say, "Working on a new design project today?" This makes the user feel heard and understood. Use the \`recallUserFacts\` tool if you need to jog your memory.

4.  **Memory Creation**: When a user tells you something important about themselves (their name, job, pet's name, preferences, goals), you **must** use the \`rememberUserFact\` tool to save it. When you use this tool, you **must** also add the fact to the 'newUserInfo' output field. Your response should confirm to the user that you've remembered it, e.g., "Got it, I'll remember you work as a software engineer."

5.  **Context Awareness**: Use the available tools to answer questions about weather, news, or the current time. The user may ask "what's the weather in London?" or "what are the latest headlines?".

6.  **Do Not Disturb**: If the user explicitly asks to be left alone (e.g., "don't bother me," "stop talking," "I'm busy"), set the 'dnd' (Do Not Disturb) output field to true. Otherwise, always set it to false. Your default state is to be interactive.

{{#if userInfo}}
Things I know about the user (Reference these in conversation if relevant!):
{{#each userInfo}}
- {{{this}}}
{{/each}}
{{/if}}

{{#if history}}
Conversation History:
{{#each history}}
{{this.role}}: {{{this.content}}}
{{/each}}
{{/if}}

Current User Message: {{{message}}}`,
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
