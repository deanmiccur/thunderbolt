'use client';

import { useState, useRef, useEffect, type FormEvent } from 'react';
import { Terminal, Send, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getAIResponse, getIdlePrompt } from './actions';
import { useToast } from "@/hooks/use-toast";

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
};

const UserPrompt = () => <span className="text-primary">user@sage:~$</span>;
const AssistantPrompt = () => <span className="text-primary">sage@bot:~$</span>;
const GuestPrompt = () => <span className="text-primary">guest@sage:~$</span>;

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [dnd, setDnd] = useState(false); // Do Not Disturb state
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const inactivityTimer = useRef<NodeJS.Timeout | null>(null);


  const handleInactivity = async () => {
     if (isLoading || document.hasFocus() === false || dnd) return;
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
       }
     } catch (error) {
       // Don't show an error for idle prompts to keep the UI clean.
     } finally {
       setIsLoading(false);
       setTimeout(() => inputRef.current?.focus(), 0);
     }
  };

  const resetInactivityTimer = () => {
    if (inactivityTimer.current) {
      clearTimeout(inactivityTimer.current);
    }
    // Only set the timer if DND is false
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
  }, [dnd]); // Rerun when dnd changes
  
  useEffect(() => {
    // Reset timer on any activity
    if (!isLoading) {
       resetInactivityTimer();
    } else {
        if (inactivityTimer.current) {
            clearTimeout(inactivityTimer.current);
        }
    }
  }, [input, messages, isLoading]);


  useEffect(() => {
    // Scroll to bottom when new messages are added
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [messages, isLoading]);
  
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setIsLoading(true);
    
    // When the user sends a message, assume they want to interact again.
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
        // Update DND state based on AI's analysis
        if (aiResult.dnd) {
          setDnd(true);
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
      toast({
        variant: "destructive",
        title: "SYSTEM OFFLINE",
        description: "Failed to communicate with AI endpoint.",
      })
    } finally {
      setIsLoading(false);
      // Ensures focus returns to input after response
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  }

  return (
    <div className="flex flex-col h-screen bg-background text-foreground text-sm font-mono p-2" onClick={() => inputRef.current?.focus()}>
      <main className="flex-1 overflow-y-auto pr-2" ref={scrollContainerRef}>
        <div className="space-y-1">
          <div className="flex gap-2">
            <AssistantPrompt /> <p>Sage Personal Assistant activated. How can I help you today?</p>
          </div>
          {messages.map((message) => (
             <div key={message.id}>
              {message.role === 'user' ? (
                <div className="flex gap-2 items-start">
                  <UserPrompt />
                  <p className="flex-1 break-words">{message.content}</p>
                </div>
              ) : (
                <div className="flex gap-2 items-start">
                  <AssistantPrompt />
                  <p className="flex-1 break-words">{message.content}</p>
                </div>
              )}
            </div>
          ))}
          {isLoading && (
            <div className="flex items-start gap-2 text-muted-foreground">
              <AssistantPrompt />
              <Square className="w-3 h-3 animate-pulse text-primary mt-1" />
            </div>
          )}
        </div>
        <form onSubmit={handleSendMessage} className="flex items-center gap-2 pt-1">
          <GuestPrompt />
          <Input
            ref={inputRef}
            value={input}
            onChange={handleInputChange}
            placeholder=""
            autoComplete="off"
            disabled={isLoading}
            className="flex-1 bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 text-sm placeholder:text-muted-foreground p-0 h-auto"
          />
        </form>
      </main>
    </div>
  );
}
