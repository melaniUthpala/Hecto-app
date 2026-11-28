import React from 'react';
import { Text } from 'react-native';
import { router } from 'expo-router';
import { Sheet, Button, Body } from '../src/components';
import { c, font } from '../src/theme';

export default function Consent() {
  return (
    <Sheet title="Photo Try On" icon="shield" footer={<><Button label="Continue to Photo Try On" onPress={() => router.replace('/tryon-photo')} /><Button label="Not now" variant="ghost" size="medium" onPress={() => router.back()} /></>}>
      <Text style={{ ...font(500, 16, 1.5), color: c.text }}>Choose a photo and position your stencil manually to preview the placement.</Text>
      <Body>Photos are processed on your device for stencil and placement previews. Hecto does not upload them to an AI service in this build. When you choose to export or print, the file is passed to the Android app or service you select.</Body>
      <Text style={{ ...font(600, 14), color: c.primaryLight }}>You can leave this screen without using credits.</Text>
    </Sheet>
  );
}
