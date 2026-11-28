import React from 'react';
import { Alert, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen, H2, IconButton, Button, Group, ListRow, Body, Icon } from '../src/components';
import { c, font } from '../src/theme';

export default function Printers() {
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><IconButton icon="chev_l" label="Back" /><H2>Choose a printer</H2></View>
      <View style={{ padding: 14, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Icon name="print" size={24} color={c.primaryLight} />
        <View style={{ flex: 1, gap: 4 }}><Text style={{ ...font(700, 15), color: c.text }}>Use your phone's print service</Text><Body style={{ fontSize: 13 }}>Hecto opens the Android system print dialog. Printers available to your phone will appear there.</Body></View>
      </View>
      <Text style={{ ...font(700, 15), color: c.muted }}>Before printing</Text>
      <Group>
        <ListRow icon="wifi" title="Wi-Fi printer" sub="Connect your phone and printer to the same network" onPress={() => Alert.alert('Wi-Fi printer', 'Connect both devices to the same Wi-Fi network, then open the Android print dialog.')} />
        <ListRow icon="bt" title="Bluetooth printer" sub="Pair the printer in Android Bluetooth settings first" onPress={() => Alert.alert('Bluetooth printer', 'Pair your printer in Android Settings first. Then check whether it appears in the system print dialog.')} />
        <ListRow icon="gear" title="Print size and transfer options" sub="Set stencil width, copies and mirror mode" href="/print" last />
      </Group>
      <Button label="Open print settings" icon="print" onPress={() => router.push('/print')} />
      <Text style={{ ...font(500, 12.5), color: c.muted, lineHeight: 18 }}>Hecto does not scan nearby printers directly. The Android print dialog handles printer discovery and connection.</Text>
    </Screen>
  );
}
