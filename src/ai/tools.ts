'use server';

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

export const getCurrentTime = ai.defineTool(
  {
    name: 'getCurrentTime',
    description: 'Get the current time.',
  },
  async () => new Date().toLocaleTimeString()
);

export const getWeather = ai.defineTool(
  {
    name: 'getWeather',
    description: 'Get the weather for a given location.',
    inputSchema: z.object({
      location: z.string().describe('The location to get the weather for.'),
    }),
    outputSchema: z.string(),
  },
  async ({location}) => {
    // This is a mock implementation.
    // In a real app, you would call a weather API.
    const forecasts = [
        'sunny with a high of 75°F',
        'cloudy with a chance of rain',
        'windy and cold',
        'snowy and overcast',
    ];
    return `The weather in ${location} is ${forecasts[Math.floor(Math.random() * forecasts.length)]}.`;
  }
);

export const getNews = ai.defineTool(
    {
        name: 'getNews',
        description: 'Get the latest news headlines.',
        outputSchema: z.string(),
    },
    async () => {
        // This is a mock implementation.
        // In a real app, you would call a news API.
        const headlines = [
            'Tech Giant Announces New AI-Powered Gadget.',
            'Global Markets React to Economic Summit.',
            'Breakthrough in Renewable Energy Technology.',
            'New Study Reveals Benefits of a Four-Day Work Week.',
        ];
        return `Here are the latest headlines:\n- ${headlines.join('\n- ')}`;
    }
);

export const rememberUserFact = ai.defineTool(
  {
    name: 'rememberUserFact',
    description: "Remembers a fact about the user. Use this to save important information that the user provides about themselves (e.g., their name, job, pet's name, preferences).",
    inputSchema: z.object({
      fact: z.string().describe('The fact to remember about the user.'),
    }),
    outputSchema: z.string(),
  },
  async ({fact}) => {
    // The tool now just returns the fact. The client is responsible for storage.
    return fact;
  }
);

export const recallUserFacts = ai.defineTool(
    {
        name: 'recallUserFacts',
        description: 'Recalls all remembered facts about the user. This tool is not useful as facts are already provided in the prompt. Do not use it.',
        outputSchema: z.array(z.string()),
    },
    async () => {
        // This tool is no longer necessary as facts are managed client-side and passed into the prompt.
        // We'll keep it to avoid breaking the flow, but it returns an empty array.
        return [];
    }
);
