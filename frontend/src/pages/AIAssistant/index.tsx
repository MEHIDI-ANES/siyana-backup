import React, { useState } from 'react';
import { useChat } from './hooks/useChat';
import ChatSidebar from './components/ChatSidebar';
import ChatMessages from './components/ChatMessages';
import ChatInput from './components/ChatInput';
import styles from './AIAssistant.module.css';

export default function AIAssistant() {
  const {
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
    sendMessage
  } = useChat();

  const [inputValue, setInputValue] = useState('');

  const handleSend = () => {
    const val = inputValue.trim();
    if (!val || isStreaming) return;
    setInputValue('');
    sendMessage(val);
  };

  const handleSuggestion = (text: string) => {
    if (isStreaming) return;
    sendMessage(text);
  };

  const chatTitle =
    activeChat?.title && activeChat.title !== 'New Chat'
      ? activeChat.title
      : activeChat
      ? 'New Chat'
      : 'Siyana AI Assistant';

  return (
    <div className={styles.container}>
      <ChatSidebar
        chats={chats}
        activeChatId={activeChatId}
        onSelect={selectChat}
        onNew={createNewChat}
        onDelete={deleteChat}
      />
      <div className={styles.main}>
        <div className={styles.topBar}>
          <span className={styles.topBarTitle}>{chatTitle}</span>
        </div>
        <div className={styles.messagesArea}>
          <ChatMessages
            messages={activeChat?.messages ?? []}
            isTyping={isTyping}
            onSuggestion={handleSuggestion}
            onSendMessage={handleSend}
          />
        </div>
        <ChatInput
          value={inputValue}
          onChange={setInputValue}
          onSend={handleSend}
          isStreaming={isStreaming}
          model={model}
          onModelChange={setModel}
        />
      </div>
    </div>
  );
}
