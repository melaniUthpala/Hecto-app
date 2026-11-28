import React, { useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import * as Sharing from 'expo-sharing';
import { router } from 'expo-router';
import { Screen, Footer, IconButton, BeforeAfter, ActionTile, ChoiceCard, ColorSwatch, ToggleRow, Button } from '../src/components';
import { img } from '../src/assets';
import { useApp } from '../src/state';
import { c, font } from '../src/theme';
import { renderStencilUri } from '../src/stencil/pipeline';
import { writeStencilPng } from '../src/stencil/export';

const COLORS: [string, string][] = [['#111111', 'Black'], ['#D3123B', 'Red'], ['#1D4ED8', 'Blue'], ['#7E22CE', 'Purple'], ['#EA580C', 'Orange']];
export default function Result() {
  const { stencil, recolor, lineColor, removeStencil, updateStencil, credits, setCredits, printer, setPrinter } = useApp();
  const [out, setOut] = useState(['Thermal', 'Inkjet', 'Digital'].indexOf(printer)); const [sharp, setSharp] = useState(false);
  const originalCoverage = useRef(stencil ? new Uint8Array(stencil.cov.data) : null);
  const toggleSharp = (enabled: boolean) => {
    if (!stencil) { setSharp(enabled); return; }
    if (enabled && !sharp) {
      if (credits < 1) { Alert.alert('Not enough credits', 'You need 1 credit to sharpen this stencil.'); return; }
      const src = stencil.cov.data, outData = new Uint8Array(src.length), w = stencil.cov.w, h = stencil.cov.h;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, center = src[i];
        const left = src[y * w + Math.max(0, x - 1)], right = src[y * w + Math.min(w - 1, x + 1)];
        const up = src[Math.max(0, y - 1) * w + x], down = src[Math.min(h - 1, y + 1) * w + x];
        const avg = (left + right + up + down) / 4;
        outData[i] = Math.max(0, Math.min(255, Math.round(center + (center - avg) * 0.7)));
      }
      const cov = { ...stencil.cov, data: outData };
      updateStencil({ ...stencil, cov, uri: renderStencilUri(cov, stencil.color) });
      setCredits(credits - 1);
    } else if (!enabled && sharp && originalCoverage.current) {
      const cov = { ...stencil.cov, data: new Uint8Array(originalCoverage.current) };
      updateStencil({ ...stencil, cov, uri: renderStencilUri(cov, stencil.color) });
    }
    setSharp(enabled);
  };
  const activeColor = stencil?.color ?? lineColor;
  const exportPng = async () => {
    if (!stencil) return;
    try {
      const uri = await writeStencilPng(stencil.uri);
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Export Hecto stencil PNG' });
      else Alert.alert('PNG created', `The PNG is ready at: ${uri}`);
    } catch (error) { Alert.alert('PNG export failed', String(error)); }
  };
  const before: any = stencil ? { uri: stencil.photoUri } : img.rosePhoto;
  const after: any = stencil ? { uri: stencil.uri } : img.roseViolet;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Screen>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <IconButton icon="chev_l" label="Back" />
          <View style={{ flex: 1 }}><Text style={{ ...font(800, 22), color: c.text }}>{stencil ? 'Your stencil' : 'Rose'}</Text><Text style={{ ...font(500, 13.5), color: c.muted }}>{stencil ? `${stencil.style} · Just now` : 'Crosshatch · Sample'}</Text></View>
          {stencil ? <IconButton icon="trash" tone="danger" label="Delete stencil" onPress={() => { removeStencil(stencil.id); router.replace('/(tabs)/library'); }} /> : null}
        </View>
        <BeforeAfter before={before} after={after} height={360} />
        {stencil ? <View style={{ flexDirection: 'row', gap: 12 }}><ActionTile icon="frame" label="Skin Overlay" href="/overlay" /><ActionTile icon="brush" label="Touch-up" href="/retouch" /></View> : <Text style={{ ...font(500, 13), color: c.muted }}>Create your own stencil to use Touch-up, Skin Overlay and print tools.</Text>}
        <Text style={{ ...font(700, 18), color: c.text }}>Get it ready for</Text>
        {[['print', 'Thermal', 'Transfer paper'], ['file', 'Inkjet', 'Plain paper'], ['image', 'Digital', 'PNG file']].map(([i, t, s], k) => <ChoiceCard key={t} icon={i} title={t} sub={s} selected={out === k} onPress={() => setOut(k)} />)}
        <Text style={{ ...font(700, 16), color: c.text }}>Line colour</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{COLORS.map(([hex, l]) => <ColorSwatch key={l} color={hex} label={l} selected={activeColor.toLowerCase() === hex.toLowerCase()} onPress={() => recolor(hex)} />)}</View>
        {stencil ? <ToggleRow icon="frame" title="Sharper lines" sub="For pieces bigger than 15 cm · +1 credit" on={sharp} onChange={toggleSharp} /> : null}
      </Screen>
      <Footer>
        <Button label="Try on skin" variant="secondary" icon="body" href="/(tabs)/tryon" />
        <Button label={out === 2 ? 'Export PNG' : 'Print'} icon={out === 2 ? 'download' : 'print'} variant={stencil ? 'primary' : 'disabled'} onPress={() => { setPrinter(out === 1 ? 'Inkjet' : out === 2 ? 'Digital' : 'Thermal'); if (out === 2) exportPng(); else router.push('/print'); }} />
      </Footer>
    </View>
  );
}
