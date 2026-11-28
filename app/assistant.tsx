import React, { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Screen, H2, IconButton, Icon } from '../src/components';
import { c, font } from '../src/theme';

type Message = { id: string; from: 'user' | 'assistant'; text: string };
const PLACES = [
  ['Outer forearm', 'Usually a practical, visible placement with a relatively flat surface'],
  ['Outer upper arm', 'Often easier to cover and offers more room for a medium design'],
  ['Calf', 'A broad area that can suit taller or more detailed designs'],
] as const;
function answerFor(message: string) {
  const q = message.toLowerCase();
  if (/(pain|hurt|sore)/.test(q)) return 'Pain varies from person to person. Areas with more muscle, such as the outer upper arm or calf, are often easier for some people than bony areas. Ask your licensed tattoo artist about your design and placement before booking.';
  if (/(aftercare|care|heal|healing)/.test(q)) return 'Follow the aftercare instructions from your licensed tattoo artist. Keep the area clean, avoid picking or scratching, and contact a healthcare professional if you notice spreading redness, worsening pain, fever, or other signs of infection.';
  if (/(size|cm|large|small)/.test(q)) return 'The right size depends on line detail and placement. Fine details generally need enough space so they remain readable as the tattoo heals. Your tattoo artist can check the actual dimensions on your skin.';
  if (/(where|place|placement|arm|wrist|leg)/.test(q)) return 'For a first placement, compare the outer forearm, outer upper arm, and calf. Think about visibility, how easy it is to cover, your work requirements, and the size of the design.';
  return 'I can offer general guidance about tattoo placement, sizing, and aftercare. Tell me the design, approximate size, body area, or what you are unsure about. This is general information, not medical advice.';
}
export default function Assistant() {
  const [msg, setMsg] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    { id: 'welcome', from: 'assistant', text: 'Hi! I can share general guidance about tattoo placement, sizing and aftercare. What would you like to know?' },
  ]);
  const send = () => {
    const value = msg.trim();
    if (!value) { Alert.alert('Write a message', 'Enter a question before sending.'); return; }
    setMessages((old) => [...old, { id: `${Date.now()}-u`, from: 'user', text: value }, { id: `${Date.now()}-a`, from: 'assistant', text: answerFor(value) }]);
    setMsg('');
  };
  const suggestions = useMemo(() => PLACES, []);
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen scroll={false} style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><IconButton icon="chev_l" label="Back" /><H2>Tattoo guide</H2></View>
        <View style={{ padding: 10, borderRadius: 12, backgroundColor: 'rgba(124,92,250,.10)' }}>
          <Text style={{ ...font(500, 12.5), color: c.primaryLight }}>OFFLINE TATTOO GUIDE · GENERAL INFORMATION</Text>
          <Text style={{ ...font(500, 12.5), color: c.muted, marginTop: 3 }}>Not a substitute for advice from a licensed tattoo artist or healthcare professional.</Text>
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 12, paddingVertical: 12 }} keyboardShouldPersistTaps="handled">
          {messages.map((m) => <View key={m.id} style={{ alignSelf: m.from === 'user' ? 'flex-end' : 'flex-start', maxWidth: '92%', padding: 13, borderRadius: 16, backgroundColor: m.from === 'user' ? c.primary : c.surface, borderWidth: m.from === 'assistant' ? 1 : 0, borderColor: c.line }}><Text style={{ ...font(500, 14.5, 1.45), color: m.from === 'user' ? '#fff' : c.text }}>{m.text}</Text></View>)}
          <View style={{ padding: 12, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, gap: 10 }}>
            <Text style={{ ...font(700, 14), color: c.text }}>Explore placement options</Text>
            {suggestions.map(([title, description]) => <View key={title} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 9, borderRadius: 12, backgroundColor: c.raised }}><View style={{ flex: 1 }}><Text style={{ ...font(700, 13.5), color: c.text }}>{title}</Text><Text style={{ ...font(500, 12), color: c.muted }}>{description}</Text></View><Pressable onPress={() => router.push('/tryon-photo')} style={{ paddingHorizontal: 12, height: 32, borderRadius: 16, backgroundColor: 'rgba(124,92,250,.15)', justifyContent: 'center' }}><Text style={{ ...font(700, 12.5), color: c.primaryLight }}>Try on</Text></Pressable></View>)}
          </View>
        </ScrollView>
      </Screen>
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 18, borderTopWidth: 1, borderTopColor: c.line, backgroundColor: c.bg }}>
        <TextInput value={msg} onChangeText={setMsg} onSubmitEditing={send} returnKeyType="send" placeholder="Ask about placement, size or aftercare" placeholderTextColor={c.muted} style={{ flex: 1, minHeight: 46, paddingHorizontal: 14, borderRadius: 23, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, ...font(500, 14), color: c.text }} />
        <IconButton icon="send" tone="primary" label="Send" onPress={send} />
      </View>
    </KeyboardAvoidingView>
  );
}
