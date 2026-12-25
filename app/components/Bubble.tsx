'use client';

import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import type { SourceCitation } from '@/lib/rag';
import { LogoMark } from './LogoMark';
import {
  AlertIcon,
  BookOpenIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  RefreshIcon,
} from './Icons';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: SourceCitation[];
  isError?: boolean;
}

interface BubbleProps {
  message: ChatMessage;
  isLatestAssistant?: boolean;
  isLoading?: boolean;
  onRetry?: () => void;
}

export const Bubble: React.FC<BubbleProps> = ({
  message,
  isLatestAssistant = false,
  isLoading = false,
  onRetry,
}) => {
  const [copied, setCopied] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(true);

  const isUser = message.role === 'user';
  const hasSources =
    !isUser && Array.isArray(message.sources) && message.sources.length > 0;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  if (isUser) {
    return (
      <div className="message-row user">
        <div className="user-bubble">{message.content}</div>
      </div>
    );
  }

  if (message.isError) {
    return (
      <div className="message-row assistant">
        <div className="message-avatar">
          <LogoMark size={28} />
        </div>
        <div className="message-body">
          <div className="message-meta">
            <span className="message-author">FitLogic Coach</span>
            <span className="error-pill">Request failed</span>
          </div>
          <div className="error-card" role="alert">
            <AlertIcon size={16} className="error-card-icon" />
            <div className="error-card-content">
              <p className="error-card-text">{message.content}</p>
              {onRetry && (
                <button
                  type="button"
                  className="inline-action-btn retry"
                  onClick={onRetry}
                  disabled={isLoading}
                >
                  <RefreshIcon size={13} />
                  Retry request
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="message-row assistant">
      <div className="message-avatar">
        <LogoMark size={28} />
      </div>
      <div className="message-body">
        <div className="message-meta">
          <span className="message-author">FitLogic Coach</span>
          {hasSources && (
            <span className="grounded-badge">
              <span className="grounded-dot" />
              {message.sources!.length}{' '}
              {message.sources!.length === 1 ? 'source' : 'sources'} cited
            </span>
          )}
        </div>

        <div className="assistant-prose">
          <ReactMarkdown>{message.content}</ReactMarkdown>
        </div>

        {hasSources && (
          <div className="sources-section" aria-label="Retrieved knowledge sources">
            <button
              type="button"
              className="sources-toggle"
              onClick={() => setSourcesOpen((prev) => !prev)}
              aria-expanded={sourcesOpen}
            >
              <BookOpenIcon size={13} />
              <span>Grounded Knowledge Sources</span>
              <span className="sources-count">{message.sources!.length}</span>
              <ChevronDownIcon
                size={14}
                className={`sources-chevron ${sourcesOpen ? 'open' : ''}`}
              />
            </button>

            {sourcesOpen && (
              <div className="sources-grid">
                {message.sources!.map((src, idx) => {
                  const pct = Math.round(src.similarity * 100);
                  return (
                    <div
                      key={src.source}
                      className="source-card"
                      title={`${src.source} — cosine similarity ${pct}%`}
                    >
                      <div className="source-card-header">
                        <span className="source-index">{idx + 1}</span>
                        <span className="source-title">{src.title}</span>
                      </div>
                      <div className="source-card-footer">
                        <span className="source-file">{src.source}</span>
                        <span className="source-score">{pct}%</span>
                      </div>
                      <div className="source-meter" aria-hidden="true">
                        <div
                          className="source-meter-fill"
                          style={{ width: `${Math.min(100, Math.max(8, pct))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="message-actions">
          <button
            type="button"
            className="action-btn"
            onClick={handleCopy}
            aria-label="Copy response"
          >
            {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          {isLatestAssistant && onRetry && (
            <button
              type="button"
              className="action-btn"
              onClick={onRetry}
              disabled={isLoading}
              aria-label="Regenerate response"
            >
              <RefreshIcon size={13} />
              <span>Regenerate</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
