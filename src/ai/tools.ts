'use server';

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// In a real app, you would have a database or other persistent storage.
// For this example, we'll just store facts in memory.
const userFacts = new Set<string>();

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
    description: 'Remembers a fact about the user.',
    inputSchema: z.object({
      fact: z.string().describe('The fact to remember about the user.'),
    }),
    outputSchema: z.string(),
  },
  async ({fact}) => {
    userFacts.add(fact);
    return `Okay, I'll remember that.`;
  }
);

export const recallUserFacts = ai.defineTool(
    {
        name: 'recallUserFacts',
        description: 'Recalls all remembered facts about the user.',
        outputSchema: z.array(z.string()),
    },
    async () => {
        return Array.from(userFacts);
    }
);

    