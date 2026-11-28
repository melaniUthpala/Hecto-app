import React from 'react';
import { Text, View } from 'react-native';
import { Screen, H2, IconButton, Body } from '../src/components';
import { c, font } from '../src/theme';

const Section = ({ title, children }: { title: string; children: string }) => (
  <View style={{ gap: 5 }}>
    <Text style={{ ...font(700, 15), color: c.text }}>{title}</Text>
    <Text style={{ ...font(500, 13.5, 1.5), color: c.muted }}>{children}</Text>
  </View>
);

export default function Legal() {
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><IconButton icon="chev_l" label="Back" /><H2>Privacy and usage</H2></View>
      <Body>Information about how this offline app build handles your content.</Body>
      <Section title="Photos and stencil processing">Reference photos are processed on your device to create stencil previews. Hecto stores your recent stencil data and preferences in local app storage. Photos selected for reference and Try On are copied into the app's private document storage so they remain available to the app.</Section>
      <Section title="Sharing and printing">When you export an image or PDF, Android opens the system share sheet or print service. The destination you choose may receive the exported content under its own privacy terms.</Section>
      <Section title="Data and deletion">This build does not include an Hecto account or cloud sync. Uninstalling the app removes its private local data. Deleting a stencil from the Library removes it from the in-app stencil list.</Section>
      <Section title="Payments and credits">In-app purchases are not connected in this build. Credit packs shown in the app are informational only; no payment is processed and no purchased credits are delivered.</Section>
      <Section title="AI and medical advice">This build uses on-device image processing rather than a connected AI skin-rendering service. The guidance assistant provides general information only and is not a substitute for advice from a licensed tattoo artist or healthcare professional.</Section>
      <View style={{ padding: 13, borderRadius: 12, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line }}>
        <Text style={{ ...font(500, 12.5, 1.45), color: c.muted }}>This is an in-app product disclosure for this development build, not a substitute for a jurisdiction-specific privacy policy or legal terms reviewed and published by the app owner before public release.</Text>
      </View>
    </Screen>
  );
}
