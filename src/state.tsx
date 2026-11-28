import React, { createContext, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Coverage, renderStencilUri } from './stencil/pipeline';
import { encodeBase64, decodeBase64 } from './stencil/base64';
import { c } from './theme';

export type Style = 'Linework' | 'Shading' | 'Crosshatch';
export type Stencil = { id: string; photoUri: string; style: Style; color: string; cov: Coverage; uri: string; createdAt: number };
type S = {
  credits: number; setCredits: (n: number) => void;
  style: Style; setStyle: (s: Style) => void;
  photoUri: string | null; setPhotoUri: (u: string | null) => void;
  lineColor: string; setLineColor: (c: string) => void; printer: 'Thermal' | 'Inkjet' | 'Digital'; setPrinter: (p: 'Thermal' | 'Inkjet' | 'Digital') => void;
  stencil: Stencil | null; history: Stencil[];
  addStencil: (s: Stencil) => void; updateStencil: (s: Stencil) => void; openStencil: (id: string) => void; removeStencil: (id: string) => void; recolor: (color: string) => void;
};
type StoredStencil = Omit<Stencil, 'cov' | 'uri'> & { cov: { w: number; h: number; data: string } };
type StoredState = { credits: number; style: Style; photoUri: string | null; lineColor: string; printer: 'Thermal' | 'Inkjet' | 'Digital'; currentId: string | null; history: StoredStencil[] };
const STORAGE_KEY = 'hecto.app.state.v2';
const Ctx = createContext<S>(null as any);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [credits, setCredits] = useState(59);
  const [style, setStyle] = useState<Style>('Crosshatch');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [lineColor, setLineColor] = useState('#7E22CE');
  const [printer, setPrinter] = useState<'Thermal' | 'Inkjet' | 'Digital'>('Thermal');
  const [stencil, setStencil] = useState<Stencil | null>(null);
  const [history, setHistory] = useState<Stencil[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!raw || !active) return;
        const saved = JSON.parse(raw) as StoredState;
        if (typeof saved.credits === 'number') setCredits(Math.max(0, saved.credits));
        if (saved.style) setStyle(saved.style);
        if (typeof saved.photoUri === 'string') setPhotoUri(saved.photoUri);
        if (saved.lineColor) setLineColor(saved.lineColor);
        if (saved.printer) setPrinter(saved.printer);
        const restored: Stencil[] = (saved.history ?? []).map((item) => {
          const cov: Coverage = { w: item.cov.w, h: item.cov.h, data: decodeBase64(item.cov.data) };
          return { ...item, cov, uri: renderStencilUri(cov, item.color) };
        });
        setHistory(restored);
        setStencil(restored.find((item) => item.id === saved.currentId) ?? restored[0] ?? null);
      } catch (error) {
        console.warn('Could not restore Hecto data:', error);
      } finally {
        if (active) setHydrated(true);
      }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const saved: StoredState = {
      credits, style, photoUri, lineColor, printer, currentId: stencil?.id ?? null,
      history: history.slice(0, 5).map((item) => ({
        id: item.id, photoUri: item.photoUri, style: item.style, color: item.color, createdAt: item.createdAt,
        cov: { w: item.cov.w, h: item.cov.h, data: encodeBase64(item.cov.data) },
      })),
    };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(saved)).catch((error) => console.warn('Could not save Hecto data:', error));
  }, [hydrated, credits, style, photoUri, lineColor, printer, stencil, history]);

  const addStencil = (s: Stencil) => {
    setStencil(s); setPhotoUri(s.photoUri);
    setHistory((h) => [s, ...h.filter((item) => item.id !== s.id)].slice(0, 5));
  };
  const updateStencil = (next: Stencil) => {
    setStencil(next); setPhotoUri(next.photoUri);
    setHistory((h) => h.map((x) => x.id === next.id ? next : x));
  };
  const openStencil = (id: string) => {
    const found = history.find((item) => item.id === id);
    if (found) { setStencil(found); setPhotoUri(found.photoUri); }
  };
  const removeStencil = (id: string) => {
    const remaining = history.filter((x) => x.id !== id);
    setHistory(remaining);
    if (stencil?.id === id) {
      const next = remaining[0] ?? null;
      setStencil(next);
      setPhotoUri(next?.photoUri ?? null);
    }
  };
  const recolor = (color: string) => {
    setLineColor(color);
    if (!stencil) return;
    const next = { ...stencil, color, uri: renderStencilUri(stencil.cov, color) };
    setStencil(next);
    setHistory((h) => h.map((x) => (x.id === next.id ? next : x)));
  };
  if (!hydrated) {
    return <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator size="large" color={c.primaryLight} /></View>;
  }
  return <Ctx.Provider value={{ credits, setCredits, style, setStyle, photoUri, setPhotoUri, lineColor, setLineColor, printer, setPrinter, stencil, history, addStencil, updateStencil, openStencil, removeStencil, recolor }}>{children}</Ctx.Provider>;
}
