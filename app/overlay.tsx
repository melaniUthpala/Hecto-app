import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton, ToolButton, Icon, Slider } from '../src/components';
import { img } from '../src/assets';
import { useApp } from '../src/state';
import { Coverage } from '../src/stencil/engine';
import { renderStencilUri } from '../src/stencil/pipeline';
import { adjustPhotoPng } from '../src/stencil/export';
import { c, font } from '../src/theme';

const TOOLS = [['palette', 'Lines'], ['move', 'Align'], ['opacity', 'Opacity'], ['sun', 'Bright'], ['contrast', 'Contrast'], ['curves', 'Curves']];
type Values = { lines: number; align: number; opacity: number; bright: number; contrast: number; curves: number };
const DEFAULTS: Values = { lines: 100, align: 0, opacity: 85, bright: 0, contrast: 0, curves: 0 };

function adjusted(source: Coverage, v: Values): Coverage {
  const out = new Uint8Array(source.data.length);
  const shift = Math.round(v.align / 100 * source.w * 0.15);
  for (let y = 0; y < source.h; y++) for (let x = 0; x < source.w; x++) {
    const sx = x - shift, i = y * source.w + x;
    let a = sx >= 0 && sx < source.w ? source.data[y * source.w + sx] : 0;
    out[i] = Math.max(0, Math.min(255, Math.round(a * v.lines / 100 * v.opacity / 100)));
  }
  return { w: source.w, h: source.h, data: out };
}

