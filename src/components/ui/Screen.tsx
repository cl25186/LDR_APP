import React from 'react';
import { Platform, ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/useTheme';
import { spacing } from '../../theme/tokens';

interface Props {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  style?: ViewStyle;
  maxWidth?: number;
}

export function Screen({ children, scroll = false, padded = true, style, maxWidth = 960 }: Props) {
  const { colors } = useTheme();
  const content = (
    <View
      style={[
        styles.inner,
        padded && { paddingHorizontal: spacing.lg },
        Platform.OS === 'web' && { width: '100%', maxWidth, alignSelf: 'center' },
        style,
      ]}
    >
      {children}
    </View>
  );
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={Platform.OS === 'web' ? [] : ['top', 'left', 'right']}>
      {scroll ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: spacing.xxl }}>
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  inner: { flex: 1, paddingTop: spacing.md },
});
