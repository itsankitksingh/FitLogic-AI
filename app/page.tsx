'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { PromptSuggestionRow } from './components/PromptSuggestionRow';
import { LoadingBubble } from './components/LoadingBubble';
import { Bubble, type ChatMessage } from './components/Bubble';
import { Sidebar, type ChatSession } from './components/Sidebar';
import { LogoMark } from './components/LogoMark';
import {
  ArrowUpIcon,
  MenuIcon,
  PlusIcon,
  SidebarIcon,
  SparkleIcon,
} from './components/Icons';

interface StoredSession {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
}

const STORAGE_KEY = 'fitlogic_sessions_v1';
const THEME_KEY = 'fitlogic_theme_v1';

function createSessionId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function deriveTitle(text: string): string {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  if (cleaned.length <= 42) return cleaned;
  return `${cleaned.slice(0, 42).trim()}…`;
}

const Home = () => {
  const [sessions, setSessions] = useState<StoredSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Hydrate theme and saved sessions from localStorage
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_KEY);
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setTheme(savedTheme);
        document.documentElement.setAttribute('data-theme', savedTheme);
      }

      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredSession[];
        if (Array.isArray(parsed)) {
          setSessions(parsed);
        }
      }
    } catch {
      // Ignore storage access errors
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist theme changes
  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme, hydrated]);

  // Persist sessions
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.slice(0, 30)));
    } catch {
      // Ignore storage errors
    }
  }, [sessions, hydrated]);

  // Auto-scroll when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  // Close mobile sidebar on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileSidebarOpen) {
        setMobileSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileSidebarOpen]);

  const upsertSession = useCallback(
    (sessionId: string, nextMessages: ChatMessage[], firstUserPrompt?: string) => {
      setSessions((prev) => {
        const existing = prev.find((s) => s.id === sessionId);
        const title =
          existing?.title ||
          (firstUserPrompt ? deriveTitle(firstUserPrompt) : 'New coaching session');

        const updated: StoredSession = {
          id: sessionId,
          title,
          updatedAt: Date.now(),
          messages: nextMessages,
        };

        const rest = prev.filter((s) => s.id !== sessionId);
        return [updated, ...rest];
      });
    },
    []
  );

  const sendMessage = async (
    text: string,
    options?: { baseMessages?: ChatMessage[]; sessionId?: string }
  ) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const currentSessionId = options?.sessionId || activeSessionId || createSessionId();
    if (!activeSessionId || options?.sessionId) {
      setActiveSessionId(currentSessionId);
    }

    const baseMessages = options?.baseMessages ?? messages;
    const userMessage: ChatMessage = {
      id: createSessionId(),
      role: 'user',
      content: trimmed,
    };

    const updatedMessages = [...baseMessages, userMessage];
    setMessages(updatedMessages);
    upsertSession(currentSessionId, updatedMessages, trimmed);
    setIsLoading(true);
    setInput('');

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages
            .filter((m) => !m.isError)
            .map(({ role, content }) => ({ role, content })),
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        const errorText =
          data?.error || `Request failed with status ${res.status}.`;
        const withError: ChatMessage[] = [
          ...updatedMessages,
          {
            id: createSessionId(),
            role: 'assistant',
            content: errorText,
            isError: true,
          },
        ];
        setMessages(withError);
        upsertSession(currentSessionId, withError, trimmed);
        return;
      }

      const assistantMessage: ChatMessage = {
        id: createSessionId(),
        role: 'assistant',
        content: data?.reply ?? 'No response received.',
        sources: Array.isArray(data?.sources) ? data.sources : [],
      };
      const finalMessages = [...updatedMessages, assistantMessage];
      setMessages(finalMessages);
      upsertSession(currentSessionId, finalMessages, trimmed);
    } catch (err) {
      console.error('Error:', err);
      const withError: ChatMessage[] = [
        ...updatedMessages,
        {
          id: createSessionId(),
          role: 'assistant',
          content: 'Network error while contacting FitLogic. Please try again.',
          isError: true,
        },
      ];
      setMessages(withError);
      upsertSession(currentSessionId, withError, trimmed);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetryLast = () => {
    if (isLoading || messages.length === 0) return;

    const lastUserIndex = [...messages]
      .map((m, i) => (m.role === 'user' ? i : -1))
      .filter((i) => i !== -1)
      .pop();

    if (lastUserIndex === undefined) return;
    const lastUserMessage = messages[lastUserIndex];
    const priorMessages = messages.slice(0, lastUserIndex);
    sendMessage(lastUserMessage.content, {
      baseMessages: priorMessages,
      sessionId: activeSessionId,
    });
  };

  const handlePromptClick = (prompt: string) => {
    if (isLoading) return;
    sendMessage(prompt);
  };

  const handleGuideClick = (prompt: string) => {
    if (isLoading) return;
    if (messages.length === 0) {
      sendMessage(prompt);
    } else {
      const freshId = createSessionId();
      setActiveSessionId(freshId);
      setMessages([]);
      sendMessage(prompt, { baseMessages: [], sessionId: freshId });
    }
  };

  const handleNewChat = () => {
    if (isLoading) return;
    setActiveSessionId('');
    setMessages([]);
    setInput('');
    textareaRef.current?.focus();
  };

  const handleSelectSession = (id: string) => {
    if (isLoading) return;
    const found = sessions.find((s) => s.id === id);
    if (!found) return;
    setActiveSessionId(found.id);
    setMessages(found.messages);
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (activeSessionId === id) {
      setActiveSessionId('');
      setMessages([]);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;
    sendMessage(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const noMessages = messages.length === 0;
  const activeSession = sessions.find((s) => s.id === activeSessionId);
  const sidebarSessions: ChatSession[] = sessions.map((s) => ({
    id: s.id,
    title: s.title,
    updatedAt: s.updatedAt,
    messageCount: s.messages.length,
  }));

  let lastAssistantIndex = -1;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].role === 'assistant') {
      lastAssistantIndex = i;
      break;
    }
  }

  return (
    <div className="app-shell">
      <Sidebar
        sessions={sidebarSessions}
        activeSessionId={activeSessionId}
        theme={theme}
        mobileOpen={mobileSidebarOpen}
        desktopCollapsed={desktopSidebarCollapsed}
        isLoading={isLoading}
        onNewChat={handleNewChat}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
        onGuideClick={handleGuideClick}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <main className="workspace">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-only"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open menu"
            >
              <MenuIcon size={18} />
            </button>
            <button
              type="button"
              className="icon-btn desktop-only"
              onClick={() => setDesktopSidebarCollapsed((prev) => !prev)}
              aria-label={desktopSidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
              title={desktopSidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
            >
              <SidebarIcon size={18} />
            </button>

            <div className="topbar-divider" />

            <div className="topbar-title-group">
              <span className="topbar-title">
                {activeSession?.title || 'New coaching session'}
              </span>
              <span className="topbar-rag-pill">
                <span className="grounded-dot" />
                RAG Grounded
              </span>
            </div>
          </div>

          <div className="topbar-right">
            {!noMessages && (
              <button
                type="button"
                className="topbar-new-btn"
                onClick={handleNewChat}
                disabled={isLoading}
              >
                <PlusIcon size={14} />
                <span>New chat</span>
              </button>
            )}
          </div>
        </header>

        <section className={`chat-scroll ${noMessages ? 'is-empty' : ''}`}>
          <div className="chat-container">
            {noMessages ? (
              <div className="welcome">
                <div className="welcome-badge">
                  <SparkleIcon size={13} />
                  <span>Evidence-Based Coaching · Astra DB RAG</span>
                </div>

                <div className="welcome-hero">
                  <LogoMark size={48} className="welcome-logo" />
                  <h1 className="welcome-title">
                    Train smarter with grounded AI guidance.
                  </h1>
                  <p className="welcome-subtitle">
                    Structured workout plans, nutrition strategies, and recovery
                    protocols—backed by citations from your curated sports-science
                    knowledge base.
                  </p>
                </div>

                <PromptSuggestionRow
                  onPromptClick={handlePromptClick}
                  disabled={isLoading}
                />

                <div className="welcome-trust-row">
                  <span>6 Sports-Science Guides</span>
                  <span className="trust-sep" aria-hidden="true" />
                  <span>Cosine Similarity Citations</span>
                  <span className="trust-sep" aria-hidden="true" />
                  <span>Safety-First Disclaimers</span>
                </div>
              </div>
            ) : (
              <div className="message-stream">
                {messages.map((m, idx) => (
                  <Bubble
                    key={m.id}
                    message={m}
                    isLatestAssistant={idx === lastAssistantIndex}
                    isLoading={isLoading}
                    onRetry={idx === lastAssistantIndex ? handleRetryLast : undefined}
                  />
                ))}
                {isLoading && <LoadingBubble />}
                <div ref={messagesEndRef} className="scroll-anchor" />
              </div>
            )}
          </div>
        </section>

        <footer className="composer-region">
          <div className="composer-container">
            <form onSubmit={handleSubmit} className="composer">
              <textarea
                ref={textareaRef}
                className="composer-input"
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isLoading}
                placeholder="Ask for a workout split, macro targets, running plan, or mobility routine..."
                aria-label="Message FitLogic"
              />
              <div className="composer-actions">
                <span className="composer-hint">
                  <kbd>Enter</kbd> to send · <kbd>Shift + Enter</kbd> new line
                </span>
                <button
                  type="submit"
                  className="send-btn"
                  disabled={isLoading || !input.trim()}
                  aria-label="Send message"
                >
                  {isLoading ? (
                    <span className="btn-spinner" aria-hidden="true" />
                  ) : (
                    <ArrowUpIcon size={16} />
                  )}
                </button>
              </div>
            </form>
            <p className="composer-disclaimer">
              FitLogic provides general fitness &amp; nutrition guidance grounded in
              curated guides. Consult a healthcare professional before starting any
              new plan.
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default Home;
