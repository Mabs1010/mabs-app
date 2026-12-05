import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { getLegal } from '../../services/api';
import { AppBar, Button, Card, colors, EmptyState, FadeIn, Screen, SkeletonRow, space, Txt } from '../../ui';

type Doc = { title: string; updated: string; intro: string; sections: { heading: string; items: string[] }[] };

/**
 * Terms of service / privacy policy. The text comes from the server (the same
 * text as the public /terms and /privacy pages), so it is always current.
 */
export default function LegalScreen({ navigation, route }: any) {
  const which: 'terms' | 'privacy' = route?.params?.doc === 'privacy' ? 'privacy' : 'terms';
  const [doc, setDoc] = useState<Doc | null>(null);
  const [failed, setFailed] = useState(false);

  const load = () => {
    setFailed(false);
    getLegal(which).then((r) => setDoc(r.data)).catch(() => setFailed(true));
  };
  useEffect(load, [which]);

  const title = which === 'privacy' ? 'Privacy policy' : 'Terms of service';
  return (
    <Screen header={<AppBar title={title} subtitle={doc ? `Last updated ${doc.updated}` : undefined} onBack={() => navigation.goBack()} />}>
      {failed ? (
        <EmptyState icon="file" title="Couldn't load this page" message="Check your connection and try again." action="Try again" onAction={load} />
      ) : !doc ? (
        <View style={{ gap: space.sm, marginTop: space.md }}>
          <SkeletonRow /><SkeletonRow /><SkeletonRow />
        </View>
      ) : (
        <FadeIn>
          <Txt variant="body" style={{ marginTop: space.xs }}>{doc.intro}</Txt>
          {doc.sections.map((s) => (
            <Card key={s.heading} style={{ marginTop: space.md, gap: space.sm }}>
              <Txt variant="h3">{s.heading}</Txt>
              {s.items.map((item) => (
                <View key={item} style={{ flexDirection: 'row', gap: space.sm }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.gold, marginTop: 8 }} />
                  <Txt variant="small" color={colors.ink} style={{ flex: 1 }}>{item}</Txt>
                </View>
              ))}
            </Card>
          ))}
          <Button
            title={which === 'terms' ? 'Read the privacy policy' : 'Read the terms of service'}
            variant="secondary"
            style={{ marginTop: space.lg }}
            onPress={() => navigation.replace('Legal', { doc: which === 'terms' ? 'privacy' : 'terms' })}
          />
        </FadeIn>
      )}
    </Screen>
  );
}
