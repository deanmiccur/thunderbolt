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

const UserPrompt = () => <span className="text-primary">user@sage:~$</span>;
const AssistantPrompt = () => <span className="text-primary">sage@bot:~$</span>;

const settingsMenu = `
SAGE SETTINGS
---
Usage: /sg [command]

Commands:
  dnd_toggle    Toggle Do Not Disturb mode to enable/disable idle prompts.
  settings      Display this help menu.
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
  const [dnd, setDnd] = useState(false); // Do Not Disturb state
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const inactivityTimer = useRef<NodeJS.Timeout | null>(null);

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
         setIsTyping(true);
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
      inactivityTimer.current = setTimeout(handleInactivity, 3000);
    }
  };
  
  useEffect(() => {
    resetInactivityTimer();
    return () => {
      if (inactivityTimer.current) {
        clearTimeout(inactivityTimer.current);
      }
    };
  }, [dnd]);
  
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

    if (command.trim() === '/sg settings') {
      systemResponse = {
        id: (Date.now() + 1).toString(),
        role: 'system',
        content: settingsMenu,
      };
    } else if (command.trim() === '/sg dnd_toggle') {
        const newDndState = !dnd;
        setDnd(newDndState);
        systemResponse = {
            id: (Date.now() + 1).toString(),
            role: 'system',
            content: `Do Not Disturb has been ${newDndState ? 'enabled' : 'disabled'}.`,
        };
    } else {
        systemResponse = {
            id: (Date.now() + 1).toString(),
            role: 'system',
            content: `Unknown command: '${command}'. Type '/sg settings' for a list of commands.`,
        };
    }
     setMessages(prev => [...prev, systemResponse]);
     setInput('');
  }

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || isTyping) return;

    if (input.startsWith('/sg')) {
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
        setIsTyping(true);
        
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
      setIsTyping(true);
      toast({
        variant: "destructive",
        title: "SYSTEM OFFLINE",
        description: "Failed to communicate with AI endpoint.",
      })
    } finally {
      setIsLoading(false);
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
            <span className="font-bold">SAGE TERMINAL</span>
            <div className="flex space-x-2">
                <span className="w-3 h-3 bg-yellow-500 rounded-full"></span>
                <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                <span className="w-3 h-3 bg-red-500 rounded-full"></span>
            </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4" ref={scrollContainerRef}>
          <div className="space-y-2">
            <div className="flex gap-2">
              <AssistantPrompt /> <p>Sage Personal Assistant activated. How can I help you today?</p>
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
                    {isTyping && index === messages.length - 1 ? (
                      <TypingEffect text={message.content} onFinished={handleTypingFinished} />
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
