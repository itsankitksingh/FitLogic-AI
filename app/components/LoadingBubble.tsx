import React from 'react';
import { LogoMark } from './LogoMark';

export const LoadingBubble: React.FC = () => {
  return (
    <div className="message-row assistant" role="status" aria-live="polite">
      <div className="message-avatar">
        <LogoMark size={28} />
      </div>
      <div className="message-body">
        <div className="message-meta">
          <span className="message-author">FitLogic Coach</span>
          <span className="status-inline">
            <span className="status-pulse-dot" />
            Searching library
          </span>
        </div>
        <div className="loading-card">
          <div className="typing-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <span className="loading-label">
            Retrieving sports-science sources and building your plan…
          </span>
        </div>
      </div>
    </div>
  );
};
