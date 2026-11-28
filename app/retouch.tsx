import React, { useMemo, useRef, useState } from 'react';
import { Alert, Image, PanResponder, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton, ToolButton, Icon, Slider } from '../src/components';
import { img } from '../src/assets';
import { useApp } from '../src/state';
import { renderStencilUri } from '../src/stencil/pipeline';
import { Coverage } from '../src/stencil/engine';
import { c, font } from '../src/theme';

const TOOLS = [['brush', 'Brush'], ['eraser', 'Eraser'], ['curves', 'Curves'], ['sun', 'Lighten'], ['moon', 'Darken'], ['bucket', 'Fills']];
type Point = { x: number; y: number };
const clone = (v: Coverage): Coverage => ({ w: v.w, h: v.h, data: new Uint8Array(v.data) });

function floodFill(cov: Coverage, start: Point, strength: number) {
  const sx = Math.max(0, Math.min(cov.w - 1, start.x));
  const sy = Math.max(0, Math.min(cov.h - 1, start.y));
  const startIndex = sy * cov.w + sx;
  const target = cov.data[startIndex];
  // Fill only enclosed light regions. Open background areas are deliberately rejected.
  if (target > 55) return false;
  const visited = new Uint8Array(cov.data.length);
  const stack = [startIndex];
  const region: number[] = [];
  let touchesEdge = false;
  const limit = Math.floor(cov.data.length * 0.12);
  while (stack.length) {
    const index = stack.pop()!;
    if (visited[index]) continue;
    visited[index] = 1;
    if (Math.abs(cov.data[index] - target) > 35 || cov.data[index] > 55) continue;
    const x = index % cov.w, y = Math.floor(index / cov.w);
    if (x === 0 || y === 0 || x === cov.w - 1 || y === cov.h - 1) touchesEdge = true;
    region.push(index);
    if (region.length > limit) return false;
    if (x > 0) stack.push(index - 1);
    if (x < cov.w - 1) stack.push(index + 1);
    if (y > 0) stack.push(index - cov.w);
    if (y < cov.h - 1) stack.push(index + cov.w);
  }
  if (touchesEdge || region.length < 8) return false;
  const value = Math.max(0, Math.min(255, Math.round(strength * 2.55)));
  region.forEach((index) => { cov.data[index] = value; });
  return true;
}

function paint(cov: Coverage, a: Point, b: Point, mode: number, radius: number, opacity: number) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / Math.max(1, radius * 0.45)));
  for (let s = 0; s <= steps; s++) {
    const cx = Math.round(a.x + dx * s / steps), cy = Math.round(a.y + dy * s / steps);
    for (let y = Math.max(0, cy - radius); y <= Math.min(cov.h - 1, cy + radius); y++) {
      for (let x = Math.max(0, cx - radius); x <= Math.min(cov.w - 1, cx + radius); x++) {
        const d2 = (x - cx) ** 2 + (y - cy) ** 2;
        if (d2 > radius * radius) continue;
        const i = y * cov.w + x, old = cov.data[i], amount = opacity / 100;
        if (mode === 1) cov.data[i] = Math.round(old * (1 - amount));
        else if (mode === 3) cov.data[i] = Math.round(old * (1 - amount));
        else if (mode === 4) cov.data[i] = Math.round(old + (255 - old) * amount);
        else cov.data[i] = Math.round(old + (255 - old) * amount);
      }
    }
  }
}

