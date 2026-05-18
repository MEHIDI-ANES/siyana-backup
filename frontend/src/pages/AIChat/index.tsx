import React from 'react';
import styles from './AIChat.module.css';

export default function AIChat() {
  const aiUrl = `http://${window.location.hostname}:3001`;

  return (
    <iframe
      src={aiUrl}
      className={styles.frame}
      title="Siyana AI"
      allow="microphone; camera"
      sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-downloads"
    />
  );
}
