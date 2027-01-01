import type { ImageSourcePropType } from 'react-native';

/** Bundled stand-ins for Storage objects. Generated drawings, not product photos. */
const SOURCES: Readonly<Record<string, ImageSourcePropType>> = {
  'demo://tire': require('../../assets/demo/type0.jpg'),
  'demo://rim': require('../../assets/demo/type1.jpg'),
  'demo://wheel': require('../../assets/demo/type2.jpg'),
  'demo://detail': require('../../assets/demo/type3.jpg'),
  'demo://set': require('../../assets/demo/set.jpg'),
  'demo://tread': require('../../assets/demo/tread.jpg'),
  'demo://sidewall': require('../../assets/demo/sidewall.jpg'),
  'demo://dot': require('../../assets/demo/dot.jpg'),
  'demo://stack': require('../../assets/demo/stack.jpg'),
};

/** Resolves a listing image URL: a bundled demo asset, or a remote URL as is. */
export function imageSource(publicUrl: string): ImageSourcePropType {
  return SOURCES[publicUrl] ?? { uri: publicUrl };
}
