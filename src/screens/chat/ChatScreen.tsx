import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, FlatList, KeyboardAvoidingView, Platform,
} from 'react-native';
import { COLORS } from '../../utils/constants';
import { useRideStore } from '../../store/rideStore';

const QUICK_REPLIES = [
  "I'm on my way",
  "Please wait for me",
  "I'm at the pickup point",
  "Can you call me?",
  "I'll be there in 2 mins",
];

interface Message {
  id: string;
  text: string;
  sender: 'rider' | 'driver';
  time: string;
}

export default function ChatScreen({ navigation }: any) {
  const driver = useRideStore((s) => s.driver);
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', text: "I'm on my way to pick you up!", sender: 'driver', time: '9:14 AM' },
  ]);
  const [input, setInput] = useState('');
  const listRef = useRef<FlatList>(null);

  const sendMessage = (text: string) => {
    if (!text.trim()) return;
    const msg: Message = {
      id: Date.now().toString(),
      text: text.trim(),
      sender: 'rider',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, msg]);
    setInput('');
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <View style={[styles.bubble, item.sender === 'rider' ? styles.bubbleRider : styles.bubbleDriver]}>
      <Text style={[styles.bubbleText, item.sender === 'rider' ? styles.bubbleTextRider : styles.bubbleTextDriver]}>
        {item.text}
      </Text>
      <Text style={styles.bubbleTime}>{item.time}</Text>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <View style={styles.driverInfo}>
          <View style={styles.driverAvatar}><Text style={{ fontSize: 18 }}>👤</Text></View>
          <View>
            <Text style={styles.driverName}>{driver?.name ?? 'Driver'}</Text>
            <Text style={styles.driverStatus}>● Active</Text>
          </View>
        </View>
        <View style={{ width: 32 }} />
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(i) => i.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messageList}
        onContentSizeChange={() => listRef.current?.scrollToEnd()}
      />

      {/* Quick replies */}
      <View style={styles.quickRow}>
        <FlatList
          horizontal
          data={QUICK_REPLIES}
          keyExtractor={(i) => i}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.quickChip} onPress={() => sendMessage(item)}>
              <Text style={styles.quickChipText}>{item}</Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={{ paddingHorizontal: 12 }}
        />
      </View>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          value={input}
          onChangeText={setInput}
          multiline
        />
        <TouchableOpacity style={styles.sendBtn} onPress={() => sendMessage(input)}>
          <Text style={styles.sendIcon}>➤</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.white, paddingHorizontal: 20, paddingTop: 52, paddingBottom: 14,
    borderBottomWidth: 1, borderBottomColor: COLORS.lightGray,
  },
  back: { fontSize: 24, color: COLORS.primary, fontWeight: '700' },
  driverInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  driverAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: COLORS.lightGray, justifyContent: 'center', alignItems: 'center',
  },
  driverName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  driverStatus: { fontSize: 12, color: '#4CAF50', fontWeight: '600' },
  messageList: { padding: 16, paddingBottom: 8 },
  bubble: {
    maxWidth: '75%', borderRadius: 16, padding: 12, marginBottom: 10,
  },
  bubbleRider: { backgroundColor: COLORS.primary, alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  bubbleDriver: { backgroundColor: COLORS.white, alignSelf: 'flex-start', borderBottomLeftRadius: 4, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, elevation: 1 },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  bubbleTextRider: { color: COLORS.white },
  bubbleTextDriver: { color: COLORS.text },
  bubbleTime: { fontSize: 10, color: 'rgba(255,255,255,0.6)', marginTop: 4, alignSelf: 'flex-end' },
  quickRow: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: COLORS.lightGray, backgroundColor: COLORS.white },
  quickChip: {
    borderWidth: 1.5, borderColor: COLORS.primary, borderRadius: 16,
    paddingHorizontal: 12, paddingVertical: 6, marginRight: 8,
  },
  quickChipText: { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  inputRow: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 10,
    backgroundColor: COLORS.white, padding: 12, paddingBottom: 24,
    borderTopWidth: 1, borderTopColor: COLORS.lightGray,
  },
  input: {
    flex: 1, borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 10, fontSize: 14, color: COLORS.text,
    maxHeight: 100,
  },
  sendBtn: {
    backgroundColor: COLORS.primary, width: 44, height: 44,
    borderRadius: 22, justifyContent: 'center', alignItems: 'center',
  },
  sendIcon: { color: COLORS.white, fontSize: 16 },
});
