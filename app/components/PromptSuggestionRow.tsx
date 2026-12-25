import React from 'react';
import { PromptSuggestionButton } from './PromptSuggestionButton';
import { ActivityIcon, FlameIcon, LeafIcon, MonitorIcon } from './Icons';

type PromptSuggestionRowProps = {
  onPromptClick: (prompt: string) => void;
  disabled?: boolean;
};

const SUGGESTIONS = [
  {
    category: 'Training Plan',
    title: '7-day fat loss split',
    prompt: 'Create a 7-day workout plan for weight loss',
    icon: <FlameIcon size={16} />,
  },
  {
    category: 'Nutrition',
    title: 'High-protein vegan meals',
    prompt: 'What are some high-protein vegan meals?',
    icon: <LeafIcon size={16} />,
  },
  {
    category: 'Endurance',
    title: 'Build running stamina',
    prompt: 'How can I improve my running stamina?',
    icon: <ActivityIcon size={16} />,
  },
  {
    category: 'Desk Mobility',
    title: 'Routine for office workers',
    prompt:
      'Create a workout and nutrition guide for office workers who sit 8+ hours per day.',
    icon: <MonitorIcon size={16} />,
  },
];

export const PromptSuggestionRow: React.FC<PromptSuggestionRowProps> = ({
  onPromptClick,
  disabled,
}) => {
  return (
    <div className="starter-grid">
      {SUGGESTIONS.map((item) => (
        <PromptSuggestionButton
          key={item.prompt}
          category={item.category}
          title={item.title}
          prompt={item.prompt}
          icon={item.icon}
          disabled={disabled}
          onClick={() => onPromptClick(item.prompt)}
        />
      ))}
    </div>
  );
};