export default function Overlay() {
  const { stencil, photoUri, setPhotoUri, updateStencil, history } = useApp();
  const activeStencil = stencil ?? history[0] ?? null;
  const sourcePhotoUri = photoUri ?? activeStencil?.photoUri ?? null;
  const [tool, setTool] = useState(3);
  const [values, setValues] = useState<Values>(DEFAULTS);
  const [mode, setMode] = useState(2);
  const [photoPreviewUri, setPhotoPreviewUri] = useState<string | null>(sourcePhotoUri);
  useEffect(() => { setPhotoPreviewUri(sourcePhotoUri); }, [sourcePhotoUri]);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const requestId = useRef(0);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    const id = ++requestId.current;
    if (!sourcePhotoUri) { setPhotoPreviewUri(null); setProcessingPhoto(false); return; }
    if (values.bright === 0 && values.contrast === 0 && values.curves === 0) { setPhotoPreviewUri(sourcePhotoUri); setProcessingPhoto(false); return; }
    setProcessingPhoto(true);
    const timer = setTimeout(() => {
      adjustPhotoPng(sourcePhotoUri, values.bright, values.contrast, values.curves)
        .then(uri => { if (requestId.current === id) setPhotoPreviewUri(uri); })
        .catch(error => { if (requestId.current === id) Alert.alert('Photo adjustment failed', String(error)); })
        .finally(() => { if (requestId.current === id) setProcessingPhoto(false); });
    }, 180);
    return () => {
      clearTimeout(timer);
      if (requestId.current === id) requestId.current += 1;
    };
  }, [sourcePhotoUri, values.bright, values.contrast, values.curves]);
  // Rebuild stencil pixels only when stencil/line/position/opacity values change.
  // Brightness/contrast/curves affect the reference photo, not this overlay bitmap.
  const current = useMemo(
    () => activeStencil ? adjusted(activeStencil.cov, values) : null,
    [activeStencil?.id, activeStencil?.cov, values.lines, values.align, values.opacity],
  );
  const uri = useMemo(
    () => activeStencil && current ? renderStencilUri(current, activeStencil.color) : null,
    [activeStencil?.id, activeStencil?.color, current],
  );
  const title = ['Overlay lines', 'Align', 'Overlay opacity', 'Brightness', 'Contrast', 'Curves'][tool];
  const keys: (keyof Values)[] = ['lines', 'align', 'opacity', 'bright', 'contrast', 'curves'];
  const value = values[keys[tool]];
  const limits = tool === 0 ? [0, 200] : tool === 1 ? [-50, 50] : tool === 2 ? [0, 100] : [-50, 50];
  const setValue = (n: number) => setValues(v => ({ ...v, [keys[tool]]: n }));
  const save = () => {
    if (!activeStencil || !current) { Alert.alert('No stencil selected', 'Create a stencil first, then open Skin Overlay from its result screen.'); return; }
    if (processingPhoto) { Alert.alert('Please wait', 'The photo adjustment is still being applied.'); return; }
    const savedPhoto = photoPreviewUri || activeStencil.photoUri;
    updateStencil({ ...activeStencil, photoUri: savedPhoto, cov: current, uri: renderStencilUri(current, activeStencil.color), createdAt: Date.now() });
    if (savedPhoto) setPhotoUri(savedPhoto);
    // Return immediately after committing the edits; do not make navigation depend on dismissing an alert.
    if (router.canGoBack()) router.back(); else router.replace('/result');
  };
  const bg = photoPreviewUri ? { uri: photoPreviewUri } : img.roseOverlay;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 }}>
        <IconButton icon="x" tone="overlay" label="Close" onPress={() => router.back()} />
        <View style={{ flex: 1, alignItems: 'center' }}><View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Icon name="sun" size={14} color={c.amber} /><Text style={{ ...font(600, 13), color: '#fff' }}>Skin overlay editor</Text></View></View>
        <IconButton icon="check" tone="primary" label="Save overlay" onPress={save} />
      </View>
      <View style={{ flex: 1, marginHorizontal: 12, marginBottom: 10, overflow: 'hidden', borderRadius: 14, backgroundColor: '#181818', alignItems: 'center', justifyContent: 'center' }}>
        {mode !== 1 ? <Image source={bg} style={{ width: '100%', height: '100%', position: 'absolute' }} resizeMode="contain" /> : null}
        {mode !== 0 ? (uri ? <Image source={{ uri }} style={{ width: '100%', height: '100%' }} resizeMode="contain" /> : <Image source={img.roseViolet} style={{ width: '100%', height: '100%' }} resizeMode="contain" />) : null}
        {processingPhoto ? <View style={{ position: 'absolute', bottom: 10, alignSelf: 'center', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, backgroundColor: 'rgba(0,0,0,.72)' }}><Text style={{ ...font(600, 12), color: '#fff' }}>Applying photo adjustments…</Text></View> : null}
        {!activeStencil ? <Text style={{ position: 'absolute', bottom: 12, color: '#fff', backgroundColor: '#222', padding: 8, borderRadius: 8 }}>Create a stencil first to edit its overlay</Text> : null}
      </View>
      <View style={{ backgroundColor: c.bg, padding: 16, paddingBottom: Math.max(insets.bottom, 16), gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ ...font(700, 15), color: c.text }}>{title}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Text style={{ ...font(700, 14), color: c.primaryLight, minWidth: 42, textAlign: 'right' }}>{Math.round(value)}{tool === 2 || tool === 0 ? '%' : ''}</Text>
            <Pressable onPress={() => setValue(tool === 0 ? 100 : tool === 2 ? 85 : 0)}><Text style={{ ...font(600, 14), color: c.muted }}>Reset</Text></Pressable>
          </View>
        </View>
        <Slider value={value - limits[0]} minimumValue={0} maximumValue={limits[1] - limits[0]} step={1} onValueChange={n => setValue(n + limits[0])} />
        {tool >= 3 ? <Text style={{ ...font(500, 11.5), color: c.muted }}>{sourcePhotoUri ? 'Adjusts the actual reference photo pixels and is saved with the stencil.' : 'Add a reference photo on the Create screen to adjust its real image pixels.'}</Text> : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>{TOOLS.map(([i, l], k) => <ToolButton key={l} icon={i} label={l} active={tool === k} onPress={() => setTool(k)} />)}</ScrollView>
        <View style={{ flexDirection: 'row', gap: 8 }}>{['Photo', 'Stencil', 'Overlay'].map((t, i) => <Pressable key={t} onPress={() => setMode(i)} style={{ flex: 1, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: mode === i ? c.primary : c.raised }}><Text style={{ ...font(700, 14), color: mode === i ? '#fff' : c.muted }}>{t}</Text></Pressable>)}</View>
      </View>
    </SafeAreaView>
  );
}