export default function Retouch() {
  const { stencil, updateStencil } = useApp();
  const insets = useSafeAreaInsets();
  const [tool, setTool] = useState(4);
  const [size, setSize] = useState(12);
  // Keep a separate strength value for each editing tool so switching tools never overwrites it.
  const [strengths, setStrengths] = useState<Record<number, number>>({ 0: 70, 1: 70, 2: 50, 3: 60, 4: 65, 5: 70 });
  const op = strengths[tool] ?? 70;
  const setOp = (value: number) => setStrengths(current => ({ ...current, [tool]: value }));
  const [revision, setRevision] = useState(0);
  const [undoCount, setUndoCount] = useState(0);
  const [redoCount, setRedoCount] = useState(0);
  const [curveValue, setCurveValue] = useState(50);
  const covRef = useRef<Coverage | null>(stencil ? clone(stencil.cov) : null);
  const undoRef = useRef<Coverage[]>([]);
  const redoRef = useRef<Coverage[]>([]);
  const dims = useRef({ width: 1, height: 1 });
  const last = useRef<Point | null>(null);
  const curveBaseRef = useRef<Coverage | null>(null);
  const settings = useRef({ tool, size, op });
  settings.current = { tool, size, op };

  const refresh = () => setRevision(n => n + 1);
  const commitStroke = (from: Point, to: Point) => {
    const cov = covRef.current;
    if (!cov || !stencil) return;
    const { width, height } = dims.current;
    const a = { x: Math.round(from.x / width * cov.w), y: Math.round(from.y / height * cov.h) };
    const b = { x: Math.round(to.x / width * cov.w), y: Math.round(to.y / height * cov.h) };
    const radius = Math.max(1, Math.round(settings.current.size * Math.min(cov.w, cov.h) / 360));
    if (settings.current.tool === 5) {
      floodFill(cov, a, settings.current.op);
      return;
    }
    paint(cov, a, b, settings.current.tool, radius, settings.current.op);
  };

  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !!stencil,
    onMoveShouldSetPanResponder: () => !!stencil,
    onPanResponderGrant: e => {
      const point = { x: e.nativeEvent.locationX, y: e.nativeEvent.locationY };
      last.current = point;
      if (covRef.current) { undoRef.current.push(clone(covRef.current)); redoRef.current = []; setUndoCount(undoRef.current.length); setRedoCount(0); }
      if (settings.current.tool === 5) {
        commitStroke(point, point);
        refresh();
      } else commitStroke(point, point);
    },
    onPanResponderMove: e => {
      if (settings.current.tool === 5) return;
      const point = { x: e.nativeEvent.locationX, y: e.nativeEvent.locationY };
      if (last.current) commitStroke(last.current, point);
      last.current = point;
    },
    onPanResponderRelease: () => { last.current = null; refresh(); },
    onPanResponderTerminate: () => { last.current = null; refresh(); },
  }), [stencil]);

  const undo = () => {
    if (!covRef.current || !undoRef.current.length) return;
    redoRef.current.push(clone(covRef.current));
    covRef.current = undoRef.current.pop()!;
    setUndoCount(undoRef.current.length); setRedoCount(redoRef.current.length); refresh();
  };
  const redo = () => {
    if (!covRef.current || !redoRef.current.length) return;
    undoRef.current.push(clone(covRef.current));
    covRef.current = redoRef.current.pop()!;
    setUndoCount(undoRef.current.length); setRedoCount(redoRef.current.length); refresh();
  };
  const applyCurves = (value: number) => {
    if (!covRef.current || !stencil) return;
    const base = curveBaseRef.current ?? clone(covRef.current);
    const amount = value / 100;
    covRef.current = {
      ...base,
      data: Uint8Array.from(base.data, x => Math.max(0, Math.min(255, Math.round(x + (amount >= 0 ? (255 - x) * amount : x * amount))))),
    };
    refresh();
  };
  // Encoding the PNG is CPU-heavy; cache it so slider/tool UI changes do not re-encode the full image.
  const imageUri = useMemo(
    () => stencil && covRef.current ? renderStencilUri(covRef.current, stencil.color) : null,
    [revision, stencil?.id, stencil?.color, stencil?.cov],
  );
  const finish = () => {
    if (!stencil || !covRef.current) { router.back(); return; }
    const next = { ...stencil, cov: clone(covRef.current), uri: renderStencilUri(covRef.current, stencil.color), createdAt: Date.now() };
    updateStencil(next);
    Alert.alert('Edits saved', 'Your retouched stencil has been updated in your library.', [{ text: 'OK', onPress: () => router.back() }]);
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex:  1, backgroundColor: c.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, gap: 10 }}>
        <IconButton icon="x" label="Close" onPress={() => router.back()} />
        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 22 }}>
          <IconButton icon="undo" label="Undo" onPress={undo} />
          <IconButton icon="redo" label="Redo" onPress={redo} />
        </View>
        <IconButton icon="check" tone="primary" label="Save edits" onPress={finish} />
      </View>
      <View onLayout={e => { dims.current = { width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height }; }} {...responder.panHandlers}
        style={{ flex: 1, backgroundColor: '#fff', margin: 16, marginTop: 0, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        {imageUri ? <Image key={revision} source={{ uri: imageUri }} style={{ width: '100%', height: '100%' }} resizeMode="stretch" /> : <Image source={img.roseViolet} style={{ width: '100%', height: '100%' }} resizeMode="contain" />}
        {!stencil ? <Text style={{ position: 'absolute', bottom: 12, backgroundColor: '#222', color: '#fff', padding: 8, borderRadius: 8 }}>Create a stencil before editing</Text> : null}
      </View>
      <View style={{ padding: 16, paddingBottom: Math.max(insets.bottom, 16), gap: 12 }}>
        <Text style={{ ...font(700, 15), color: c.text }}>{['Paint lines', 'Erase lines', 'Adjust curves', 'Paint to lighten shading', 'Paint to deepen shading', 'Fill areas'][tool]}</Text>
        {tool === 2 ? <View style={{ gap: 5 }}><Text style={{ ...font(600, 13), color: c.muted }}>Curve adjustment</Text><Slider value={curveValue} minimumValue={0} maximumValue={100} step={1} onValueChange={v => { setCurveValue(v); applyCurves(v - 50); }} /></View> : (
          <View style={{ flexDirection: 'row', gap: 18 }}>
            <View style={{ flex: 1, gap: 4 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ ...font(600, 13), color: c.muted }}>Brush size</Text><Text style={{ ...font(700, 14), color: c.primaryLight }}>{size}</Text></View><Slider value={size} minimumValue={2} maximumValue={60} step={1} onValueChange={setSize} /></View>
            <View style={{ flex: 1, gap: 4 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ ...font(600, 13), color: c.muted }}>Strength</Text><Text style={{ ...font(700, 14), color: c.primaryLight }}>{op}%</Text></View><Slider value={op} minimumValue={5} maximumValue={100} step={1} onValueChange={setOp} /></View>
          </View>
        )}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>{TOOLS.map(([i, l], k) => <ToolButton key={l} icon={i} label={l} active={tool === k} onPress={() => {
          if (k === 2 && covRef.current) {
            curveBaseRef.current = clone(covRef.current);
            undoRef.current.push(clone(covRef.current)); redoRef.current = [];
            setUndoCount(undoRef.current.length); setRedoCount(0); setCurveValue(50);
          } else curveBaseRef.current = null;
          setTool(k);
        }} />)}</ScrollView>
      </View>
    </SafeAreaView>
  );
}
