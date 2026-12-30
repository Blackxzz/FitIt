import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  KeyRound,
  Loader2,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { QUICK_CHAT_QUESTIONS } from '../data/healthData';
import { askDietChatWithGemini, formatGeminiError } from '../services/gemini';
import type { ChatMessage, DailyProgress } from '../types';

interface DietChatTabProps {
  apiKey: string;
  messages: ChatMessage[];
  todayProgress: DailyProgress;
  onUpdateMessages: (next: ChatMessage[]) => void;
  onOpenSettings: () => void;
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  // Lightweight safe bold renderer for **text**
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function MessageText({ text, isUser }: { text: string; isUser: boolean }) {
  if (isUser) {
    return <p className="whitespace-pre-wrap text-sm leading-relaxed">{text}</p>;
  }

  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-[#D8DFDB]">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-0.5">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#34D399]" />
              <span className="flex-1">{renderInlineFormatting(bulletMatch[1])}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
}

export const DietChatTab: React.FC<DietChatTabProps> = ({
  apiKey,
  messages,
  todayProgress,
  onUpdateMessages,
  onOpenSettings,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, loading]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    if (!apiKey) {
      onOpenSettings();
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };

    const nextWithUser = [...messages, userMsg];
    onUpdateMessages(nextWithUser);
    setInput('');
    setLoading(true);

    try {
      const reply = await askDietChatWithGemini({
        apiKey,
        history: messages,
        userMessage: text,
        todayProgress,
      });
      onUpdateMessages([
        ...nextWithUser,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: reply,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      onUpdateMessages([
        ...nextWithUser,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: formatGeminiError(err),
          timestamp: new Date().toISOString(),
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[calc(100dvh-13.5rem)] min-h-[460px] max-h-[760px] flex-col rounded-2xl border border-[#23272B] bg-[#111315] animate-fade-up md:h-[calc(100dvh-9rem)]">
      {/* Chat Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[#23272B] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0E241C] text-[#34D399]">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#F4F5F6]">
              Personal Diet Q&amp;A
            </h2>
            <p className="text-[11px] text-[#9CA6A2]">
              Pre-loaded with your labs &amp; 7-day Kerala plan · gemini-3.5-flash-lite
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!apiKey && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1 rounded-lg bg-[#147C5B] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#18916B]"
            >
              <KeyRound className="h-3 w-3" />
              API Key
            </button>
          )}
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => onUpdateMessages([])}
              title="Clear conversation"
              className="rounded-lg p-1.5 text-[#6E7874] transition hover:bg-[#2A1215] hover:text-[#FCA5A5]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Missing Key Banner */}
      {!apiKey && (
        <div className="mx-4 mt-3 flex items-center gap-2 rounded-xl border border-[#6B4A10] bg-[#211806] px-3 py-2 text-xs text-[#FCD34D]">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#FBBF24]" />
          <span className="flex-1">Add your Gemini API key in Settings to start chatting.</span>
          <button type="button" onClick={onOpenSettings} className="font-bold underline">
            Setup
          </button>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0E241C] text-[#34D399]">
              <Sparkles className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-base font-bold text-[#F4F5F6]">
              Ask Noel&apos;s Nutrition Assistant
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#9CA6A2]">
              Write in English, Manglish, or Malayalam. Ask about meal swaps, Kerala dishes, portion sizes, or your lab targets.
            </p>
            <div className="mt-5 grid w-full max-w-lg grid-cols-1 gap-2 sm:grid-cols-2">
              {QUICK_CHAT_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="rounded-xl border border-[#23272B] bg-[#16191C] px-3 py-2.5 text-left text-xs font-medium text-[#E5EAE7] transition hover:border-[#1F5441] hover:bg-[#0E241C] hover:text-[#6EE7B7]"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 sm:max-w-[78%] ${
                      isUser
                        ? 'rounded-br-md bg-[#147C5B] text-white'
                        : msg.error
                          ? 'rounded-bl-md border border-[#6E2329] bg-[#251013] text-[#FCA5A5]'
                          : 'rounded-bl-md border border-[#23272B] bg-[#1A1D20] text-[#E5EAE7]'
                    }`}
                  >
                    <MessageText text={msg.text} isUser={isUser} />
                    <div
                      className={`mt-1 text-[10px] ${
                        isUser ? 'text-white/70 text-right' : 'text-[#6E7874]'
                      }`}
                    >
                      {new Date(msg.timestamp).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
            {loading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-[#23272B] bg-[#1A1D20] px-3.5 py-2.5 text-xs font-medium text-[#9CA6A2]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#34D399]" />
                  Thinking...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="border-t border-[#23272B] p-3"
      >
        <div className="flex items-end gap-2">
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder='Ask about food swaps in English, Manglish, or മലയാളം...'
            className="max-h-28 min-h-[42px] flex-1 resize-none rounded-xl border border-[#2A3036] bg-[#16191C] px-3.5 py-2.5 text-sm text-[#F4F5F6] placeholder:text-[#6E7874] focus:border-[#10B981] focus:bg-[#0F1214] focus:outline-none focus:ring-2 focus:ring-[#10B981]/20"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            aria-label="Send message"
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-[#147C5B] text-white transition hover:bg-[#18916B] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
