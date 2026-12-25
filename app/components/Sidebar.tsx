'use client';

import React from 'react';
import { LogoMark } from './LogoMark';
import {
  BookOpenIcon,
  CloseIcon,
  DumbbellIcon,
  MessageIcon,
  MoonIcon,
  PlusIcon,
  SunIcon,
  TrashIcon,
} from './Icons';

export interface ChatSession {
  id: string;
  title: string;
  updatedAt: number;
  messageCount: number;
}

const KNOWLEDGE_GUIDES = [
  {
    title: 'Strength Training Fundamentals',
    prompt: 'Explain the fundamentals of progressive overload and strength training for beginners.',
  },
  {
    title: 'Fat Loss & Weight Management',
    prompt: 'What are evidence-based principles for sustainable fat loss without losing muscle?',
  },
  {
    title: 'Cardio & Running Stamina',
    prompt: 'How should I structure my weekly cardio to build running stamina safely?',
  },
  {
    title: 'Nutrition & Vegan Protein',
    prompt: 'Give me a practical daily guide to hitting my protein targets with plant-based meals.',
  },
  {
    title: 'Desk Worker Mobility',
    prompt: 'Give me a 10-minute daily mobility routine to counteract sitting at a desk all day.',
  },
  {
    title: 'Recovery, Sleep & Safety',
    prompt: 'How do sleep and active recovery affect muscle growth and injury prevention?',
  },
];

interface SidebarProps {
  sessions: ChatSession[];
  activeSessionId: string;
  theme: 'dark' | 'light';
  mobileOpen: boolean;
  desktopCollapsed: boolean;
  isLoading: boolean;
  onNewChat: () => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onGuideClick: (prompt: string) => void;
  onToggleTheme: () => void;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  sessions,
  activeSessionId,
  theme,
  mobileOpen,
  desktopCollapsed,
  isLoading,
  onNewChat,
  onSelectSession,
  onDeleteSession,
  onGuideClick,
  onToggleTheme,
  onCloseMobile,
}) => {
  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`sidebar ${mobileOpen ? 'mobile-open' : ''} ${
          desktopCollapsed ? 'desktop-collapsed' : ''
        }`}
        aria-label="Workspace navigation"
      >
        <div className="sidebar-header">
          <div className="brand">
            <LogoMark size={28} />
            <div className="brand-text">
              <span className="brand-name">FitLogic</span>
              <span className="brand-badge">PRO AI</span>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn mobile-only"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="sidebar-cta">
          <button
            type="button"
            className="new-chat-btn"
            onClick={() => {
              onNewChat();
              onCloseMobile();
            }}
          >
            <PlusIcon size={15} />
            <span>New coaching session</span>
          </button>
        </div>

        <div className="sidebar-scroll">
          <div className="sidebar-section">
            <div className="sidebar-section-label">Recent Sessions</div>
            {sessions.length === 0 ? (
              <div className="sidebar-empty">
                <DumbbellIcon size={14} />
                <span>Your coaching history appears here.</span>
              </div>
            ) : (
              <ul className="session-list">
                {sessions.map((session) => {
                  const isActive = session.id === activeSessionId;
                  return (
                    <li key={session.id} className="session-item-wrap">
                      <button
                        type="button"
                        className={`session-item ${isActive ? 'active' : ''}`}
                        onClick={() => {
                          onSelectSession(session.id);
                          onCloseMobile();
                        }}
                      >
                        <MessageIcon size={14} className="session-icon" />
                        <span className="session-title">{session.title}</span>
                      </button>
                      <button
                        type="button"
                        className="session-delete-btn"
                        aria-label={`Delete ${session.title}`}
                        title="Delete session"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteSession(session.id);
                        }}
                      >
                        <TrashIcon size={13} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="sidebar-section">
            <div className="sidebar-section-label">
              <span>Knowledge Library</span>
              <span className="kb-status-tag">
                <span className="grounded-dot" />
                {KNOWLEDGE_GUIDES.length} indexed
              </span>
            </div>
            <ul className="kb-list">
              {KNOWLEDGE_GUIDES.map((guide) => (
                <li key={guide.title}>
                  <button
                    type="button"
                    className="kb-item"
                    disabled={isLoading}
                    onClick={() => {
                      onGuideClick(guide.prompt);
                      onCloseMobile();
                    }}
                    title={`Ask about ${guide.title}`}
                  >
                    <BookOpenIcon size={13} className="kb-icon" />
                    <span className="kb-title">{guide.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="sidebar-footer">
          <div className="engine-status">
            <span className="engine-dot" />
            <div className="engine-meta">
              <span className="engine-name">Gemini 2.5 Flash</span>
              <span className="engine-sub">Astra DB Vector RAG</span>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn theme-btn"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <SunIcon size={16} /> : <MoonIcon size={16} />}
          </button>
        </div>
      </aside>
    </>
  );
};
