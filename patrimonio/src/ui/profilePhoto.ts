import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/** O maior avatar tem 84 pt; isto cobre telas 3x com folga e mantém o backup leve. */
const SIDE = 384;

/** Escolhe, recorta em quadrado e reduz. Volta como texto para acompanhar o backup e funcionar na web. */
export async function pickProfilePhoto(from: 'camera' | 'galeria'): Promise<string | null> {
  if (from === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new Error('Permita o acesso à câmera nos ajustes do aparelho.');
  }
  const run = from === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const result = await run({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], shape: 'oval', cameraType: ImagePicker.CameraType.front, quality: 0.9 });
  const uri = result.canceled ? null : result.assets[0]?.uri;
  if (!uri) return null;
  try {
    const picked = await ImageManipulator.manipulate(uri, { maxWidth: 2048, maxHeight: 2048 }).renderAsync();
    const side = Math.min(picked.width, picked.height);
    const square = await ImageManipulator.manipulate(picked)
      .crop({ originX: Math.floor((picked.width - side) / 2), originY: Math.floor((picked.height - side) / 2), width: side, height: side })
      .resize({ width: SIDE, height: SIDE })
      .renderAsync();
    const { base64 } = await square.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
    if (!base64) throw new Error();
    return `data:image/jpeg;base64,${base64.replace(/^data:[^,]*,/, '')}`;
  } catch {
    throw new Error('Não foi possível usar esta foto. Tente outra.');
  }
}
