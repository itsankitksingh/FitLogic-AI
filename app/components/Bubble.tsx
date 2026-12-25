import React from 'react';
import ReactMarkdown from 'react-markdown';
import type { SourceCitation } from '@/lib/rag';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: SourceCitation[];
  isError?: boolean;
}

interface BubbleProps {
  message: ChatMessage;
}

export const Bubble: React.FC<BubbleProps> = ({ message }) => {
  const isUser = message.role === 'user';
  const hasSources = !isUser && Array.isArray(message.sources) && message.sources.length > 0;

  return (
    <div
      className={`bubble ${isUser ? 'user' : 'assistant'}${message.isError ? ' error' : ''}`}
    >
      <ReactMarkdown>{message.content}</ReactMarkdown>
      {hasSources && (
        <div className="sources-bar" aria-label="Retrieved knowledge sources">
          <span className="sources-label">Sources:</span>
          <div className="sources-list">
            {message.sources!.map((src) => (
              <span
                key={src.source}
                className="source-pill"
                title={`${src.source} • similarity ${(src.similarity * 100).toFixed(0)}%`}
              >
                {src.title} ({Math.round(src.similarity * 100)}%)
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
