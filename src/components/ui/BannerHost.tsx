import React, { useEffect } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, type } from '../../theme/tokens';

export function BannerHost() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const banners = useAppStore((s) => s.banners);
  const dismissBanner = useAppStore((s) => s.dismissBanner);
  const opacity = React.useRef(new Animated.Value(0)).current;
  const banner = banners[0];

  useEffect(() => {
    if (banner) {
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
      const t = setTimeout(() => {
        Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
          dismissBanner(banner.id);
        });
      }, 3500);
      return () => clearTimeout(t);
    }
  }, [banner?.id]);

  if (!banner) return null;

  return (
    <Animated.View
      style={[
        styles.wrap,
        { top: insets.top + 8, backgroundColor: colors.card, borderColor: colors.border, opacity },
      ]}
    >
      <Pressable onPress={() => dismissBanner(banner.id)} style={styles.press}>
        <Text style={[styles.title, { color: colors.text }]}>{banner.title}</Text>
        {banner.body ? <Text style={[styles.body, { color: colors.textMuted }]}>{banner.body}</Text> : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
    zIndex: 50,
  },
  press: { width: '100%' },
  title: { ...type.body, fontWeight: '700' },
  body: { ...type.caption, marginTop: 2 },
});
