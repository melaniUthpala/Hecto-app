import React from 'react';
import { Text, View } from 'react-native';
import { Screen, H2, Button, ListRow, Group } from '../../src/components';
import { useApp } from '../../src/state';
import { c, font } from '../../src/theme';

export default function Profile() {
  const { credits } = useApp();
  return (
    <Screen>
      <H2>Profile</H2>
      <View style={{ padding: 16, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, gap: 6 }}>
        <Text style={{ ...font(600, 14), color: c.muted }}>Credit balance</Text>
        <Text style={{ ...font(800, 44), color: c.text }}>{credits}</Text>
        <Text style={{ ...font(500, 13.5), color: c.muted }}>Create stencil · 1 credit</Text>
        <Text style={{ ...font(500, 13.5), color: c.muted }}>Photo Try On and placement preview are free</Text>
        <Text style={{ ...font(600, 12.5), color: c.primaryLight, marginTop: 8 }}>Guest workspace · saved locally on this device</Text>
        <View style={{ marginTop: 10 }}><Button label="Credit options" icon="plus" size="medium" href="/paywall" /></View>
      </View>
      <Text style={{ ...font(700, 15), color: c.muted }}>More tools</Text>
      <Group><ListRow icon="wand" title="Ideas" sub="Search the curated inspiration library" href="/ideas" /><ListRow icon="msg" title="Assistant" sub="Placement and aftercare help" href="/assistant" last /></Group>
      <Text style={{ ...font(700, 15), color: c.muted }}>Preferences</Text>
      <Group>
        <ListRow icon="palette" title="Defaults" sub="Printer, style and line colour" href="/customize" />
        <ListRow icon="shield" title="Photo Try On information" sub="How your photo is used in this build" href="/consent" />
        <ListRow icon="globe" title="Language" sub="English" href="/language" last />
      </Group>
      <Group>
        <ListRow icon="help" title="Help and support" sub="How to use Hecto and troubleshoot common issues" href="/support" />
        <ListRow icon="doc" title="Privacy and usage" sub="How this offline build handles your photos and data" href="/legal" last />
      </Group>
    </Screen>
  );
}
