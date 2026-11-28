import React, { useMemo, useState } from 'react';
import { Image, Text, TextInput, View } from 'react-native';
import { Screen, Footer, H2, IconButton, Button, Chip, Body } from '../src/components';
import { img } from '../src/assets';
import { c, font } from '../src/theme';

const EXAMPLES = [
  { title: 'Compass', detail: 'Geometric · Linework', tags: 'compass geometric linework minimal waves', image: img.compass },
  { title: 'Mandala', detail: 'Geometric · Shading', tags: 'mandala geometric shading bold ornamental', image: img.mandala },
  { title: 'Rose study', detail: 'Floral · Crosshatch', tags: 'rose floral crosshatch portrait realism botanical', image: img.roseBlack },
  { title: 'Fine-line sample', detail: 'Minimal · Linework', tags: 'fine line minimal outline lettering', image: img.sampleOutline },
];

export default function Ideas() {
  const [query, setQuery] = useState('minimal fine line');
  const [searched, setSearched] = useState(false);
  const results = useMemo(() => {
    if (!searched || !query.trim()) return EXAMPLES;
    const terms = query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    const matches = EXAMPLES.map(item => ({ item, score: terms.reduce((n, term) => n + (item.tags.includes(term) ? 1 : 0), 0) }))
      .filter(row => row.score > 0).sort((a, b) => b.score - a.score).map(row => row.item);
    return matches;
  }, [query, searched]);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Screen>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><IconButton icon="chev_l" label="Back" /><H2>Inspiration</H2></View>
        <Text style={{ ...font(700, 16), color: c.text }}>Find a design direction</Text>
        <Body>Search the built-in inspiration collection by style, subject or technique. This offline library shows examples; it does not generate custom artwork.</Body>
        <TextInput value={query} onChangeText={value => { setQuery(value); setSearched(false); }} onSubmitEditing={() => setSearched(true)} placeholder="Try: rose, geometric, fine line…" placeholderTextColor={c.muted} style={{ minHeight: 54, paddingHorizontal: 14, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, ...font(500, 15), color: c.text }} />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>{['Minimal', 'Fine line', 'Bold', 'Botanical'].map(tag => <Chip key={tag} label={tag} onPress={() => { setQuery(tag.toLowerCase()); setSearched(true); }} />)}</View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ ...font(700, 16), color: c.text }}>Examples</Text><Text style={{ ...font(500, 12), color: c.muted }}>{results.length} found</Text></View>
        {results.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{results.map(item => (
          <View key={item.title} style={{ width: '47.5%', borderRadius: 14, overflow: 'hidden', backgroundColor: c.surface, borderWidth: 1, borderColor: c.line }}>
            <Image source={item.image} style={{ width: '100%', aspectRatio: 1, backgroundColor: '#fff' }} resizeMode="contain" />
            <View style={{ padding: 10, gap: 3 }}><Text style={{ ...font(700, 14), color: c.text }}>{item.title}</Text><Text style={{ ...font(500, 11.5), color: c.primaryLight }}>{item.detail}</Text></View>
          </View>
        ))}</View> : <Text style={{ ...font(500, 14), color: c.muted, textAlign: 'center', padding: 20 }}>No matching examples. Try a broader style or subject.</Text>}
      </Screen>
      <Footer><Button label="Find matching examples" onPress={() => setSearched(true)} /></Footer>
    </View>
  );
}
