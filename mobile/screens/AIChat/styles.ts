import { StyleSheet } from 'react-native';

export const ORANGE = '#FF6B00';
export const DARK = '#1C1C2E';

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF'
  },
  messagesContainer: {
    flex: 1
  },
  messagesList: {
    paddingTop: 12,
    paddingBottom: 16
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: DARK,
    marginBottom: 8,
    textAlign: 'center'
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginBottom: 24
  },
  suggestionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center'
  },
  suggestionButton: {
    backgroundColor: '#FFF3E8',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FFD0A8',
    paddingHorizontal: 14,
    paddingVertical: 8
  },
  suggestionText: {
    color: ORANGE,
    fontSize: 13,
    fontWeight: '500'
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#EFEFEF',
    backgroundColor: '#FFFFFF',
    gap: 8
  },
  modelPill: {
    backgroundColor: '#F0F0F0',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4
  },
  modelPillText: {
    fontSize: 11,
    color: '#555',
    fontWeight: '500'
  },
  textInput: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    color: DARK,
    maxHeight: 120
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: ORANGE,
    alignItems: 'center',
    justifyContent: 'center'
  },
  sendButtonDisabled: {
    backgroundColor: '#DDD'
  }
});
