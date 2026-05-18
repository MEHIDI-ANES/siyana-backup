import React, { useState, useRef, useEffect, useCallback } from 'react';
import SmartToyTwoToneIcon from '@mui/icons-material/SmartToyTwoTone';
import SendIcon from '@mui/icons-material/Send';
import styles from './AIChat.module.css';
import { apiUrl } from 'src/config';
import { authHeader } from 'src/utils/api';


interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface KeywordEndpoint {
  keywords: string[];
  endpoint: string;
  method: 'GET' | 'POST';
  body?: object;
}

const KEYWORD_ENDPOINTS: KeywordEndpoint[] = [
  {
    keywords: ['asset', 'machine', 'equipment', 'actif', 'équipement'],
    endpoint: 'assets/mini',
    method: 'GET'
  },
  {
    keywords: ['work order', 'workorder', ' wo ', ' ot ', 'intervention', 'ordre de travail'],
    endpoint: 'work-orders/search/mini',
    method: 'POST',
    body: {}
  },
  {
    keywords: ['location', 'zone', 'area', 'emplacement'],
    endpoint: 'locations/mini',
    method: 'GET'
  },
  {
    keywords: ['part', 'spare', 'stock', 'inventory', 'pièce', 'inventaire'],
    endpoint: 'parts/mini',
    method: 'GET'
  },
  {
    keywords: ['preventive', ' pm ', 'scheduled', 'préventif', 'planifié'],
    endpoint: 'preventive-maintenances/search/mini',
    method: 'POST',
    body: {}
  },
  {
    keywords: ['request', 'demande'],
    endpoint: 'requests/pending',
    method: 'GET'
  }
];

async function fetchCmmsData(question: string): Promise<string> {
  const lowerQ = ` ${question.toLowerCase()} `;
  const headers = authHeader(false) as Record<string, string>;
  const fetchedData: Record<string, unknown> = {};

  const matched = KEYWORD_ENDPOINTS.filter((ke) =>
    ke.keywords.some((kw) => lowerQ.includes(kw))
  );

  await Promise.all(
    matched.map(async (ke) => {
      try {
        const options: RequestInit = {
          method: ke.method,
          headers: { ...headers, 'Content-Type': 'application/json' }
        };
        if (ke.method === 'POST') {
          options.body = JSON.stringify(ke.body ?? {});
        }
        const response = await fetch(apiUrl + ke.endpoint, options);
        if (response.ok) {
          const data = await response.json();
          const key = ke.endpoint.split('/')[0];
          fetchedData[key] = data;
        }
      } catch {
        // skip failed fetches silently
      }
    })
  );

  return Object.keys(fetchedData).length > 0 ? JSON.stringify(fetchedData) : '';
}

export default function AIChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text };
    const aiId = (Date.now() + 1).toString();
    const aiMsg: Message = { id: aiId, role: 'assistant', content: '' };

    setMessages((prev) => [...prev, userMsg, aiMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const cmmsData = await fetchCmmsData(text);
      abortRef.current = new AbortController();

      const headers = authHeader(false) as Record<string, string>;
      const response = await fetch(`${apiUrl}api/ai/chat`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        signal: abortRef.current.signal,
        body: JSON.stringify({ message: text, context: cmmsData })
      });

      if (!response.ok) throw new Error('Backend AI proxy error');

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response stream');

      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        for (const line of chunk.split('\n')) {
          if (!line.trim()) continue;
          try {
            const parsed = JSON.parse(line);
            if (parsed.response) {
              accumulated += parsed.response;
              const snapshot = accumulated;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === aiId ? { ...m, content: snapshot } : m
                )
              );
            }
          } catch {
            // ignore malformed JSON lines
          }
        }
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiId
              ? { ...m, content: 'Error: Unable to connect to the AI service. Please try again.' }
              : m
          )
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <SmartToyTwoToneIcon className={styles.headerIcon} />
        <h1 className={styles.headerTitle}>Siyana AI Assistant</h1>
      </div>

      <div className={styles.messagesArea}>
        {messages.length === 0 && (
          <div className={styles.emptyState}>
            <SmartToyTwoToneIcon className={styles.emptyIcon} />
            <p>Ask me anything about your maintenance data</p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`${styles.messageRow} ${
              msg.role === 'user' ? styles.userRow : styles.assistantRow
            }`}
          >
            <div
              className={`${styles.bubble} ${
                msg.role === 'user' ? styles.userBubble : styles.assistantBubble
              }`}
            >
              {msg.role === 'assistant' && msg.content === '' ? (
                <span className={styles.typingDots}>
                  <span />
                  <span />
                  <span />
                </span>
              ) : (
                msg.content
              )}
            </div>
          </div>
        ))}

        <div ref={messagesEndRef} />
      </div>

      <div className={styles.inputArea}>
        <textarea
          className={styles.input}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about your assets, work orders, maintenance..."
          rows={1}
          disabled={isLoading}
        />
        <button
          className={styles.sendButton}
          onClick={sendMessage}
          disabled={!input.trim() || isLoading}
        >
          <SendIcon fontSize="small" />
        </button>
      </div>
    </div>
  );
}
