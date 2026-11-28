import React from 'react';
import { Text, View } from 'react-native';
import { Screen, H2, IconButton, TipCard, Body } from '../src/components';
import { c, font } from '../src/theme';

export default function Support() {
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><IconButton icon="chev_l" label="Back" /><H2>Help and support</H2></View>
      <Body>Quick answers for the current on-device Hecto build.</Body>
      <TipCard icon="image" title="Create a clean stencil" body="Choose a clear, well-lit reference photo with the subject separated from the background. Try Linework for outlines, Shading for tonal areas, or Crosshatch for engraved-style detail." />
      <TipCard icon="brush" title="Retouch and save" body="Open your stencil, choose Brush, Eraser, Lighten, Darken or Fill, then paint directly on the image. Use Undo and Redo before tapping Save edits." />
      <TipCard icon="sun" title="Brightness and contrast" body="Open Skin Overlay and choose Bright, Contrast or Curves. These controls process the actual reference photo. Wait until the processing label disappears, then save your changes." />
      <TipCard icon="camera" title="Export a Try On image" body="Choose a body photo, drag the stencil into place, adjust size and opacity, then tap Export Try On PNG to create a flattened image." />
      <TipCard icon="print" title="Print at the right size" body="Choose a printer type, set the design width in centimetres, choose the number of copies and use mirror mode for thermal transfer paper. Android opens the system print service." />
      <View style={{ padding: 14, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, gap: 5 }}>
        <Text style={{ ...font(700, 14), color: c.text }}>Need more help?</Text>
        <Text style={{ ...font(500, 13), color: c.muted, lineHeight: 19 }}>This build does not have a support account or contact address configured. Contact the app developer through the channel where you received Hecto.</Text>
      </View>
    </Screen>
  );
}
