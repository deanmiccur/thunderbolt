'use client';

import { useState, useRef, useEffect, type FormEvent } from 'react';
import { Bot, User, Send, Trash2, Loader2, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { getAIResponse } from './actions';
import { cn } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast"

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
};

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();


  useEffect(() => {
    // Scroll to bottom when new messages are added
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const aiResult = await getAIResponse(input);

      if (aiResult.success) {
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: aiResult.response,
        };
        setMessages(prev => [...prev, aiMessage]);
      } else {
        throw new Error(aiResult.error);
      }
    } catch (error) {
       const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "ERROR: Could not get a response. System may be offline. Try again.",
      };
      setMessages(prev => [...prev, errorMessage]);
      toast({
        variant: "destructive",
        title: "SYSTEM OFFLINE",
        description: "Failed to communicate with AI endpoint.",
      })
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
  };

  return (
    <div className="flex flex-col h-screen bg-background text-foreground font-code scanline">
       <header className="flex items-center justify-between p-2 border-b bg-card shadow-[0_0_10px_hsl(var(--primary)/0.5)] z-10">
        <div className="flex items-center gap-3 px-2">
           <Bot className="w-6 h-6 text-primary glow-primary" />
          <h1 className="text-lg font-bold glow-primary-text uppercase tracking-widest">SageTerm</h1>
        </div>
        <Button variant="ghost" size="icon" onClick={handleClearChat} aria-label="Clear chat" className="text-primary hover:text-primary hover:bg-primary/10 glow-primary-text">
          <Trash2 className="w-5 h-5" />
        </Button>
      </header>

      <main className="flex-1 overflow-y-auto" ref={scrollContainerRef}>
        <div className="p-4 md:p-6 text-lg">
          {messages.length === 0 ? (
             <div className="flex flex-col items-center justify-center text-center text-muted-foreground" style={{height: 'calc(100vh - 150px)'}}>
               <Bot className="w-16 h-16 mb-4 text-primary glow-primary" />
               <h2 className="text-2xl font-semibold text-foreground uppercase tracking-widest">System Ready</h2>
               <p>Awaiting input...</p>
            </div>
          ) : (
            <div className="space-y-2">
              {messages.map((message, index) => (
                <div key={message.id} className="animate-in fade-in">
                  {message.role === 'user' ? (
                    <div className="flex gap-3 items-start">
                      <span className="text-primary glow-primary-text font-bold">USER></span>
                      <p className="flex-1 text-foreground break-words">{message.content}</p>
                    </div>
                  ) : (
                    <div className="flex gap-3 items-start">
                      <span className="text-primary glow-primary-text w-[5.5ch] flex-shrink-0">SAGE></span>
                      <p className="flex-1 text-foreground break-words">{message.content}</p>
                    </div>
                  )}
                </div>
              ))}
              {isLoading && (
                <div className="flex items-start gap-3 text-muted-foreground">
                  <span className="text-primary glow-primary-text w-[5.5ch] flex-shrink-0">SAGE></span>
                  <div className="flex items-center gap-2">
                    <Square className="w-4 h-4 animate-pulse text-primary" />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <footer className="p-2 border-t bg-card z-10 shadow-[0_0_10px_hsl(var(--primary)/0.5)]">
        <form onSubmit={handleSendMessage} className="flex items-center gap-3 max-w-full mx-auto px-2">
          <span className="text-primary glow-primary-text font-bold text-lg">CMD></span>
          <Input
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder=""
            autoComplete="off"
            disabled={isLoading}
            className="flex-1 bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 text-lg placeholder:text-muted-foreground p-0 h-auto"
          />
          <Button type="submit" size="icon" disabled={isLoading || !input.trim()} aria-label="Send message" className="bg-primary/90 hover:bg-primary text-primary-foreground glow-primary w-8 h-8">
             <Send className="w-4 h-4" />
          </Button>
        </form>
      </footer>
       <style jsx>{`
        .glow-primary {
          filter: drop-shadow(0 0 5px hsl(var(--primary) / 0.8));
        }
        .glow-primary-text {
          text-shadow: 0 0 8px hsl(var(--primary) / 0.8);
        }
        .text-foreground {
           text-shadow: 0 0 5px hsl(var(--foreground) / 0.7);
        }
      `}</style>
    </div>
  );
}
