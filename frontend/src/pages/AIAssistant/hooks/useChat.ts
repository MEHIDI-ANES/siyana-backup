import { useState, useCallback, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { authHeader } from 'src/utils/api';
import { apiUrl } from 'src/config';
import { useLocalStorage } from './useLocalStorage';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  createdAt: string;
}

export type ModelId = 'qwen3:4b' | 'qwen3:1.7b';

const STORAGE_KEY = 'siyana-ai-chats';

export function useChat() {
  const [chats, setChats] = useLocalStorage<Chat[]>(STORAGE_KEY, []);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [model, setModel] = useState<ModelId>('qwen3:1.7b');
  const abortRef = useRef<AbortController | null>(null);

  const activeChat = chats.find((c) => c.id === activeChatId) ?? null;

  const createNewChat = useCallback(() => {
    const id = uuidv4();
    const chat: Chat = {
      id,
      title: 'New Chat',
      messages: [],
      createdAt: new Date().toISOString()
    };
    setChats((prev) => [chat, ...prev]);
    setActiveChatId(id);
    return id;
  }, [setChats]);

  const selectChat = useCallback((id: string) => {
    setActiveChatId(id);
  }, []);

  const deleteChat = useCallback(
    (id: string) => {
      setChats((prev) => prev.filter((c) => c.id !== id));
      setActiveChatId((prev) => (prev === id ? null : prev));
    },
    [setChats]
  );

  const sendMessage = useCallback(
    async (content: string) => {
      if (!content.trim() || isStreaming) return;

      let chatId = activeChatId;
      if (!chatId) {
        chatId = uuidv4();
        const title = content.slice(0, 30);
        const newChat: Chat = {
          id: chatId,
          title,
          messages: [],
          createdAt: new Date().toISOString()
        };
        setChats((prev) => [newChat, ...prev]);
        setActiveChatId(chatId);
      }

      const userMsg: Message = {
        id: uuidv4(),
        role: 'user',
        content: content.trim(),
        timestamp: new Date().toISOString()
      };

      setChats((prev) =>
        prev.map((c) => {
          if (c.id !== chatId) return c;
          const updated = { ...c, messages: [...c.messages, userMsg] };
          if (c.title === 'New Chat' && c.messages.length === 0) {
            updated.title = content.slice(0, 30);
          }
          return updated;
        })
      );

      const assistantMsgId = uuidv4();
      const assistantMsg: Message = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        timestamp: new Date().toISOString()
      };

      setIsTyping(true);
      setIsStreaming(true);

      const currentChats = chats;
      const currentChat = currentChats.find((c) => c.id === chatId);
      const history = (currentChat?.messages ?? []).map((m) => ({
        role: m.role,
        content: m.content
      }));

      abortRef.current = new AbortController();

      try {
        const response = await fetch(`${apiUrl}api/ai/chat`, {
          method: 'POST',
          headers: {
            ...(authHeader(false) as Record<string, string>),
            Accept: 'application/x-ndjson, */*'
          },
          body: JSON.stringify({
            message: content.trim(),
            model,
            conversationHistory: history
          }),
          signal: abortRef.current.signal
        });

        if (!response.ok) throw new Error('AI request failed');
        if (!response.body) throw new Error('No response body');

        setIsTyping(false);
        setChats((prev) =>
          prev.map((c) =>
            c.id === chatId
              ? { ...c, messages: [...c.messages, assistantMsg] }
              : c
          )
        );

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            try {
              const json = JSON.parse(trimmed);
              const token =
                json?.message?.content ?? json?.response ?? '';
              if (token) {
                setChats((prev) =>
                  prev.map((c) =>
                    c.id === chatId
                      ? {
                          ...c,
                          messages: c.messages.map((m) =>
                            m.id === assistantMsgId
                              ? { ...m, content: m.content + token }
                              : m
                          )
                        }
                      : c
                  )
                );
              }
            } catch {}
          }
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        setIsTyping(false);
        setChats((prev) =>
          prev.map((c) =>
            c.id === chatId
              ? {
                  ...c,
                  messages: [
                    ...c.messages,
                    {
                      id: assistantMsgId,
                      role: 'assistant',
                      content:
                        'Sorry, I could not connect to the AI service. Please try again.',
                      timestamp: new Date().toISOString()
                    }
                  ]
                }
              : c
          )
        );
      } finally {
        setIsTyping(false);
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [activeChatId, chats, isStreaming, model, setChats]
  );

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return {
    chats,
    activeChat,
    activeChatId,
    isStreaming,
    isTyping,
    model,
    setModel,
    createNewChat,
    selectChat,
    deleteChat,
    sendMessage,
    stopStreaming
  };
}
