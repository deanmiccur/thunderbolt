'use client';

import { useState, useRef, useEffect, type FormEvent } from 'react';
import { Bot, User, Send, Trash2, Loader2 } from 'lucide-react';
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
        content: "Sorry, I couldn't get a response. Please try again.",
      };
      setMessages(prev => [...prev, errorMessage]);
      toast({
        variant: "destructive",
        title: "Oh no! Something went wrong.",
        description: "There was a problem communicating with the AI. Please check your connection and try again.",
      })
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
  };

  return (
    <div className="flex flex-col h-screen bg-background text-foreground font-code">
       <header className="flex items-center justify-between p-4 border-b bg-card shadow-[0_0_15px_hsl(var(--primary)/0.5)] z-10">
        <div className="flex items-center gap-3">
          <Avatar className="w-10 h-10 border-2 border-primary glow-primary">
            <AvatarFallback className='bg-transparent'><Bot className="w-5 h-5 text-primary" /></AvatarFallback>
          </Avatar>
          <h1 className="text-xl font-bold font-headline text-primary glow-primary-text">SageHack</h1>
        </div>
        <Button variant="ghost" size="icon" onClick={handleClearChat} aria-label="Clear chat" className="text-primary hover:text-primary hover:bg-primary/10 glow-primary-text">
          <Trash2 className="w-5 h-5" />
        </Button>
      </header>

      <main className="flex-1 overflow-y-auto" ref={scrollContainerRef}>
        <div className="p-4 md:p-6">
          {messages.length === 0 ? (
             <div className="flex flex-col items-center justify-center text-center text-muted-foreground" style={{height: 'calc(100vh - 160px)'}}>
               <Bot className="w-16 h-16 mb-4 text-primary glow-primary" />
               <h2 className="text-2xl font-semibold text-foreground">Welcome, operator.</h2>
               <p>Sage is online. Ready for your command.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map(message => (
                <div key={message.id} className="animate-in fade-in">
                  {message.role === 'user' ? (
                    <div className="flex gap-2 items-start">
                      <span className="text-primary glow-primary-text font-bold">&gt;</span>
                      <p className="flex-1 text-accent-foreground">{message.content}</p>
                    </div>
                  ) : (
                    <div className="flex gap-2 items-start">
                      <span className="text-primary glow-primary-text w-4">[S]</span>
                      <p className="flex-1 text-foreground">{message.content}</p>
                    </div>
                  )}
                </div>
              ))}
              {isLoading && (
                <div className="flex items-start gap-2 text-muted-foreground">
                  <span className="text-primary glow-primary-text w-4">[S]</span>
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    <span>Processing...</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <footer className="p-4 border-t bg-card z-10 shadow-[0_0_15px_hsl(var(--primary)/0.5)]">
        <form onSubmit={handleSendMessage} className="flex items-center gap-2 max-w-4xl mx-auto">
          <span className="text-primary glow-primary-text font-bold text-lg">&gt;</span>
          <Input
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Enter command..."
            autoComplete="off"
            disabled={isLoading}
            className="flex-1 bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 text-base text-accent-foreground placeholder:text-muted-foreground"
          />
          <Button type="submit" size="icon" disabled={isLoading || !input.trim()} aria-label="Send message" className="bg-primary/90 hover:bg-primary text-primary-foreground glow-primary">
             <Send className="w-5 h-5" />
          </Button>
        </form>
      </footer>
       <style jsx>{`
        .glow-primary {
          filter: drop-shadow(0 0 3px hsl(var(--primary)));
        }
        .glow-primary-text {
          text-shadow: 0 0 5px hsl(var(--primary)));
        }
        .glow-accent {
          filter: drop-shadow(0 0 3px hsl(var(--accent)));
        }
      `}</style>
    </div>
  );
}
