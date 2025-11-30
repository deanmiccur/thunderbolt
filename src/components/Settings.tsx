'use client';

import { useState, useEffect, useCallback } from 'react';
import { type Settings } from '@/app/page';

interface SettingsComponentProps {
  settings: Settings;
  onExit: (newSettings: Settings | null) => void;
}

const IDLE_DELAY_OPTIONS = [
  { label: '10 seconds', value: 10000 },
  { label: '30 seconds', value: 30000 },
  { label: '1 minute', value: 60000 },
  { label: '5 minutes', value: 300000 },
];

export const SettingsComponent = ({ settings: initialSettings, onExit }: SettingsComponentProps) => {
  const [localSettings, setLocalSettings] = useState<Settings>(initialSettings);
  const [selectedOption, setSelectedOption] = useState(0);

  const options = [
    {
      name: 'dnd',
      label: 'Do Not Disturb',
      type: 'toggle',
      description: 'Enable/disable proactive idle prompts.',
    },
    {
      name: 'responseMode',
      label: 'Response Mode',
      type: 'select',
      options: ['typing', 'instant'],
      description: 'Choose how AI responses are displayed.',
    },
    {
      name: 'idleDelay',
      label: 'Idle Delay',
      type: 'select',
      options: IDLE_DELAY_OPTIONS.map(o => o.value),
      optionLabels: IDLE_DELAY_OPTIONS.map(o => o.label),
      description: 'Time before an idle prompt appears.',
    },
     {
      name: 'save',
      label: '[ Save and Exit ]',
      type: 'action',
      description: 'Save settings and return to the terminal.'
    },
     {
      name: 'exit',
      label: '[ Exit Without Saving ]',
      type: 'action',
      description: 'Return to the terminal without saving changes.'
    }
  ];

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (e.key === 'ArrowUp') {
      setSelectedOption(prev => (prev > 0 ? prev - 1 : options.length - 1));
    } else if (e.key === 'ArrowDown') {
      setSelectedOption(prev => (prev < options.length - 1 ? prev + 1 : 0));
    } else if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const current = options[selectedOption];
      if (current.type === 'toggle') {
        setLocalSettings(s => ({ ...s, dnd: !s.dnd }));
      } else if (current.name === 'responseMode') {
          setLocalSettings(s => ({...s, responseMode: s.responseMode === 'typing' ? 'instant' : 'typing'}));
      } else if (current.name === 'idleDelay') {
        const currentIndex = IDLE_DELAY_OPTIONS.findIndex(o => o.value === localSettings.idleDelay);
        const direction = e.key === 'ArrowRight' ? 1 : -1;
        let nextIndex = currentIndex + direction;
        if (nextIndex >= IDLE_DELAY_OPTIONS.length) nextIndex = 0;
        if (nextIndex < 0) nextIndex = IDLE_DELAY_OPTIONS.length -1;
        setLocalSettings(s => ({...s, idleDelay: IDLE_DELAY_OPTIONS[nextIndex].value }));
      }
    } else if (e.key === 'Enter') {
      const current = options[selectedOption];
      if (current.name === 'save') {
        onExit(localSettings);
      } else if (current.name === 'exit') {
        onExit(null); // Pass null to indicate no changes should be saved
      }
    } else if (e.key === 'Escape') {
      onExit(null); // Exit without saving on Escape
    }
  }, [selectedOption, localSettings, onExit, options]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  const getOptionValue = (option: any) => {
    if (option.name === 'dnd') {
        return localSettings.dnd ? 'Enabled' : 'Disabled';
    }
    if (option.name === 'responseMode') {
        return localSettings.responseMode;
    }
    if (option.name === 'idleDelay') {
        return IDLE_DELAY_OPTIONS.find(o => o.value === localSettings.idleDelay)?.label;
    }
    return '';
  }

  return (
    <div className="p-4 border border-primary rounded-lg text-primary">
      <h2 className="text-lg font-bold mb-4">[ THUNDERBOLT SETTINGS ]</h2>
      <p className="text-sm text-muted-foreground mb-4">Use Arrow Keys to navigate, Space/Arrow Keys to change values, and Enter to select an action.</p>
      
      <div className="space-y-2">
        {options.map((option, index) => (
          <div key={option.name} className={`flex items-center gap-4 p-2 rounded ${selectedOption === index ? 'bg-primary text-black' : ''}`}>
            <span className={`w-4 text-right ${selectedOption === index ? 'text-black' : 'text-primary'}`}>{selectedOption === index ? '>' : ''}</span>
            <div className='flex-1 flex justify-between'>
                <div className="flex flex-col">
                    <span className="font-bold">{option.label}</span>
                     <span className={`text-xs ${selectedOption === index ? 'text-gray-800' : 'text-muted-foreground'}`}>{option.description}</span>
                </div>
                {option.type !== 'action' && (
                    <span className={`font-bold ${selectedOption === index ? 'text-black' : 'text-accent'}`}>
                        {getOptionValue(option)}
                    </span>
                )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

    