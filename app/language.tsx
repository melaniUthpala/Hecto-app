import React from 'react';
import { Text, View } from 'react-native';
import { Sheet, Icon } from '../src/components';
import { c, font } from '../src/theme';

export default function Language() {
  return (
    <Sheet title="Language" icon="globe">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: 14, backgroundColor: c.surface, borderWidth: 2, borderColor: c.primary }}>
        <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center' }}><Text style={{ ...font(700, 13), color: c.primaryLight }}>EN</Text></View>
        <View style={{ flex: 1 }}><Text style={{ ...font(700, 16), color: c.text }}>English</Text><Text style={{ ...font(500, 13), color: c.muted }}>Currently available language</Text></View>
        <Icon name="check" size={20} color={c.primaryLight} />
      </View>
      <Text style={{ ...font(500, 13), color: c.muted, lineHeight: 19 }}>Additional translations are not available in this version. Selecting another language will be supported when translations are added.</Text>
    </Sheet>
  );
}
