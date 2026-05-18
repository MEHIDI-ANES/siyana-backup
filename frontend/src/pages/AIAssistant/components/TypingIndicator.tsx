import React from 'react';
import { motion } from 'framer-motion';
import styles from '../AIAssistant.module.css';

export default function TypingIndicator() {
  return (
    <div className={styles.typingWrapper}>
      <div className={styles.robotAvatar}>
        <BotIcon />
      </div>
      <div className={styles.typingBubble}>
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className={styles.typingDot}
            animate={{ y: [0, -6, 0] }}
            transition={{
              duration: 0.6,
              repeat: Infinity,
              delay: i * 0.15,
              ease: 'easeInOut'
            }}
          />
        ))}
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
