import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen, Footer, H2, Body, Button, IconButton, PackRow, Icon } from '../src/components';
import { c, font } from '../src/theme';

const PACKS = [{ n: 20, p: 'Unavailable', note: '' }, { n: 60, p: 'Unavailable', note: 'Most popular' }, { n: 150, p: 'Unavailable', note: 'Best value' }];
export default function Paywall() {
  const [sel, setSel] = useState(1);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Screen>
        <View style={{ alignItems: 'flex-end' }}><IconButton icon="x" tone="overlay" label="Close" onPress={() => router.back()} /></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="wand" size={16} color={c.primaryLight} /><Text style={{ ...font(700, 14), color: c.primaryLight }}>Credit balance</Text></View>
        <H2>Credits for every idea</H2>
        <Body>Choose a credit pack. Purchases will become available after a secure payment provider is connected.</Body>
        <View style={{ gap: 10 }}>{PACKS.map((p, i) => <PackRow key={p.n} credits={p.n} price={p.p} note={p.note} selected={sel === i} onPress={() => setSel(i)} />)}</View>
        <View style={{ padding: 14, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, gap: 6 }}>
          <Text style={{ ...font(700, 14), color: c.text }}>Purchase setup required</Text>
          <Text style={{ ...font(500, 13), color: c.muted, lineHeight: 19 }}>This app build does not yet include Google Play Billing or a payment backend. The purchase button will not charge you or add demo credits.</Text>
        </View>
      </Screen>
      <Footer>
        <Button label="Purchases not enabled in this build" variant="disabled" />
        <Button label="Back to Hecto" variant="secondary" onPress={() => router.back()} />
        <Text style={{ ...font(500, 12.5), color: c.muted, textAlign: 'center' }}>No payment will be taken. Real credit purchases require the app owner's Google Play Billing products and backend verification.</Text>
      </Footer>
    </View>
  );
}
