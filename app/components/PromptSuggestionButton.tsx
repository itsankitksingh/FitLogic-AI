import React from 'react';
import { ArrowUpRightIcon } from './Icons';

interface PromptSuggestionButtonProps {
  category: string;
  title: string;
  prompt: string;
  icon: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}

export const PromptSuggestionButton: React.FC<PromptSuggestionButtonProps> = ({
  category,
  title,
  prompt,
  icon,
  onClick,
  disabled,
}) => {
  return (
    <button
      type="button"
      className="starter-card"
      onClick={onClick}
      disabled={disabled}
      title={prompt}
    >
      <div className="starter-card-top">
        <span className="starter-card-icon">{icon}</span>
        <span className="starter-card-category">{category}</span>
        <ArrowUpRightIcon className="starter-card-arrow" size={15} />
      </div>
      <div className="starter-card-title">{title}</div>
      <div className="starter-card-desc">{prompt}</div>
    </button>
  );
};
