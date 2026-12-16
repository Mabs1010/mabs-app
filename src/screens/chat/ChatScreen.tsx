import React, { useEffect, useRef, useState } from 'react';
import {
  Animated, FlatList, KeyboardAvoidingView, Linking, Platform, Pressable, StyleSheet, TextInput, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRideStore } from '../../store/rideStore';
import { useChatStore } from '../../store/chatStore';
import { isLiveSession, joinRide, sendChat, tokenRole, useSocketStatus } from '../../services/socket';
import AnimatedAvatar from '../../components/AnimatedAvatar';
import { colors, fonts, IconButton, layout, radius, Row, space, Txt } from '../../ui';

const QUICK_REPLIES = [
  "I'm on my way",
  'Please wait for me',
  "I'm at the pickup point",
  'Can you call me?',
  "I'll be there in 2 mins",
];

interface Message {
  id: string;
  text: string;
  sender: 'rider' | 'driver';
  time: string;
}

const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function Bubble({ item, isNew }: { item: Message; isNew: boolean }) {
  const anim = useRef(new Animated.Value(isNew ? 0 : 1)).current;
  useEffect(() => {
    if (isNew) Animated.spring(anim, { toValue: 1, useNativeDriver: true, tension: 90, friction: 10 }).start();
  }, []);
  const mine = item.sender === 'rider';
  return (
    <Animated.View style={[
      styles.bubbleWrap, mine ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' },
      { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] },
    ]}>
      <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
        <Txt variant="body" color={mine ? colors.espresso : colors.ink}>{item.text}</Txt>
      </View>
      <Txt variant="caption" style={{ marginTop: 4, marginHorizontal: 6 }}>{item.time}</Txt>
    </Animated.View>
  );
}

function Typing() {
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.stagger(160, dots.map((d) => Animated.sequence([
      Animated.timing(d, { toValue: 1, duration: 280, useNativeDriver: true }),
      Animated.timing(d, { toValue: 0, duration: 280, useNativeDriver: true }),
    ]))));
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <View style={[styles.bubble, styles.theirs, { flexDirection: 'row', gap: 4, paddingVertical: 14 }]}>
      {dots.map((d, i) => (
        <Animated.View key={i} style={[styles.dot, { opacity: d.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) }]} />
      ))}
    </View>
  );
}

