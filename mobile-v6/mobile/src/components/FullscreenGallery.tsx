import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ListingImage } from '@/domain/listing.contract';
import { interpolate } from '@/i18n';

import { imageSource } from '../demo/images';
import { useLocale } from '../i18n/locale';
import { colors } from '../theme';

const ZOOM = 2.5;
const DOUBLE_TAP_MS = 280;

/**
 * One page of the gallery.
 *
 * Zoom works the same way on iOS, Android and web: a double tap (or the zoom
 * button) renders the photo 2.5× larger inside a two-axis scroll area, so it
 * can be panned with one finger. On iOS the page is additionally a zooming
 * scroll view, which gives native pinch-to-zoom up to 4×.
 */
function ZoomablePhoto({
  image,
  zoomed,
  onToggleZoom,
  width,
  height,
  label,
}: {
  image: ListingImage;
  zoomed: boolean;
  onToggleZoom: () => void;
  width: number;
  height: number;
  label: string;
}) {
  const lastTap = useRef(0);

  const onPress = () => {
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      onToggleZoom();
    } else {
      lastTap.current = now;
    }
  };

  const scale = zoomed ? ZOOM : 1;

  // A zoomed photo opens on its centre, not on its top-left corner.
  const vertical = useRef<ComponentRef<typeof ScrollView>>(null);
  const horizontal = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      vertical.current?.scrollTo({ y: zoomed ? (height * (ZOOM - 1)) / 2 : 0, animated: false });
      horizontal.current?.scrollTo({ x: zoomed ? (width * (ZOOM - 1)) / 2 : 0, animated: false });
    });
    return () => cancelAnimationFrame(frame);
  }, [zoomed, width, height]);

  return (
    <ScrollView
      ref={vertical}
      style={{ width, height }}
      contentContainerStyle={styles.center}
      maximumZoomScale={Platform.OS === 'ios' && !zoomed ? 4 : 1}
      minimumZoomScale={1}
      scrollEnabled={zoomed}
      bouncesZoom
      showsVerticalScrollIndicator={false}
    >
      <ScrollView
        ref={horizontal}
        horizontal
        scrollEnabled={zoomed}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.center}
      >
        <Pressable onPress={onPress} accessibilityLabel={label}>
          <Image
            testID="gallery-photo"
            source={imageSource(image.public_url)}
            resizeMode="contain"
            style={{ width: width * scale, height: height * scale }}
          />
        </Pressable>
      </ScrollView>
    </ScrollView>
  );
}

export function FullscreenGallery({
  images,
  title,
  initialIndex,
  visible,
  onClose,
}: {
  images: readonly ListingImage[];
  title: string;
  initialIndex: number;
  visible: boolean;
  onClose: () => void;
}) {
  const { dict, m } = useLocale();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);
  const list = useRef<ComponentRef<typeof FlatList<ListingImage>>>(null);

  useEffect(() => {
    if (visible) {
      setIndex(initialIndex);
      setZoomed(false);
    }
  }, [visible, initialIndex]);

  const onScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const next = Math.round(event.nativeEvent.contentOffset.x / Math.max(width, 1));
      setIndex(Math.min(Math.max(next, 0), images.length - 1));
    },
    [width, images.length]
  );

  const go = (delta: number) => {
    const next = Math.min(Math.max(index + delta, 0), images.length - 1);
    setZoomed(false);
    setIndex(next);
    list.current?.scrollToOffset({ offset: next * width, animated: true });
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <StatusBar hidden />
      <View testID="gallery" style={styles.root}>
        <FlatList
          ref={list}
          data={images}
          keyExtractor={(image) => image.id}
          horizontal
          pagingEnabled
          scrollEnabled={!zoomed}
          initialScrollIndex={initialIndex}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          extraData={`${zoomed}-${index}-${width}`}
          renderItem={({ item, index: i }) => (
            <ZoomablePhoto
              image={item}
              zoomed={zoomed && i === index}
              onToggleZoom={() => setZoomed((value) => !value)}
              width={width}
              height={height}
              label={interpolate(dict.listing.imageAlt, { title, index: i + 1 })}
            />
          )}
        />

        <View style={[styles.top, { top: Math.max(insets.top, 20) + 8 }]} pointerEvents="box-none">
          <Text testID="gallery-counter" style={styles.counter}>
            {interpolate(m.photoCounter, { index: index + 1, total: images.length })}
          </Text>
          <Pressable
            testID="gallery-close"
            accessibilityRole="button"
            accessibilityLabel={dict.common.close}
            onPress={onClose}
            style={styles.round}
          >
            <Text style={styles.roundText}>✕</Text>
          </Pressable>
        </View>

        <View style={[styles.bottom, { bottom: Math.max(insets.bottom, 20) + 8 }]} pointerEvents="box-none">
          <Pressable
            testID="gallery-prev"
            accessibilityRole="button"
            accessibilityLabel={dict.listing.previousImage}
            onPress={() => go(-1)}
            disabled={index === 0}
            style={[styles.round, index === 0 && styles.disabled]}
          >
            <Text style={styles.roundText}>‹</Text>
          </Pressable>
          <Pressable
            testID="gallery-zoom"
            accessibilityRole="button"
            accessibilityLabel={zoomed ? m.zoomOut : m.zoomIn}
            onPress={() => setZoomed((value) => !value)}
            style={styles.pill}
          >
            <Text style={styles.pillText}>{zoomed ? `${m.zoomOut} · 1×` : `${m.zoomIn} · ${ZOOM}×`}</Text>
          </Pressable>
          <Pressable
            testID="gallery-next"
            accessibilityRole="button"
            accessibilityLabel={dict.listing.nextImage}
            onPress={() => go(1)}
            disabled={index === images.length - 1}
            style={[styles.round, index === images.length - 1 && styles.disabled]}
          >
            <Text style={styles.roundText}>›</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  top: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bottom: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  counter: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    overflow: 'hidden',
  },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: colors.lineStrong,
  },
  roundText: { color: '#ffffff', fontSize: 22, fontWeight: '700' },
  disabled: { opacity: 0.35 },
  pill: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: 22,
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: colors.lineStrong,
  },
  pillText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
});
