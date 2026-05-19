import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import AIMessageBubble from '../../components/AIMessageBubble';
import AITypingIndicator from '../../components/AITypingIndicator';
import styles, { ORANGE } from './styles';
import { authHeader } from '../../utils/api';
import { getApiUrl } from '../../config';

const STORAGE_KEY = 'siyana-ai-chats';
const MODELS = ['qwen3:1.7b', 'qwen3:4b'] as const;
type Model = typeof MODELS[number];

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: string;
}

const SUGGESTIONS = [
  'What assets are in Zone 3?',
  'Show open work orders',
  'Which machines failed?',
  'Parts low in stock?'
];

export default function AIChatScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [model, setModel] = useState<Model>('qwen3:1.7b');
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          setMessages(JSON.parse(raw));
        } catch {}
      }
    });
  }, []);

  const saveMessages = useCallback((msgs: Message[]) => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(msgs));
  }, []);

  const scrollToBottom = () => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      text: trimmed,
      isUser: true,
      timestamp: new Date().toISOString()
    };

    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput('');
    setIsTyping(true);
    scrollToBottom();

    try {
      const apiUrl = await getApiUrl();
      const headers = await authHeader(false);
      const response = await fetch(`${apiUrl}api/ai/chat`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, model })
      });

      let replyText = 'Sorry, I could not get a response.';
      if (response.ok) {
        const data = await response.json();
        replyText = data.response ?? data.message ?? JSON.stringify(data);
      }

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        text: replyText,
        isUser: false,
        timestamp: new Date().toISOString()
      };

      const final = [...updated, aiMsg];
      setMessages(final);
      saveMessages(final);
    } catch (err) {
      const errMsg: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Connection error. Please try again.',
        isUser: false,
        timestamp: new Date().toISOString()
      };
      const final = [...updated, errMsg];
      setMessages(final);
      saveMessages(final);
    } finally {
      setIsTyping(false);
      scrollToBottom();
    }
  };

  const toggleModel = () => {
    setModel((m) => (m === 'qwen3:1.7b' ? 'qwen3:4b' : 'qwen3:1.7b'));
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View style={styles.messagesContainer}>
        {messages.length === 0 && !isTyping ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🤖</Text>
            <Text style={styles.emptyTitle}>Siyana AI</Text>
            <Text style={styles.emptySubtitle}>
              Ask me about your maintenance data
            </Text>
            <View style={styles.suggestionsGrid}>
              {SUGGESTIONS.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={styles.suggestionButton}
                  onPress={() => sendMessage(s)}
                >
                  <Text style={styles.suggestionText}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : (
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.messagesList}
            onContentSizeChange={scrollToBottom}
            keyboardShouldPersistTaps="handled"
          >
            {messages.map((msg) => (
              <AIMessageBubble
                key={msg.id}
                message={msg.text}
                isUser={msg.isUser}
                timestamp={new Date(msg.timestamp)}
              />
            ))}
            {isTyping && <AITypingIndicator />}
          </ScrollView>
        )}
      </View>

      <View style={styles.inputBar}>
        <TouchableOpacity style={styles.modelPill} onPress={toggleModel}>
          <Text style={styles.modelPillText}>{model}</Text>
        </TouchableOpacity>
        <TextInput
          style={styles.textInput}
          placeholder="Ask about your maintenance..."
          placeholderTextColor="#AAA"
          value={input}
          onChangeText={setInput}
          multiline
          onSubmitEditing={() => sendMessage(input)}
          returnKeyType="send"
          blurOnSubmit={false}
        />
        <TouchableOpacity
          style={[
            styles.sendButton,
            (!input.trim() || isTyping) && styles.sendButtonDisabled
          ]}
          onPress={() => sendMessage(input)}
          disabled={!input.trim() || isTyping}
        >
          <Ionicons name="arrow-up" size={20} color="#FFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}
