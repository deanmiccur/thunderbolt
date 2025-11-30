'use client';

import { useState, useRef, useEffect, type FormEvent } from 'react';
import { Square } from 'lucide-react';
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
const GuestPrompt = () => <span className="text-primary">guest@sage:~$</span>;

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

  return <p className="flex-1 break-words whitespace-pre-wrap text-foreground">{displayedText}</p>;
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
       // Don't show an error for idle prompts to keep the UI clean.
     } finally {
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
    if (!isLoading && !isTyping) {
       resetInactivityTimer();
    } else {
        if (inactivityTimer.current) {
            clearTimeout(inactivityTimer.current);
        }
    }
  }, [input, messages, isLoading, isTyping]);


  useEffect(() => {
    // Scroll to bottom when new messages are added or content changes
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [messages, isLoading, isTyping, input]);
  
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
        setIsTyping(true); // Start typing animation
        
        if (aiResult.dnd !== undefined && aiResult.dnd !== dnd) {
          setDnd(aiResult.dnd);
          const dndMessage: Message = {
             id: (Date.now() + 2).toString(),
             role: 'system',
             content: `Do Not Disturb has been ${aiResult.dnd ? 'enabled' : 'disabled'}.`
          }
          // We will add the DND message after typing is finished
          // to avoid interrupting the flow.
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
      setIsTyping(true); // Also "type" the error message
      toast({
        variant: "destructive",
        title: "SYSTEM OFFLINE",
        description: "Failed to communicate with AI endpoint.",
      })
    } finally {
      setIsLoading(false); // Finished fetching, now just typing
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
    <div className="flex h-screen bg-background text-foreground font-mono p-2 text-sm" onClick={() => inputRef.current?.focus()}>
      <div className="flex-1 overflow-y-auto pr-2" ref={scrollContainerRef}>
        <div className="space-y-1">
          <div className="flex gap-2 text-foreground">
            <AssistantPrompt /> <p>Sage Personal Assistant activated. How can I help you today?</p>
          </div>
          {messages.map((message, index) => (
             <div key={message.id}>
              {message.role === 'user' && (
                <div className="flex gap-2 items-start">
                  <UserPrompt />
                  <p className="flex-1 break-words text-foreground">{message.content}</p>
                </div>
              )}
              {message.role === 'assistant' && (
                <div className="flex gap-2 items-start">
                  <AssistantPrompt />
                  {isTyping && index === messages.length - 1 ? (
                     <TypingEffect text={message.content} onFinished={handleTypingFinished} />
                  ) : (
                     <p className="flex-1 break-words whitespace-pre-wrap text-foreground">{message.content}</p>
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
            <div className="flex items-start gap-2 text-muted-foreground">
              <AssistantPrompt />
              <Square className="w-3 h-3 animate-pulse text-foreground mt-1" />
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
            disabled={isLoading || isTyping}
            className="flex-1 bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-muted-foreground p-0 h-auto text-foreground"
          />
        </form>
      </div>
    </div>
  );
}
