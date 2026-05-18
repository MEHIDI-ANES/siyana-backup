import React, { useEffect, useRef } from 'react';
import type { Message } from '../hooks/useChat';
import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';
import styles from '../AIAssistant.module.css';

interface Props {
  messages: Message[];
  isTyping: boolean;
  onSuggestion: (text: string) => void;
}

const SUGGESTIONS = [
  'What assets are in Zone 3?',
  'Show me open work orders',
  'Which machines failed this month?',
  'What parts are low in stock?'
];

export default function ChatMessages({ messages, isTyping, onSuggestion }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  if (messages.length === 0 && !isTyping) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyIcon}>
          <LargeBotIcon />
        </div>
        <h2 className={styles.emptyTitle}>Siyana AI Assistant</h2>
        <p className={styles.emptySubtitle}>
          Ask me anything about your maintenance data
        </p>
        <div className={styles.suggestions}>
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              className={styles.suggestionChip}
              onClick={() => onSuggestion(s)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.messageList}>
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}
      {isTyping && <TypingIndicator />}
      <div ref={bottomRef} />
    </div>
  );
}

function LargeBotIcon() {
  return (
    <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#FF6B00" strokeWidth="1.5">
      <path d="M12 8V4H8" />
      <rect width="16" height="12" x="4" y="8" rx="2" />
      <path d="M2 14h2" />
      <path d="M20 14h2" />
      <path d="M15 13v2" />
      <path d="M9 13v2" />
    </svg>
  );
}
