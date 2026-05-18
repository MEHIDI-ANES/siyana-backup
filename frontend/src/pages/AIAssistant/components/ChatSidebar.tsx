import React, { useState } from 'react';
import { isToday, isYesterday, parseISO, isAfter, subDays } from 'date-fns';
import type { Chat } from '../hooks/useChat';
import styles from '../AIAssistant.module.css';

interface Props {
  chats: Chat[];
  activeChatId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
}

type Group = 'Today' | 'Yesterday' | 'Previous 7 days';

function groupChats(chats: Chat[]): Record<Group, Chat[]> {
  const now = new Date();
  const groups: Record<Group, Chat[]> = {
    Today: [],
    Yesterday: [],
    'Previous 7 days': []
  };
  chats.forEach((c) => {
    const d = parseISO(c.createdAt);
    if (isToday(d)) groups.Today.push(c);
    else if (isYesterday(d)) groups.Yesterday.push(c);
    else if (isAfter(d, subDays(now, 7))) groups['Previous 7 days'].push(c);
  });
  return groups;
}

export default function ChatSidebar({
  chats,
  activeChatId,
  onSelect,
  onNew,
  onDelete
}: Props) {
  const [search, setSearch] = useState('');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const filtered = search
    ? chats.filter((c) =>
        c.title.toLowerCase().includes(search.toLowerCase())
      )
    : chats;

  const groups = groupChats(filtered);

  return (
    <aside className={styles.sidebar}>
      <div className={styles.sidebarHeader}>
        <div className={styles.sidebarTitle}>
          <span className={styles.sidebarTitleIcon}><BotIcon /></span>
          <span>Siyana AI</span>
        </div>
        <button className={styles.newChatBtn} onClick={onNew}>
          <PlusIcon />
          New Chat
        </button>
      </div>

      <div className={styles.searchWrapper}>
        <SearchIcon />
        <input
          className={styles.searchInput}
          placeholder="Search chats..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className={styles.chatList}>
        {(['Today', 'Yesterday', 'Previous 7 days'] as Group[]).map((group) => {
          const items = groups[group];
          if (!items.length) return null;
          return (
            <div key={group} className={styles.chatGroup}>
              <span className={styles.chatGroupLabel}>{group}</span>
              {items.map((chat) => (
                <div
                  key={chat.id}
                  className={`${styles.chatItem} ${chat.id === activeChatId ? styles.chatItemActive : ''}`}
                  onClick={() => onSelect(chat.id)}
                  onMouseEnter={() => setHoveredId(chat.id)}
                  onMouseLeave={() => setHoveredId(null)}
                >
                  <span className={styles.chatItemTitle}>{chat.title}</span>
                  {hoveredId === chat.id && (
                    <button
                      className={styles.deleteBtn}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(chat.id);
                      }}
                      aria-label="Delete chat"
                    >
                      <TrashIcon />
                    </button>
                  )}
                </div>
              ))}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className={styles.noChats}>No chats yet</div>
        )}
      </div>
    </aside>
  );
}

function BotIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 8V4H8" />
      <rect width="16" height="12" x="4" y="8" rx="2" />
      <path d="M2 14h2" />
      <path d="M20 14h2" />
      <path d="M15 13v2" />
      <path d="M9 13v2" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  );
}
