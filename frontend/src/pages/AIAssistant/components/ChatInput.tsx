import React, { KeyboardEvent } from 'react';
import TextareaAutosize from 'react-textarea-autosize';
import type { ModelId } from '../hooks/useChat';
import styles from '../AIAssistant.module.css';

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  isStreaming: boolean;
  model: ModelId;
  onModelChange: (m: ModelId) => void;
}

export default function ChatInput({
  value,
  onChange,
  onSend,
  isStreaming,
  model,
  onModelChange
}: Props) {
  const handleKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };

  return (
    <div className={styles.inputBar}>
      <div className={styles.inputInner}>
        <div className={styles.inputRow}>
          <TextareaAutosize
            className={styles.textarea}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask about your maintenance data..."
            minRows={1}
            maxRows={6}
            disabled={isStreaming}
          />
          <button
            className={`${styles.sendBtn} ${!value.trim() || isStreaming ? styles.sendBtnDisabled : ''}`}
            onClick={onSend}
            disabled={!value.trim() || isStreaming}
            aria-label="Send"
          >
            <SendIcon />
          </button>
        </div>
        <div className={styles.inputFooter}>
          <select
            className={styles.modelSelect}
            value={model}
            onChange={(e) => onModelChange(e.target.value as ModelId)}
          >
            <option value="qwen3:1.7b">qwen3:1.7b (fast)</option>
            <option value="qwen3:4b">qwen3:4b</option>
          </select>
          <span className={styles.inputHint}>
            Press Enter to send · Shift+Enter for new line
          </span>
        </div>
      </div>
    </div>
  );
}

function SendIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}
