import React, { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, StyleSheet, View } from 'react-native';
import { create } from 'zustand';
import { colors, radius, shadow, space } from './theme';
import { Button, Txt } from './primitives';

type DialogButton = { text?: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void };
type DialogState = { title: string; message?: string; buttons: DialogButton[] } | null;

const useDialogStore = create<{ dialog: DialogState; queue: NonNullable<DialogState>[] }>(() => ({ dialog: null, queue: [] }));

function show(title: string, message?: string, buttons?: DialogButton[]) {
  const next = { title, message, buttons: buttons?.length ? buttons : [{ text: 'OK' }] };
  const { dialog, queue } = useDialogStore.getState();
  if (dialog) useDialogStore.setState({ queue: [...queue, next] });
  else useDialogStore.setState({ dialog: next });
}

function close() {
  const { queue } = useDialogStore.getState();
  useDialogStore.setState({ dialog: queue[0] ?? null, queue: queue.slice(1) });
}

/**
 * Drop-in replacement for React Native's Alert. RN's Alert.alert is a no-op on
 * web, so every error and confirmation in the app silently disappeared there.
 * Same signature: Alert.alert(title, message?, buttons?).
 */
export const Alert = { alert: show };

export function DialogHost() {
  const dialog = useDialogStore((s) => s.dialog);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (dialog) {
      anim.setValue(0);
      Animated.spring(anim, { toValue: 1, useNativeDriver: true, tension: 90, friction: 10 }).start();
    }
  }, [dialog]);

  if (!dialog) return null;
  const cancel = dialog.buttons.find((b) => b.style === 'cancel');
  const press = (b: DialogButton) => { close(); b.onPress?.(); };
  const stacked = dialog.buttons.length > 2;

  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => press(cancel ?? dialog.buttons[0])}>
      <Pressable style={styles.backdrop} onPress={cancel ? () => press(cancel) : undefined}>
        <Animated.View
          style={[styles.card, {
            opacity: anim,
            transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }],
          }]}>
          <Pressable>
            <Txt variant="h3">{dialog.title}</Txt>
            {dialog.message ? <Txt variant="body" color={colors.inkSoft} style={{ marginTop: space.xs }}>{dialog.message}</Txt> : null}
            <View style={[styles.actions, stacked && { flexDirection: 'column-reverse' }]}>
              {dialog.buttons.map((b, i) => {
                const primary = i === dialog.buttons.length - 1 && b.style !== 'cancel';
                return (
                  <Button
                    key={`${b.text}-${i}`}
                    title={b.text ?? 'OK'}
                    size="md"
                    full={stacked}
                    style={stacked ? undefined : { flex: 1 }}
                    variant={b.style === 'destructive' ? 'danger' : primary ? 'dark' : 'secondary'}
                    onPress={() => press(b)}
                  />
                );
              })}
            </View>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(28,20,16,0.45)', alignItems: 'center', justifyContent: 'center', padding: space.xl },
  card: { width: '100%', maxWidth: 400, backgroundColor: colors.surface, borderRadius: radius.xl, padding: space.xl, ...shadow.lg },
  actions: { flexDirection: 'row', gap: space.xs, marginTop: space.xl },
});
