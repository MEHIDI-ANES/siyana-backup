import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import type { Message } from '../hooks/useChat';
import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';
import styles from '../AIAssistant.module.css';

interface Props {
  messages: Message[];
  isTyping: boolean;
  onSuggestion: (text: string) => void;
  onSendMessage: (text: string) => void;
}

const SUGGESTIONS = [
  { text: 'What assets are in Zone 3?', icon: <MachineIcon /> },
  { text: 'Show me open work orders', icon: <WrenchIcon /> },
  { text: "What's the machine temperature?", icon: <ThermometerIcon /> },
  { text: 'Stop the motor', icon: <StopCircleIcon /> }
];

export default function ChatMessages({ messages, isTyping, onSuggestion, onSendMessage }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  if (messages.length === 0 && !isTyping) {
    return (
      <motion.div
        className={styles.emptyState}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      >
        <div className={styles.emptyIcon}>
          <LargeBotIcon />
        </div>
        <h2 className={styles.emptyTitle}>Siyana AI Assistant</h2>
        <p className={styles.emptySubtitle}>
          Powered by qwen3 &bull; SARL TAMMY CMMS
        </p>
        <div className={styles.suggestions}>
          {SUGGESTIONS.map((s, i) => (
            <motion.button
              key={s.text}
              className={styles.suggestionCard}
              onClick={() => onSuggestion(s.text)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: i * 0.07, ease: 'easeOut' }}
            >
              <div className={styles.suggestionCardIcon}>{s.icon}</div>
              <span className={styles.suggestionCardText}>{s.text}</span>
            </motion.button>
          ))}
        </div>
      </motion.div>
    );
  }

  return (
    <div className={styles.messageList}>
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} onSendMessage={onSendMessage} />
      ))}
      {isTyping && <TypingIndicator />}
      <div ref={bottomRef} />
    </div>
  );
}

function LargeBotIcon() {
  return (
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" strokeWidth="1.5">
      <path d="M12 8V4H8" stroke="#FF6B00" />
      <rect width="16" height="12" x="4" y="8" rx="2" stroke="#FF6B00" fill="rgba(255,107,0,0.08)" />
      <path d="M2 14h2" stroke="#FF6B00" />
      <path d="M20 14h2" stroke="#FF6B00" />
      <circle cx="9" cy="13" r="1" fill="#FF6B00" />
      <circle cx="15" cy="13" r="1" fill="#FF6B00" />
    </svg>
  );
}

function MachineIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  );
}

function WrenchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

function BoxIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  );
}

function ThermometerIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
    </svg>
  );
}

function StopCircleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <rect x="9" y="9" width="6" height="6" />
    </svg>
  );
}
