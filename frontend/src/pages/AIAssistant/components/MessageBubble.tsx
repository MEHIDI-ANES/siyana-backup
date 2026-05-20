import React from 'react';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import type { Message, PendingWorkOrder } from '../hooks/useChat';
import styles from '../AIAssistant.module.css';

interface Props {
  message: Message;
  onSendMessage: (text: string) => void;
}

export default function MessageBubble({ message, onSendMessage }: Props) {
  const isUser = message.role === 'user';

  return (
    <motion.div
      className={`${styles.messageRow} ${isUser ? styles.messageRowUser : styles.messageRowAI}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      {!isUser && (
        <div className={styles.robotAvatar}>
          <BotIcon />
        </div>
      )}
      <div
        className={`${styles.messageBubble} ${isUser ? styles.bubbleUser : styles.bubbleAI}`}
      >
        {isUser ? (
          <span>{message.content}</span>
        ) : (
          <>
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({ node, className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || '');
                  const isInline = !match;
                  return isInline ? (
                    <code className={styles.inlineCode} {...(props as any)}>
                      {children}
                    </code>
                  ) : (
                    <SyntaxHighlighter
                      style={oneDark as any}
                      language={match[1]}
                      PreTag="div"
                      customStyle={{ borderRadius: '8px', fontSize: '13px' }}
                    >
                      {String(children).replace(/\n$/, '')}
                    </SyntaxHighlighter>
                  );
                },
                p({ children }) {
                  return <p className={styles.mdParagraph}>{children}</p>;
                },
                ul({ children }) {
                  return <ul className={styles.mdList}>{children}</ul>;
                },
                ol({ children }) {
                  return <ol className={styles.mdList}>{children}</ol>;
                },
                table({ children }) {
                  return (
                    <div className={styles.tableWrapper}>
                      <table className={styles.mdTable}>{children}</table>
                    </div>
                  );
                }
              }}
            >
              {message.content}
            </ReactMarkdown>

            {message.requiresConfirmation && message.pendingWorkOrder && (
              <WorkOrderConfirmCard
                wo={message.pendingWorkOrder}
                onConfirm={() => onSendMessage('yes')}
                onCancel={() => onSendMessage('no')}
              />
            )}
          </>
        )}
      </div>
      {isUser && (
        <div className={styles.userAvatar}>
          <UserIcon />
        </div>
      )}
    </motion.div>
  );
}

function WorkOrderConfirmCard({
  wo,
  onConfirm,
  onCancel
}: {
  wo: PendingWorkOrder;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const priorityIcon =
    wo.priority === 'HIGH' ? '🔴' : wo.priority === 'MEDIUM' ? '🟡' : wo.priority === 'LOW' ? '🟢' : '⚪';

  return (
    <div className={styles.woCard}>
      <div className={styles.woCardHeader}>
        <span className={styles.woCardIcon}>📋</span>
        <span className={styles.woCardTitle}>New Work Order</span>
      </div>
      <div className={styles.woCardBody}>
        {wo.assetName && (
          <div className={styles.woCardRow}>
            <span className={styles.woCardLabel}>Asset</span>
            <span className={styles.woCardValue}>{wo.assetName}</span>
          </div>
        )}
        {wo.title && (
          <div className={styles.woCardRow}>
            <span className={styles.woCardLabel}>Title</span>
            <span className={styles.woCardValue}>{wo.title}</span>
          </div>
        )}
        {wo.priority && (
          <div className={styles.woCardRow}>
            <span className={styles.woCardLabel}>Priority</span>
            <span className={styles.woCardValue}>
              {priorityIcon} {wo.priority}
            </span>
          </div>
        )}
        {wo.maintenanceType && (
          <div className={styles.woCardRow}>
            <span className={styles.woCardLabel}>Type</span>
            <span className={styles.woCardValue}>{wo.maintenanceType}</span>
          </div>
        )}
        <div className={styles.woCardRow}>
          <span className={styles.woCardLabel}>Assigned to</span>
          <span className={styles.woCardValue}>{wo.resolvedAssignedName || '—'}</span>
        </div>
        {wo.partsNeeded && wo.partsNeeded.length > 0 && (
          <div className={styles.woCardRow}>
            <span className={styles.woCardLabel}>Parts</span>
            <span className={styles.woCardValue}>
              {wo.partsNeeded.map((p, i) => (
                <span key={i} className={styles.woPartTag}>
                  {p.partName}
                  {p.partCode ? ` (${p.partCode})` : ''} ×{p.quantity}
                </span>
              ))}
            </span>
          </div>
        )}
      </div>
      <div className={styles.woCardActions}>
        <button className={styles.woConfirmBtn} onClick={onConfirm}>
          ✅ Confirm
        </button>
        <button className={styles.woCancelBtn} onClick={onCancel}>
          ❌ Cancel
        </button>
      </div>
    </div>
  );
}

function BotIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 8V4H8" />
      <rect width="16" height="12" x="4" y="8" rx="2" />
      <path d="M2 14h2" />
      <path d="M20 14h2" />
      <path d="M15 13v2" />
      <path d="M9 13v2" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}