export default function ChatScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const driver = useRideStore((s) => s.driver);
  const storeRideId = useRideStore((s) => s.rideId);
  // Drivers open chat with the ride and rider name as params; riders use the active ride.
  const rideId: string | null = route?.params?.rideId ?? storeRideId;
  const myType = tokenRole() === 'driver' ? 'driver' : 'user';
  const peerName: string | undefined = route?.params?.peerName;
  const live = !!rideId && isLiveSession();
  const socketStatus = useSocketStatus((s) => s.status);
  const liveMessages = useChatStore((s) => (rideId ? s.byRide[rideId] : undefined));
  const driverName = peerName ?? driver?.name ?? 'Your driver';
  const [demoMessages, setMessages] = useState<Message[]>([
    { id: '1', text: "I'm on my way to pick you up!", sender: 'driver', time: now() },
    { id: '2', text: "I'll be there in about 3 minutes.", sender: 'driver', time: now() },
  ]);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const listRef = useRef<FlatList>(null);

  // Live: messages come from the ride's socket room (collected app-wide).
  const messages: Message[] = live
    ? (liveMessages ?? []).map((m) => ({
        id: m.id, text: m.text, sender: m.senderType === myType ? 'rider' : 'driver', // 'rider' = mine
        time: new Date(m.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }))
    : demoMessages;

  useEffect(() => {
    if (!live || !rideId) return;
    joinRide(rideId);
    useChatStore.getState().setOpen(rideId);
    return () => useChatStore.getState().setOpen(null);
  }, [live, rideId]);

  useEffect(() => {
    if (live) return;
    // Demo: simulated driver reply.
    const t1 = setTimeout(() => setTyping(true), 3000);
    const t2 = setTimeout(() => {
      setTyping(false);
      const reply: Message = { id: Date.now().toString(), text: 'I can see you on the map. Almost there!', sender: 'driver', time: now() };
      setMessages((p) => [...p, reply]);
      setFresh((p) => new Set([...p, reply.id]));
    }, 5000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [live]);

  const send = (text: string) => {
    if (!text.trim()) return;
    if (live && rideId) {
      // The server echoes it back to the room, which adds it to the list.
      sendChat(rideId, text.trim());
      setInput('');
      return;
    }
    const id = Date.now().toString();
    setMessages((p) => [...p, { id, text: text.trim(), sender: 'rider', time: now() }]);
    setFresh((p) => new Set([...p, id]));
    setInput('');
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.headerWrap}>
        <Row gap={space.sm} style={styles.column}>
          <IconButton icon="back" onPress={() => navigation.goBack()} accessibilityLabel="Go back" />
          <AnimatedAvatar name={peerName ?? driver?.name ?? 'Driver'} size={42} />
          <View style={{ flex: 1 }}>
            <Txt variant="bodyStrong" numberOfLines={1}>{driverName}</Txt>
            <Row gap={6}>
              <View style={styles.online} />
              <Txt variant="caption">
                {live && socketStatus !== 'online' ? 'Reconnecting…' : 'On the way'}{driver?.plateNumber ? ` · ${driver.plateNumber}` : ''}
              </Txt>
            </Row>
          </View>
          <IconButton icon="call" variant="gold" color={colors.espresso} disabled={!driver?.phone}
            onPress={() => driver?.phone && Linking.openURL(`tel:${driver.phone}`)} accessibilityLabel="Call driver" />
        </Row>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => <Bubble item={item} isNew={fresh.has(item.id)} />}
          contentContainerStyle={[styles.column, { padding: space.lg, gap: space.xs }]}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={<Txt variant="caption" align="center" style={{ marginBottom: space.sm }}>Messages are shared with your driver for this trip only</Txt>}
          ListFooterComponent={typing ? <View style={{ marginTop: space.xs }}><Typing /></View> : undefined}
        />

        <View style={[styles.composer, { paddingBottom: insets.bottom + space.sm }]}>
          <View style={styles.column}>
            <FlatList
              horizontal
              data={QUICK_REPLIES}
              keyExtractor={(q) => q}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: space.xs, paddingHorizontal: space.lg, paddingBottom: space.sm }}
              renderItem={({ item }) => (
                <Pressable onPress={() => send(item)} style={({ hovered }: any) => [styles.quick, hovered && { borderColor: colors.borderStrong }]}>
                  <Txt variant="smallStrong" color={colors.inkSoft}>{item}</Txt>
                </Pressable>
              )}
            />
            <Row gap={space.xs} style={{ paddingHorizontal: space.lg }}>
              <TextInput
                style={styles.input}
                placeholder="Message"
                placeholderTextColor={colors.placeholder}
                value={input}
                onChangeText={setInput}
                onSubmitEditing={() => send(input)}
                returnKeyType="send"
              />
              <IconButton icon="send" variant="gold" color={colors.espresso} size={48} disabled={!input.trim()} onPress={() => send(input)} accessibilityLabel="Send" />
            </Row>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  column: { width: '100%', maxWidth: layout.content, alignSelf: 'center' },
  headerWrap: { paddingHorizontal: space.lg, paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
  online: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success },
  bubbleWrap: { width: '100%' },
  bubble: { maxWidth: '80%', paddingHorizontal: space.md, paddingVertical: 10, borderRadius: radius.lg },
  mine: { backgroundColor: colors.gold, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.inkSoft },
  composer: { borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface, paddingTop: space.sm },
  quick: { paddingHorizontal: 14, height: 34, justifyContent: 'center', borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  input: {
    flex: 1, height: 48, borderRadius: radius.pill, paddingHorizontal: space.lg, backgroundColor: colors.surfaceAlt,
    fontFamily: fonts.medium, fontSize: 15, color: colors.ink,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
});
