import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { newSearchSession, PlaceResult, resolvePlace, searchPlaces } from '../services/geo';
import { useRideStore } from '../store/rideStore';
import { colors, Icon, IconButton, IconTile, radius, Row, shadow, space, TextField, Txt } from '../ui';

export interface PickedPlace { address: string; latitude: number; longitude: number; name: string }

/** Bottom-sheet place search (Google Places via the API, offline list as fallback). */
export default function PlacePicker({
  visible, title, onClose, onPick,
}: { visible: boolean; title: string; onClose: () => void; onPick: (p: PickedPlace) => void }) {
  const pickup = useRideStore((s) => s.pickup);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [busy, setBusy] = useState(false);
  const session = useRef(newSearchSession());

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      const list = await searchPlaces(query, pickup, session.current);
      if (!cancelled) setResults(list);
    }, query.trim().length < 2 ? 0 : 280);
    return () => { cancelled = true; clearTimeout(t); };
  }, [query, visible]);

  const choose = async (p: PlaceResult) => {
    setBusy(true);
    try {
      const r = await resolvePlace(p, session.current);
      session.current = newSearchSession();
      onPick({ name: r.name, address: [r.name, r.address].filter(Boolean).join(', '), latitude: r.latitude, longitude: r.longitude });
      setQuery('');
    } catch {
      /* keep the sheet open; the user can try again */
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.sheet}>
          <Row justify="space-between" style={{ marginBottom: space.md }}>
            <Txt variant="h2">{title}</Txt>
            <IconButton icon="close" variant="soft" size={36} onPress={onClose} accessibilityLabel="Close" />
          </Row>
          <TextField placeholder="Search for a place" value={query} onChangeText={setQuery} autoFocus
            prefix={<Icon name="search" size={18} color={colors.muted} />}
            right={busy ? <ActivityIndicator color={colors.gold} /> : undefined} />
          <FlatList
            style={{ marginTop: space.sm }}
            data={results}
            keyExtractor={(p) => p.id}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable onPress={() => choose(item)} disabled={busy} accessibilityRole="button"
                style={({ hovered }: any) => [styles.row, hovered && { backgroundColor: colors.surfaceAlt }]}>
                <IconTile icon="pin" tone="neutral" size={36} />
                <View style={{ flex: 1 }}>
                  <Txt variant="bodyStrong" numberOfLines={1}>{item.name}</Txt>
                  {item.address ? <Txt variant="caption" numberOfLines={1}>{item.address}</Txt> : null}
                </View>
              </Pressable>
            )}
            ListEmptyComponent={<Txt variant="small" align="center" style={{ paddingVertical: space.lg }}>No places found.</Txt>}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(28,20,16,0.45)', justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    width: '100%', maxWidth: 520, maxHeight: '85%', backgroundColor: colors.canvas, padding: space.lg,
    borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, ...shadow.lg,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm, paddingHorizontal: space.xs, borderRadius: radius.sm },
});
