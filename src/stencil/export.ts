import * as FileSystem from 'expo-file-system/legacy';
import { Image } from 'react-native';
import { decodeBase64, encodeBase64 } from './base64';
import { encodePNG } from './png';
import { Coverage } from './engine';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const jpeg = require('jpeg-js');

const getPhotoSize = (uri: string) => new Promise<{ width: number; height: number }>((resolve, reject) => Image.getSize(uri, (width, height) => resolve({ width, height }), reject));

async function resizedJpegBase64(uri: string, size: { width?: number; height?: number }, compress = 0.92): Promise<string> {
  const M: any = require('expo-image-manipulator');
  if (M.ImageManipulator?.manipulate) {
    const context = M.ImageManipulator.manipulate(uri);
    context.resize(size);
    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({ format: M.SaveFormat.JPEG, compress, base64: true });
    if (!saved.base64) throw new Error('Could not prepare the selected photo.');
    return saved.base64;
  }
  const saved = await M.manipulateAsync(uri, [{ resize: size }], { format: M.SaveFormat.JPEG, compress, base64: true });
  if (!saved.base64) throw new Error('Could not prepare the selected photo.');
  return saved.base64;
}

export type PhotoPlacement = {
  canvasWidth: number;
  canvasHeight: number;
  photoWidth: number;
  photoHeight: number;
  left: number;
  top: number;
  overlayWidth: number;
  opacity: number;
  mirror: boolean;
};

/** Decode a photo through Expo's native image pipeline and composite the stencil onto it. */
export async function createTryOnPng(
  photoUri: string,
  coverage: Coverage,
  color: string,
  placement: PhotoPlacement,
): Promise<string> {
  const maxSide = 1600;
  const scale = Math.min(1, maxSide / Math.max(placement.photoWidth, placement.photoHeight));
  const targetWidth = Math.max(1, Math.round(placement.photoWidth * scale));
  const targetHeight = Math.max(1, Math.round(placement.photoHeight * scale));
  const resize = placement.photoWidth >= placement.photoHeight ? { width: targetWidth } : { height: targetHeight };
  const resizedBase64 = await resizedJpegBase64(photoUri, resize, 0.92);
  const decoded = jpeg.decode(decodeBase64(resizedBase64), { useTArray: true, formatAsRGBA: true });
  const rgba: Uint8Array = decoded.data;
  const outWidth: number = decoded.width;
  const outHeight: number = decoded.height;

  // Photo uses resizeMode="contain". Convert the on-screen placement into source-photo pixels.
  const fit = Math.min(placement.canvasWidth / placement.photoWidth, placement.canvasHeight / placement.photoHeight);
  const shownWidth = placement.photoWidth * fit;
  const shownHeight = placement.photoHeight * fit;
  const offsetX = (placement.canvasWidth - shownWidth) / 2;
  const offsetY = (placement.canvasHeight - shownHeight) / 2;
  const imageLeft = ((placement.left - offsetX) / fit) * scale;
  const imageTop = ((placement.top - offsetY) / fit) * scale;
  const imageOverlayWidth = (placement.overlayWidth / fit) * scale;
  const imageOverlayHeight = imageOverlayWidth * coverage.h / coverage.w;
  const inkR = parseInt(color.slice(1, 3), 16) || 0;
  const inkG = parseInt(color.slice(3, 5), 16) || 0;
  const inkB = parseInt(color.slice(5, 7), 16) || 0;
  const alphaScale = Math.max(0, Math.min(1, placement.opacity));

  const x0 = Math.max(0, Math.floor(imageLeft));
  const y0 = Math.max(0, Math.floor(imageTop));
  const x1 = Math.min(outWidth, Math.ceil(imageLeft + imageOverlayWidth));
  const y1 = Math.min(outHeight, Math.ceil(imageTop + imageOverlayHeight));
  for (let y = y0; y < y1; y++) {
    const v = (y + 0.5 - imageTop) / imageOverlayHeight;
    if (v < 0 || v >= 1) continue;
    const sy = Math.min(coverage.h - 1, Math.floor(v * coverage.h));
    for (let x = x0; x < x1; x++) {
      const u = (x + 0.5 - imageLeft) / imageOverlayWidth;
      if (u < 0 || u >= 1) continue;
      const sourceU = placement.mirror ? 1 - u : u;
      const sx = Math.min(coverage.w - 1, Math.floor(sourceU * coverage.w));
      const alpha = (coverage.data[sy * coverage.w + sx] / 255) * alphaScale;
      if (alpha <= 0.002) continue;
      const p = (y * outWidth + x) * 4;
      rgba[p] = Math.round(rgba[p] * (1 - alpha) + inkR * alpha);
      rgba[p + 1] = Math.round(rgba[p + 1] * (1 - alpha) + inkG * alpha);
      rgba[p + 2] = Math.round(rgba[p + 2] * (1 - alpha) + inkB * alpha);
      rgba[p + 3] = 255;
    }
  }

  const pngBase64 = encodeBase64(encodePNG(rgba, outWidth, outHeight));
  const root = FileSystem.cacheDirectory;
  if (!root) throw new Error('The device cache directory is unavailable.');
  const uri = `${root}hecto-tryon-${Date.now()}.png`;
  await FileSystem.writeAsStringAsync(uri, pngBase64, { encoding: FileSystem.EncodingType.Base64 });
  return uri;
}

