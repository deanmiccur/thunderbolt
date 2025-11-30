'use client';

import { useState, useRef, useEffect, type FormEvent } from 'react';
import { Input } from '@/components/ui/input';
import { getAIResponse, getIdlePrompt } from './actions';
import { useToast } from "@/hooks/use-toast";
import { SettingsComponent } from '@/components/Settings';

type Message = {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
};

export type Settings = {
  dnd: boolean;
  idleDelay: number;
  responseMode: 'typing' | 'instant';
}

const UserPrompt = () => <span className="text-primary">user@thunderbolt:~$</span>;
const AssistantPrompt = () => <span className="text-primary">thunderbolt@bot:~$</span>;
const SystemCommandPrompt = () => <span className="text-primary">sys@thunderbolt:~$</span>;


const settingsCommandText = `To view and edit settings, type '/tb settings'`;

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
  const [showSettings, setShowSettings] = useState(false);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [systemCommand, setSystemCommand] = useState<string | null>(null);
  const [userInfo, setUserInfo] = useState<string[]>([]);
  const [settings, setSettings] = useState<Settings>({
    dnd: true,
    idleDelay: 30000,
    responseMode: 'typing',
  });
  
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const inactivityTimer = useRef<NodeJS.Timeout | null>(null);

  // Load settings and user info from localStorage on initial render
  useEffect(() => {
    try {
      const savedSettings = localStorage.getItem('thunderboltSettings');
      if (savedSettings) {
        setSettings(JSON.parse(savedSettings));
      }
      const savedUserInfo = localStorage.getItem('thunderboltUserInfo');
      if (savedUserInfo) {
        setUserInfo(JSON.parse(savedUserInfo));
      }
    } catch (error) {
      console.error("Failed to load settings from localStorage", error);
    }
  }, []);

  // Save settings to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('thunderboltSettings', JSON.stringify(settings));
    } catch (error) {
      console.error("Failed to save settings to localStorage", error);
    }
  }, [settings]);

  // Save user info to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('thunderboltUserInfo', JSON.stringify(userInfo));
    } catch (error) {
      console.error("Failed to save user info to localStorage", error);
    }
  }, [userInfo]);


  const handleInactivity = async () => {
     if (isLoading || isTyping || document.hasFocus() === false || settings.dnd) return;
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
         if (settings.responseMode === 'typing') {
            setIsTyping(true);
         }
       }
     } catch (error) {
       // Do nothing, fail silently
     } finally {
        setIsLoading(false);
       if (settings.responseMode !== 'typing') {
         setTimeout(() => inputRef.current?.focus(), 0);
       }
     }
  };

  const resetInactivityTimer = () => {
    if (inactivityTimer.current) {
      clearTimeout(inactivityTimer.current);
    }
    if (!settings.dnd) {
      inactivityTimer.current = setTimeout(handleInactivity, settings.idleDelay);
    }
  };
  
  useEffect(() => {
    resetInactivityTimer();
    return () => {
      if (inactivityTimer.current) {
        clearTimeout(inactivityTimer.current);
      }
    };
  }, [settings.dnd, settings.idleDelay, settings.responseMode]); // Added responseMode
  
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
  }, [messages, isLoading, isTyping, showSettings]);
  
  useEffect(() => {
    if (!isTyping && !showSettings) { // <-- ensure settings isn't showing
      inputRef.current?.focus();
    }
  }, [isTyping, isLoading, showSettings]); // <-- added showSettings dependency

  const handleSystemCommand = (command: string) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: command,
    };
    if (command.trim()) {
      setCommandHistory(prev => [command, ...prev]);
    }
    setHistoryIndex(-1);

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    
    if (command.trim() === '/tb settings') {
        setShowSettings(true);
    } else {
        const systemResponse: Message = {
            id: (Date.now() + 1).toString(),
            role: 'system',
            content: `Unknown command: '${command}'. ${settingsCommandText}`,
        };
        setMessages(prev => [...prev, systemResponse]);
    }
  }

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || isTyping) return;
    
    const currentInput = input; // Capture before clearing
    if (currentInput.trim()) {
      setCommandHistory(prev => [currentInput, ...prev].slice(0, 50)); // Limit history
    }
    setHistoryIndex(-1);
    setInput('');
    setSystemCommand(null); // Clear previous system command

    if (currentInput.startsWith('/tb')) {
        handleSystemCommand(currentInput);
        return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: currentInput,
    };
    
    // Optimistically add user message to the UI
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    let newSystemMessages: Message[] = [];
    
    // When user sends a message, disable DND to allow idle prompts later
    if (settings.dnd) {
      setSettings(s => ({ ...s, dnd: false }));
       const dndMessage: Message = {
         id: (Date.now() + 2).toString(),
         role: 'system',
         content: `Do Not Disturb has been disabled.`
       }
       newSystemMessages.push(dndMessage);
    }

    try {
      const history = messages.filter(m => m.role === 'user' || m.role === 'assistant').map(({role, content}) => ({role, content}));
      const aiResult = await getAIResponse(currentInput, history, userInfo);

      if (aiResult.success) {
        if (aiResult.shellCommand) {
          setSystemCommand(aiResult.shellCommand);
        }
        
        if (aiResult.newUserInfo && aiResult.newUserInfo.length > 0) {
            const newFacts = aiResult.newUserInfo.filter(fact => !userInfo.includes(fact));
            if (newFacts.length > 0) {
              setUserInfo(prev => [...new Set([...prev, ...newFacts])]);
              const memoryMessage: Message = {
                id: (Date.now() + 3).toString(),
                role: 'system',
                content: `Thunderbolt has remembered ${newFacts.length} new fact${newFacts.length > 1 ? 's' : ''} about you.`
              }
              newSystemMessages.push(memoryMessage);
            }
        }

        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: aiResult.response,
        };
        
        // Add all system messages and the AI response together
        setMessages(prev => [...prev, ...newSystemMessages, aiMessage]);
        
        if (settings.responseMode === 'typing') {
            setIsTyping(true);
        } else {
            setIsLoading(false);
        }
        
        if (aiResult.dnd !== undefined && aiResult.dnd !== settings.dnd) {
          setSettings(s => ({ ...s, dnd: aiResult.dnd! }));
          const dndMessage: Message = {
             id: (Date.now() + 2).toString(),
             role: 'system',
             content: `Do Not Disturb has been ${aiResult.dnd ? 'enabled' : 'disabled'}.`
          }
          // Use setTimeout to ensure it's added after the main response flow
          setTimeout(() => setMessages(prev => [...prev, dndMessage]), 0);
        }
      } else {
        throw new Error(aiResult.error);
      }
    } catch (error: any) {
       const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "ERROR: Could not get a response. System may be offline.",
      };
      setMessages(prev => [...prev, ...newSystemMessages, errorMessage]);
      if (settings.responseMode === 'typing') {
        setIsTyping(true);
      } else {
        setIsLoading(false);
      }
      toast({
        variant: "destructive",
        title: "SYSTEM OFFLINE",
        description: "Failed to communicate with AI endpoint.",
      })
    }
  };
  
  const handleTypingFinished = () => {
    setIsTyping(false);
    setIsLoading(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  }

  const handleSettingsExit = (newSettings: Settings | null) => { // Allow null for exit without saving
    if (newSettings) {
        setSettings(newSettings);
    }
    setShowSettings(false);
    // Use a timeout to ensure the DOM has updated before focusing
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // This handler should only work when settings are NOT shown
    if (showSettings) return;

    if (e.key === 'ArrowUp') {
      if (commandHistory.length > 0) {
        e.preventDefault();
        const newIndex = Math.min(historyIndex + 1, commandHistory.length - 1);
        setHistoryIndex(newIndex);
        setInput(commandHistory[newIndex]);
      }
    } else if (e.key === 'ArrowDown') {
       if (commandHistory.length > 0) {
        e.preventDefault();
        const newIndex = Math.max(historyIndex - 1, -1);
        setHistoryIndex(newIndex);
        setInput(newIndex >= 0 ? commandHistory[newIndex] : '');
      }
    }
  };

  return (
    <div className="flex flex-col h-screen w-full items-center justify-center bg-black p-4" onClick={() => !showSettings && inputRef.current?.focus()}>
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
         {showSettings ? (
            <SettingsComponent
              settings={settings}
              onExit={handleSettingsExit}
            />
         ) : (
          <div className="space-y-2">
            <div className="flex gap-2">
              <AssistantPrompt /> <p>Thunderbolt Personal Assistant activated. {settingsCommandText}</p>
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
                    {isTyping && index === messages.length - 1 && settings.responseMode === 'typing' ? (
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
                onKeyDown={handleKeyDown}
                onChange={handleInputChange}
                placeholder=""
                autoComplete="off"
                disabled={isLoading || isTyping}
                className="flex-1 bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 p-0 h-auto"
              />
            </form>
          </div>
         )}
        </div>
      </div>
      <div className="w-full max-w-4xl h-32 mt-2 border-2 border-primary rounded-lg flex flex-col font-mono text-sm text-primary bg-black">
         <div className="flex-1 p-4 overflow-hidden">
            {systemCommand && (
                <div className="flex gap-2 items-start">
                    <SystemCommandPrompt />
                    <p className="flex-1 break-words">{systemCommand}</p>
                </div>
            )}
         </div>
      </div>
    </div>
  );
}
