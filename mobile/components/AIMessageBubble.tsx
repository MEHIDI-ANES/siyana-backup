import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface Props {
  message: string;
  isUser: boolean;
  timestamp: Date;
}

export default function AIMessageBubble({ message, isUser, timestamp }: Props) {
  return (
    <View style={[styles.row, isUser ? styles.rowUser : styles.rowAI]}>
      <View
        style={[
          styles.bubble,
          isUser ? styles.bubbleUser : styles.bubbleAI
        ]}
      >
        <Text style={[styles.text, isUser ? styles.textUser : styles.textAI]}>
          {message}
        </Text>
        <Text style={[styles.time, isUser ? styles.timeUser : styles.timeAI]}>
          {timestamp.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
          })}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginHorizontal: 12,
    marginBottom: 8,
    flexDirection: 'row'
  },
  rowUser: {
    justifyContent: 'flex-end'
  },
  rowAI: {
    justifyContent: 'flex-start'
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  bubbleUser: {
    backgroundColor: '#FF6B00',
    borderBottomRightRadius: 4
  },
  bubbleAI: {
    backgroundColor: '#F5F5F5',
    borderBottomLeftRadius: 4
  },
  text: {
    fontSize: 15,
    lineHeight: 20
  },
  textUser: {
    color: '#FFFFFF'
  },
  textAI: {
    color: '#1C1C2E'
  },
  time: {
    fontSize: 11,
    marginTop: 4,
    alignSelf: 'flex-end'
  },
  timeUser: {
    color: 'rgba(255,255,255,0.7)'
  },
  timeAI: {
    color: '#999'
  }
});