export async function writeStencilPng(dataUri: string): Promise<string> {
  const match = dataUri.match(/^data:image\/png;base64,(.+)$/);
  if (!match) throw new Error('The stencil image is not a valid PNG.');
  const root = FileSystem.cacheDirectory;
  if (!root) throw new Error('The device cache directory is unavailable.');
  const uri = `${root}hecto-stencil-${Date.now()}.png`;
  await FileSystem.writeAsStringAsync(uri, match[1], { encoding: FileSystem.EncodingType.Base64 });
  return uri;
}

/** Apply real RGB brightness/contrast/gamma changes to a source photo and persist the result. */
export async function adjustPhotoPng(
  photoUri: string,
  brightness: number,
  contrast: number,
  curves: number,
): Promise<string> {
  const dimensions = await getPhotoSize(photoUri);
  const scale = Math.min(1, 1600 / Math.max(dimensions.width, dimensions.height));
  const resize = dimensions.width >= dimensions.height
    ? { width: Math.max(1, Math.round(dimensions.width * scale)) }
    : { height: Math.max(1, Math.round(dimensions.height * scale)) };
  const preparedBase64 = await resizedJpegBase64(photoUri, resize, 0.9);
  const decoded = jpeg.decode(decodeBase64(preparedBase64), { useTArray: true, formatAsRGBA: true });
  const rgba: Uint8Array = decoded.data;
  const factor = Math.max(0.1, (contrast + 100) / 100);
  const offset = brightness * 2.0;
  const gamma = Math.max(0.25, 1 + curves / 100);
  for (let i = 0; i < rgba.length; i += 4) {
    for (let channel = 0; channel < 3; channel++) {
      const adjusted = Math.max(0, Math.min(255, (rgba[i + channel] - 128) * factor + 128 + offset));
      rgba[i + channel] = Math.max(0, Math.min(255, Math.round(255 * Math.pow(adjusted / 255, gamma))));
    }
    rgba[i + 3] = 255;
  }
  const pngBase64 = encodeBase64(encodePNG(rgba, decoded.width, decoded.height));
  const root = FileSystem.documentDirectory || FileSystem.cacheDirectory;
  if (!root) throw new Error('The device storage directory is unavailable.');
  const uri = `${root}hecto-photo-adjusted-${Date.now()}.png`;
  await FileSystem.writeAsStringAsync(uri, pngBase64, { encoding: FileSystem.EncodingType.Base64 });
  return uri;
}
