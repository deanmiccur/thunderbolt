'use client';

import { useState, useRef, useEffect, type FormEvent } from 'react';
import { Input } from '@/components/ui/input';
import { getAIResponse, getIdlePrompt } from './actions';
import { useToast } from "@/hooks/use-toast";

type Message = {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
};

type Settings = {
  dnd: boolean;
  idleDelay: number;
  responseMode: 'typing' | 'instant';
}

const UserPrompt = () => <span className="text-primary">user@thunderbolt:~$</span>;
const AssistantPrompt = () => <span className="text-primary">thunderbolt@bot:~$</span>;

const settingsMenu = `
THUNDERBOLT SETTINGS
---
Usage: /tb [command]

Commands:
  dnd_toggle              Toggle Do Not Disturb mode to enable/disable idle prompts.
  idle_delay [seconds]    Set the idle time in seconds before a prompt appears (e.g., /tb idle_delay 10).
  response_mode [mode]    Set the AI response mode. Modes: 'typing', 'instant'.
  settings                Display this help menu.
`;

const TypingEffect = ({ text, onFinished }: { text: string; onFinished: () => void }) => {
  const [displayedText, setDisplayedText] = useState('');
  
  useEffect(() => {
    setDisplayedText(''); // Reset when text changes
    let i = 0;
    const intervalId = setInterval(() => {
      if (i < text.length) {
        setDisplayedText(prev => prev + text.charAt(i));
        i++;
      } else {
        clearInterval(intervalId);
        onFinished();
      }
    }, 20); // Adjust typing speed (ms per character)

    return () => clearInterval(intervalId);
  }, [text, onFinished]);

  return <p className="flex-1 break-words whitespace-pre-wrap">{displayedText}</p>;
};

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [dnd, setDnd] = useState(true); // Do Not Disturb state, true by default
  const [idleDelay, setIdleDelay] = useState(30000); // 30 seconds default
  const [responseMode, setResponseMode] = useState<'typing' | 'instant'>('typing');
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const inactivityTimer = useRef<NodeJS.Timeout | null>(null);

  // Load settings from localStorage on initial render
  useEffect(() => {
    try {
      const savedSettings = localStorage.getItem('thunderboltSettings');
      if (savedSettings) {
        const { dnd, idleDelay, responseMode } = JSON.parse(savedSettings) as Settings;
        setDnd(dnd);
        setIdleDelay(idleDelay);
        setResponseMode(responseMode);
      }
    } catch (error) {
      console.error("Failed to load settings from localStorage", error);
    }
  }, []);

  // Save settings to localStorage whenever they change
  useEffect(() => {
    try {
      const settings: Settings = { dnd, idleDelay, responseMode };
      localStorage.setItem('thunderboltSettings', JSON.stringify(settings));
    } catch (error) {
      console.error("Failed to save settings to localStorage", error);
    }
  }, [dnd, idleDelay, responseMode]);


  const handleInactivity = async () => {
     if (isLoading || isTyping || document.hasFocus() === false || dnd) return;
     setIsLoading(true);
     try {
       const result = await getIdlePrompt();
       if (result.success) {
         const aiMessage: Message = {
           id: (Date.now() + 1).toString(),
           role: 'assistant',
           content: result.response,
         };
         setMessages(prev => [...prev, aiMessage]);
         if (responseMode === 'typing') {
            setIsTyping(true);
         } else {
            setIsLoading(false);
         }
       } else {
         setIsLoading(false);
       }
     } catch (error) {
       setIsLoading(false);
     } finally {
       setTimeout(() => inputRef.current?.focus(), 0);
     }
  };

  const resetInactivityTimer = () => {
    if (inactivityTimer.current) {
      clearTimeout(inactivityTimer.current);
    }
    if (!dnd) {
      inactivityTimer.current = setTimeout(handleInactivity, idleDelay);
    }
  };
  
  useEffect(() => {
    resetInactivityTimer();
    return () => {
      if (inactivityTimer.current) {
        clearTimeout(inactivityTimer.current);
      }
    };
  }, [dnd, idleDelay]);
  
  useEffect(() => {
    if (!isLoading && !isTyping) {
       resetInactivityTimer();
    } else {
        if (inactivityTimer.current) {
            clearTimeout(inactivityTimer.current);
        }
    }
  }, [input, messages, isLoading, isTyping]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [messages, isLoading, isTyping]);
  
  useEffect(() => {
    if (!isTyping) {
      inputRef.current?.focus();
    }
  }, [isTyping]);

  const handleSystemCommand = (command: string) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: command,
    };
    setMessages(prev => [...prev, userMessage]);

    let systemResponse: Message;
    const [cmd, ...args] = command.trim().split(' ');

    if (cmd === '/tb') {
        switch (args[0]) {
            case 'settings':
                systemResponse = {
                    id: (Date.now() + 1).toString(),
                    role: 'system',
                    content: settingsMenu,
                };
                break;
            case 'dnd_toggle':
                const newDndState = !dnd;
                setDnd(newDndState);
                systemResponse = {
                    id: (Date.now() + 1).toString(),
                    role: 'system',
                    content: `Do Not Disturb has been ${newDndState ? 'enabled' : 'disabled'}.`,
                };
                break;
            case 'idle_delay':
                const delay = parseInt(args[1], 10);
                if (!isNaN(delay) && delay > 0) {
                    setIdleDelay(delay * 1000);
                    systemResponse = {
                        id: (Date.now() + 1).toString(),
                        role: 'system',
                        content: `Idle delay set to ${delay} seconds.`,
                    };
                } else {
                    systemResponse = {
                        id: (Date.now() + 1).toString(),
                        role: 'system',
                        content: `Invalid delay value. Please provide a positive number of seconds.`,
                    };
                }
                break;
            case 'response_mode':
                const mode = args[1];
                if (mode === 'typing' || mode === 'instant') {
                    setResponseMode(mode);
                    systemResponse = {
                        id: (Date.now() + 1).toString(),
                        role: 'system',
                        content: `Response mode set to '${mode}'.`,
                    };
                } else {
                    systemResponse = {
                        id: (Date.now() + 1).toString(),
                        role: 'system',
                        content: `Invalid response mode. Available modes: 'typing', 'instant'.`,
                    };
                }
                break;
            default:
                 systemResponse = {
                    id: (Date.now() + 1).toString(),
                    role: 'system',
                    content: `Unknown command: '${command}'. Type '/tb settings' for a list of commands.`,
                };
        }
    } else {
        systemResponse = {
            id: (Date.now() + 1).toString(),
            role: 'system',
            content: `Unknown command: '${command}'. Type '/tb settings' for a list of commands.`,
        };
    }
     setMessages(prev => [...prev, systemResponse]);
     setInput('');
  }

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || isTyping) return;

    if (input.startsWith('/tb')) {
        handleSystemCommand(input);
        return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setIsLoading(true);
    
    // When user sends a message, disable DND to allow idle prompts later
    setDnd(false); 

    try {
      const aiResult = await getAIResponse(currentInput);

      if (aiResult.success) {
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: aiResult.response,
        };
        setMessages(prev => [...prev, aiMessage]);
        
        if (responseMode === 'typing') {
            setIsTyping(true);
        } else {
            setIsLoading(false);
        }
        
        if (aiResult.dnd !== undefined && aiResult.dnd !== dnd) {
          setDnd(aiResult.dnd);
          const dndMessage: Message = {
             id: (Date.now() + 2).toString(),
             role: 'system',
             content: `Do Not Disturb has been ${aiResult.dnd ? 'enabled' : 'disabled'}.`
          }
          setTimeout(() => setMessages(prev => [...prev, dndMessage]), 0);
        }
      } else {
        throw new Error(aiResult.error);
      }
    } catch (error) {
       const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "ERROR: Could not get a response. System may be offline.",
      };
      setMessages(prev => [...prev, errorMessage]);
      if (responseMode === 'typing') {
        setIsTyping(true);
      } else {
        setIsLoading(false);
      }
      toast({
        variant: "destructive",
        title: "SYSTEM OFFLINE",
        description: "Failed to communicate with AI endpoint.",
      })
    } finally {
      if (responseMode !== 'typing') {
        setIsLoading(false);
      }
    }
  };
  
  const handleTypingFinished = () => {
    setIsTyping(false);
    setIsLoading(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  }

  return (
    <div className="flex h-screen w-full items-center justify-center bg-black p-4" onClick={() => inputRef.current?.focus()}>
      <div className="w-full max-w-4xl h-[70vh] border-2 border-primary rounded-lg flex flex-col font-mono text-sm text-primary bg-black">
        <div className="flex justify-between items-center px-4 py-2 border-b border-primary">
            <span className="font-bold">THUNDERBOLT TERMINAL</span>
            <div className="flex space-x-2">
                <span className="w-3 h-3 bg-yellow-500 rounded-full"></span>
                <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                <span className="w-3 h-3 bg-red-500 rounded-full"></span>
            </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4" ref={scrollContainerRef}>
          <div className="space-y-2">
            <div className="flex gap-2">
              <AssistantPrompt /> <p>Thunderbolt Personal Assistant activated. How can I help you today?</p>
            </div>
            {messages.map((message, index) => (
              <div key={message.id}>
                {message.role === 'user' && (
                  <div className="flex gap-2 items-start">
                    <UserPrompt />
                    <p className="flex-1 break-words">{message.content}</p>
                  </div>
                )}
                {message.role === 'assistant' && (
                  <div className="flex gap-2 items-start">
                    <AssistantPrompt />
                    {(isLoading || isTyping) && index === messages.length - 1 ? (
                       responseMode === 'typing' ? (
                          <TypingEffect text={message.content} onFinished={handleTypingFinished} />
                       ) : (
                          <p className="flex-1 break-words whitespace-pre-wrap">{message.content}</p>
                       )
                    ) : (
                      <p className="flex-1 break-words whitespace-pre-wrap">{message.content}</p>
                    )}
                  </div>
                )}
                {message.role === 'system' && (
                  <div className="flex gap-2 items-start text-muted-foreground">
                      <p className="flex-1 break-words whitespace-pre-wrap">{message.content}</p>
                  </div>
                )}
              </div>
            ))}
            {isLoading && !isTyping && (
              <div className="flex items-start gap-2">
                <AssistantPrompt />
                <div className="w-2 h-4 bg-primary animate-pulse mt-1"></div>
              </div>
            )}
            <form onSubmit={handleSendMessage} className="flex items-center gap-2">
              <UserPrompt />
              <Input
                ref={inputRef}
                value={input}
                onChange={handleInputChange}
                placeholder=""
                autoComplete="off"
                disabled={isLoading || isTyping}
                className="flex-1 bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 p-0 h-auto"
              />
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
