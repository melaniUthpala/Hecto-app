import React, { useEffect, useRef, useState } from 'react';
import { Alert, Image, PanResponder, Pressable, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { router } from 'expo-router';
import { Screen, Footer, IconButton, Seg, Button, Icon, Body, Slider } from '../src/components';
import { img } from '../src/assets';
import { useApp } from '../src/state';
import { createTryOnPng, writeStencilPng } from '../src/stencil/export';
import { persistPickedImage } from '../src/stencil/files';
import { c, font } from '../src/theme';

type Photo = { uri: string; width: number; height: number };
type Point = { x: number; y: number };

export default function TryOnPhoto() {
  const { stencil, history } = useApp();
  const activeStencil = stencil ?? history[0] ?? null;
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [opacity, setOpacity] = useState(0.82);
  const [mirror, setMirror] = useState(false);
  const [overlayWidth, setOverlayWidth] = useState(150);
  const [pos, setPos] = useState<Point>({ x: 90, y: 110 });
  const [canvas, setCanvas] = useState({ width: 1, height: 1 });
  const [exporting, setExporting] = useState(false);
  const posRef = useRef(pos);
  const base = useRef(pos);
  const hasStencil = useRef(!!activeStencil);
  hasStencil.current = !!activeStencil;

  const updatePos = (next: Point) => { posRef.current = next; setPos(next); };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => hasStencil.current,
    onMoveShouldSetPanResponder: () => hasStencil.current,
    onPanResponderGrant: () => { base.current = posRef.current; },
    onPanResponderMove: (_, g) => updatePos({ x: base.current.x + g.dx, y: base.current.y + g.dy }),
    onPanResponderRelease: (_, g) => { base.current = { x: base.current.x + g.dx, y: base.current.y + g.dy }; },
  })).current;

  useEffect(() => {
    if (!photo || canvas.width <= 1 || canvas.height <= 1) return;
    const fit = Math.min(canvas.width / photo.width, canvas.height / photo.height);
    const shownWidth = photo.width * fit;
    const shownHeight = photo.height * fit;
    const ratio = activeStencil ? activeStencil.cov.h / activeStencil.cov.w : 1;
    const w = Math.min(overlayWidth, shownWidth);
    const shownOverlayHeight = Math.min(shownHeight, w * ratio);
    const offsetX = (canvas.width - shownWidth) / 2;
    const offsetY = (canvas.height - shownHeight) / 2;
    updatePos({ x: offsetX + (shownWidth - w) / 2, y: offsetY + (shownHeight - shownOverlayHeight) / 2 });
  }, [photo?.uri, canvas.width, canvas.height, activeStencil?.id, overlayWidth]);

  const choose = async (cam = false) => {
    try {
      if (cam) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) { Alert.alert('Camera permission needed', 'Allow camera access in Android settings, or choose a photo from your gallery.'); return; }
      }
      const result = cam
        ? await ImagePicker.launchCameraAsync({ quality: 1 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      if (!result.canceled) {
        const asset = result.assets[0];
        const savedUri = await persistPickedImage(asset.uri, 'hecto-tryon');
        setPhoto({ uri: savedUri, width: Math.max(1, asset.width), height: Math.max(1, asset.height) });
        setMirror(false);
      }
    } catch (error) { Alert.alert('Could not open photo', String(error)); }
  };

  const exportPhoto = async () => {
    if (!activeStencil) { Alert.alert('No stencil', 'Create a stencil first, then return to Try On.'); return; }
    if (!photo) { Alert.alert('Choose a photo', 'Choose a body photo before exporting the Try On preview.'); return; }
    if (canvas.width <= 1 || canvas.height <= 1) { Alert.alert('Preview is not ready', 'Wait for the photo preview to finish loading, then try again.'); return; }
    try {
      setExporting(true);
      const uri = await createTryOnPng(photo.uri, activeStencil.cov, activeStencil.color, {
        canvasWidth: canvas.width, canvasHeight: canvas.height,
        photoWidth: photo.width, photoHeight: photo.height,
        left: pos.x, top: pos.y, overlayWidth, opacity, mirror,
      });
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share Try On image' });
      else Alert.alert('Image created', `The Try On image was saved to the app cache: ${uri}`);
    } catch (error) { Alert.alert('Could not export Try On image', String(error)); }
    finally { setExporting(false); }
  };

  const exportStencil = async () => {
    if (!activeStencil) { Alert.alert('No stencil', 'Create a stencil first.'); return; }
    try {
      const uri = await writeStencilPng(activeStencil.uri);
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Export stencil PNG' });
      else Alert.alert('Stencil exported', `The PNG was saved to the app cache: ${uri}`);
    } catch (error) { Alert.alert('Could not export stencil', String(error)); }
  };

  const ratio = activeStencil ? activeStencil.cov.h / activeStencil.cov.w : 1;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Screen>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <IconButton icon="chev_l" label="Back" />
          <Text style={{ ...font(800, 24), color: c.text, flex: 1 }}>Try On</Text>
          <Text style={{ ...font(700, 13), color: c.green }}>Free</Text>
        </View>
        <Seg options={['Placement', 'Photo', 'Preview']} active={1} onChange={(i) => { if (i === 0) router.replace('/(tabs)/tryon'); if (i === 2) router.replace('/tryon-real'); }} />
        {photo ? (
          <View onLayout={e => setCanvas({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })} style={{ height: 380, borderRadius: 16, overflow: 'hidden', backgroundColor: '#171717' }}>
            <Image source={{ uri: photo.uri }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
            {activeStencil ? (
              <View {...pan.panHandlers} style={{ position: 'absolute', left: pos.x, top: pos.y, width: overlayWidth, height: overlayWidth * ratio, opacity, transform: [{ scaleX: mirror ? -1 : 1 }] }}>
                <Image source={{ uri: activeStencil.uri }} style={{ width: '100%', height: '100%' }} resizeMode="stretch" />
              </View>
            ) : null}
            <View style={{ position: 'absolute', right: 10, top: 10, gap: 8 }}>
              <IconButton icon="camera" tone="overlay" label="Retake photo" onPress={() => choose(true)} />
              <IconButton icon="flip" tone="overlay" label="Mirror stencil" onPress={() => setMirror(v => !v)} />
            </View>
          </View>
        ) : (
          <Pressable onPress={() => choose(false)} style={{ height: 220, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderStyle: 'dashed', borderColor: c.line, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Icon name="image" size={30} color={c.primaryLight} />
            <Text style={{ ...font(700, 15), color: c.text }}>Choose a body photo</Text>
            <Text style={{ ...font(500, 12.5), color: c.muted }}>Camera or photo gallery</Text>
          </Pressable>
        )}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Pressable onPress={() => choose(false)} style={{ flex: 1, height: 56, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}><Icon name="image" size={21} /><Text style={{ ...font(600, 12.5), color: c.text }}>Choose photo</Text></Pressable>
          <Pressable onPress={() => setMirror(v => !v)} style={{ flex: 1, height: 56, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}><Icon name="flip" size={21} /><Text style={{ ...font(600, 12.5), color: c.text }}>Mirror</Text></Pressable>
        </View>
        <View style={{ gap: 5 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ ...font(700, 14), color: c.text }}>Stencil size</Text><Text style={{ ...font(700, 14), color: c.primaryLight }}>{Math.round(overlayWidth)} px</Text></View>
          <Slider value={overlayWidth} minimumValue={70} maximumValue={260} step={5} onValueChange={setOverlayWidth} />
        </View>
        <View style={{ gap: 5 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ ...font(700, 14), color: c.text }}>Opacity</Text><Text style={{ ...font(700, 14), color: c.primaryLight }}>{Math.round(opacity * 100)}%</Text></View>
          <Slider value={opacity * 100} minimumValue={10} maximumValue={100} step={1} onValueChange={v => setOpacity(v / 100)} />
        </View>
        <Body style={{ fontSize: 13.5 }}>{activeStencil ? 'Drag the stencil over the photo. Adjust its size, opacity and mirror setting. Export Try On creates a flattened PNG with your stencil placed on the selected photo.' : 'Create a stencil first. Your saved stencil will appear here automatically.'}</Body>
      </Screen>
      <Footer>
        <Button label={exporting ? "Preparing image…" : "Export Try On PNG"} icon="download" variant={exporting || !photo || !activeStencil ? "disabled" : "primary"} onPress={exportPhoto} />
        <Button label="Export stencil only" icon="image" variant={activeStencil ? "secondary" : "disabled"} onPress={exportStencil} />
      </Footer>
    </View>
  );
}
