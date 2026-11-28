import React from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen, Footer, H2, IconButton, Button, Body, Icon } from '../src/components';
import { c, font } from '../src/theme';

export default function TryOnReal() {
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Screen>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><IconButton icon="chev_l" label="Back" /><H2>Photo Preview</H2></View>
        <View style={{ alignItems: 'center', paddingVertical: 28, gap: 14 }}>
          <View style={{ width: 76, height: 76, borderRadius: 24, backgroundColor: 'rgba(124,92,250,.15)', alignItems: 'center', justifyContent: 'center' }}><Icon name="camera" size={34} color={c.primaryLight} /></View>
          <Text style={{ ...font(800, 21), color: c.text, textAlign: 'center' }}>Photo placement preview</Text>
          <Body style={{ textAlign: 'center' }}>Preview your stencil over a real photo. Move it, mirror it, adjust its size and opacity, then export a flattened PNG.</Body>
        </View>
        <View style={{ padding: 14, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, gap: 8 }}>
          <Text style={{ ...font(700, 15), color: c.text }}>Photo preview tools</Text>
          {['Choose a photo from your gallery or camera', 'Move and resize the stencil', 'Mirror the design and adjust opacity', 'Export a flattened photo with the stencil'].map((t) => <View key={t} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Icon name="check" color={c.green} size={16} /><Text style={{ ...font(500, 13.5), color: c.muted, flex: 1 }}>{t}</Text></View>)}
        </View>
        <Text style={{ ...font(500, 12.5), color: c.muted, textAlign: 'center' }}>Photo preview and export do not use stencil credits.</Text>
      </Screen>
      <Footer><Button label="Open Photo Preview" icon="camera" onPress={() => router.replace('/tryon-photo')} /></Footer>
    </View>
  );
}
