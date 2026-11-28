import * as FileSystem from 'expo-file-system/legacy';

/** Move picker cache images into the app's document directory so they survive cache cleanup. */
export async function persistPickedImage(uri: string, prefix = 'hecto-photo'): Promise<string> {
  const root = FileSystem.documentDirectory;
  if (!root || uri.startsWith(root)) return uri;
  const extension = (uri.split('?')[0].split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const destination = `${root}${prefix}-${Date.now()}.${extension}`;
  await FileSystem.copyAsync({ from: uri, to: destination });
  return destination;
}
