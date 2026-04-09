"use client";

import Link from "next/link";
import { colors, type ChatSession } from "./constants";

interface ChatSidebarProps {
  sessions: ChatSession[];
  activeSessionId: string;
  mobileMenuOpen: boolean;
  sidebarCollapsed: boolean;
  onCreateNewSession: () => void;
  onSwitchSession: (session: ChatSession) => void;
  onEditTitle: (id: string, title: string) => void;
  onDeleteSession: (id: string) => void;
  onCloseMobileMenu: () => void;
}

export function ChatSidebar({
  sessions,
  activeSessionId,
  mobileMenuOpen,
  sidebarCollapsed,
  onCreateNewSession,
  onSwitchSession,
  onEditTitle,
  onDeleteSession,
  onCloseMobileMenu,
}: ChatSidebarProps) {
  return (
    <>
      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-40 md:hidden"
          onClick={onCloseMobileMenu}
        />
      )}

      <aside
        className={`fixed left-0 top-0 h-full z-50 flex flex-col p-4 transition-all duration-300 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        } ${sidebarCollapsed ? "md:-translate-x-full" : "md:translate-x-0"}`}
        style={{
          width: "260px",
          backgroundColor: colors["surface-container-low"],
          fontFamily: "'Manrope', sans-serif",
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-2 mb-8">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-lg"
            style={{
              background: `linear-gradient(135deg, ${colors.primary}, ${colors["primary-container"]})`,
              boxShadow: "0 4px 20px rgba(74, 64, 224, 0.25)",
            }}
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
          <div>
            <h1
              className="text-xl font-bold tracking-tight"
              style={{
                color: colors.primary,
                fontFamily: "'Manrope', sans-serif",
              }}
            >
              D-Yong AI
            </h1>
            {/* <p
              className="text-[10px] uppercase tracking-widest font-bold opacity-70"
              style={{ color: colors["on-surface-variant"] }}
            >
              越努力，越幸运
            </p> */}
          </div>
        </div>

        {/* New Chat Button */}
        <button
          onClick={onCreateNewSession}
          className="flex items-center justify-center gap-2 w-full py-2 mb-5 rounded-sm font-bold text-sm transition-all active:scale-95 duration-150 text-white shadow-lg"
          style={{
            backgroundColor: colors.primary,
            boxShadow: "0 4px 20px rgba(74, 64, 224, 0.25)",
            fontFamily: "'Manrope', sans-serif",
          }}
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
          新对话
        </button>

        {/* Session List */}
        <div className="flex-1 overflow-y-auto lucid-scrollbar space-y-1">
          <p
            className="px-2 pb-2 text-[10px] font-bold uppercase tracking-wider"
            style={{ color: colors["on-surface-variant"] }}
          >
            历史对话
          </p>
          {sessions.map((session) => (
            <div
              key={session.id}
              onClick={() => onSwitchSession(session)}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-full cursor-pointer transition-all duration-200 ${
                session.id === activeSessionId
                  ? "font-bold"
                  : "hover:bg-white/30"
              }`}
              style={{
                backgroundColor:
                  session.id === activeSessionId
                    ? "rgba(255,255,255,0.5)"
                    : "transparent",
                color:
                  session.id === activeSessionId
                    ? colors.primary
                    : colors["on-surface-variant"],
              }}
            >
              {/* Session Icon */}
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                style={{
                  backgroundColor:
                    session.id === activeSessionId
                      ? `${colors.primary}15`
                      : "rgba(255,255,255,0.3)",
                }}
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  style={{
                    color:
                      session.id === activeSessionId
                        ? colors.primary
                        : colors["on-surface-variant"],
                  }}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>

              <span className="truncate flex-1 text-[14px]">
                {session.title}
              </span>
              {session.id === activeSessionId && (
                <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditTitle(session.id, session.title);
                    }}
                    className="p-1.5 rounded-full hover:bg-white/50 transition-colors"
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                      />
                    </svg>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSession(session.id);
                    }}
                    className="p-1.5 rounded-full hover:bg-white/50 transition-colors"
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Bottom Actions */}
        <div
          className="pt-4 space-y-1"
          style={{ borderTop: `1px solid ${colors["outline-variant"]}30` }}
        >
          <Link
            className="flex items-center gap-3 px-3 py-3 rounded-full cursor-pointer transition-colors hover:bg-white/30"
            style={{ color: colors["on-surface-variant"] }}
            href="/copilot"
            title="CopilotKit AI 助手"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            <span className="text-[13px] font-medium">copilot-kit</span>
          </Link>
          <Link
            href="/rag"
            className="flex items-center gap-3 px-3 py-3 rounded-full cursor-pointer transition-colors hover:bg-white/30"
            style={{ color: colors["on-surface-variant"] }}
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span className="text-[13px] font-medium">知识库</span>
          </Link>
          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-3 rounded-full cursor-pointer transition-colors hover:bg-white/30"
            style={{ color: colors["on-surface-variant"] }}
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
            <span className="text-[13px] font-medium">关于我</span>
          </Link>
        </div>
      </aside>
    </>
  );
}
