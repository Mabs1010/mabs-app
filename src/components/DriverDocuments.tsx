import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from '@react-navigation/native';
import { getDriverDocuments, uploadDriverDocument } from '../services/api';
import { isLiveSession } from '../services/socket';
import { Alert, Badge, Button, IconName, ListGroup, ListItem } from '../ui';

type Kind = 'id_document' | 'license' | 'vehicle_photo';
const DOCS: { kind: Kind; label: string; icon: IconName }[] = [
  { kind: 'id_document', label: "Ghana Card or Voter's ID", icon: 'id-card' },
  { kind: 'license', label: "Driver's licence", icon: 'clipboard' },
  { kind: 'vehicle_photo', label: 'Vehicle photo', icon: 'car' },
];
const STATUS: Record<string, { label: string; tone: 'success' | 'warning' | 'danger' }> = {
  approved: { label: 'Approved', tone: 'success' },
  pending: { label: 'In review', tone: 'warning' },
  rejected: { label: 'Rejected', tone: 'danger' },
};

/** Driver's verification documents: status per document, upload or replace. */
export default function DriverDocuments() {
  const live = isLiveSession();
  const [docs, setDocs] = useState<Record<string, { status: string }>>({});
  const [busy, setBusy] = useState<Kind | null>(null);

  const load = useCallback(() => {
    if (!live) return;
    getDriverDocuments().then((r) => {
      setDocs(Object.fromEntries((r.data?.documents ?? []).map((d: any) => [d.kind, { status: d.status }])));
    }).catch(() => {});
  }, [live]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const pick = async (kind: Kind) => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== 'granted') { Alert.alert('Permission needed', 'Allow photo access to upload your documents.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (result.canceled || !result.assets[0]) return;
    if (!live) { setDocs((d) => ({ ...d, [kind]: { status: 'pending' } })); return; }
    setBusy(kind);
    try {
      await uploadDriverDocument(kind, result.assets[0].uri);
      setDocs((d) => ({ ...d, [kind]: { status: 'pending' } }));
    } catch (err: any) {
      Alert.alert('Upload failed', err?.response?.data?.error ?? 'Check your connection and try again.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <View>
      <ListGroup>
        {DOCS.map((d) => {
          const st = docs[d.kind] ? STATUS[docs[d.kind].status] ?? STATUS.pending : null;
          return (
            <ListItem
              key={d.kind}
              icon={d.icon}
              tone={st?.tone === 'success' ? 'success' : 'neutral'}
              title={d.label}
              subtitle={st ? undefined : 'Not uploaded yet'}
              right={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  {st ? <Badge label={st.label} tone={st.tone} /> : null}
                  {docs[d.kind]?.status !== 'approved' ? (
                    <Button title={docs[d.kind] ? 'Replace' : 'Upload'} size="sm" variant={docs[d.kind] ? 'ghost' : 'dark'}
                      full={false} loading={busy === d.kind} onPress={() => pick(d.kind)} />
                  ) : null}
                </View>
              }
            />
          );
        })}
      </ListGroup>
    </View>
  );
}
