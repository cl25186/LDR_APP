import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  NavigationContainer,
  DarkTheme,
  DefaultTheme,
  Theme,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { useTheme } from '../theme/useTheme';
import { radius, spacing, type } from '../theme/tokens';
import { ViewingAsToggle } from '../components/ui/ViewingAsToggle';
import { BannerHost } from '../components/ui/BannerHost';
import { HomeScreen } from '../features/home/HomeScreen';
import { WallScreen } from '../features/wall/WallScreen';
import { MapScreen } from '../features/map/MapScreen';
import { PlanScreen } from '../features/plan/PlanScreen';
import { UsScreen } from '../features/us/UsScreen';
import { OnboardingScreen } from '../features/onboarding/OnboardingScreen';

const Stack = createNativeStackNavigator();

const NAV_ITEMS: { name: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { name: 'Home', icon: 'home' },
  { name: 'Wall', icon: 'chatbubble-ellipses' },
  { name: 'Map', icon: 'map' },
  { name: 'Plan', icon: 'calendar' },
  { name: 'Us', icon: 'heart' },
];

function Sidebar({ active, onSelect }: { active: string; onSelect: (name: string) => void }) {
  const { colors } = useTheme();
  const profiles = useAppStore((s) => s.profiles);
  const me = profiles.find((p) => p.id === 'me');
  const partner = profiles.find((p) => p.id === 'partner');

  return (
    <View style={[styles.sidebar, { backgroundColor: colors.card, borderRightColor: colors.border }]}>
      <View style={styles.logoRow}>
        <View style={[styles.logoMark, { backgroundColor: colors.rose }]}>
          <Ionicons name="heart" size={16} color="#FFFFFF" />
        </View>
        <Text style={[styles.logoText, { color: colors.text }]}>closer.</Text>
      </View>

      <Text style={[styles.overline, { color: colors.textMuted }]}>Your space</Text>
      <View style={styles.navList}>
        {NAV_ITEMS.map((item) => {
          const isActive = active === item.name;
          return (
            <Pressable
              key={item.name}
              onPress={() => onSelect(item.name)}
              style={[styles.navItem, { backgroundColor: isActive ? colors.blush : 'transparent' }]}
            >
              <Ionicons name={item.icon} size={18} color={isActive ? colors.roseDeep : colors.textMuted} />
              <Text style={[styles.navLabel, { color: isActive ? colors.text : colors.textMuted }]}>{item.name}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.sidebarFooter}>
        <View style={[styles.coupleCard, { borderColor: colors.border }]}>
          <View style={styles.coupleAvatars}>
            <View style={[styles.miniAvatar, { backgroundColor: colors.rose }]}>
              <Text style={styles.miniAvatarText}>{me?.name?.[0] ?? 'A'}</Text>
            </View>
            <View style={[styles.miniAvatar, { backgroundColor: colors.asleep, marginLeft: -8 }]}>
              <Text style={styles.miniAvatarText}>{partner?.name?.[0] ?? 'M'}</Text>
            </View>
          </View>
          <View style={{ marginLeft: spacing.sm }}>
            <Text style={[styles.coupleName, { color: colors.text }]}>
              {me?.name ?? 'Alex'} & {partner?.name ?? 'Maya'}
            </Text>
            <Text style={[styles.coupleSub, { color: colors.textMuted }]}>Local demo</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function TopBar() {
  const { colors } = useTheme();
  return (
    <View style={[styles.topbar, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
      <View style={styles.lockRow}>
        <Ionicons name="lock-closed" size={13} color={colors.textMuted} />
        <Text style={[styles.lockText, { color: colors.textMuted }]}>A space for just the two of you.</Text>
      </View>
      <ViewingAsToggle />
    </View>
  );
}

function DesktopShell({ active, onSelect }: { active: string; onSelect: (name: string) => void }) {
  const { colors } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <Sidebar active={active} onSelect={onSelect} />
      <View style={styles.main}>
        <TopBar />
        <View style={{ flex: 1 }}>
          <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Wall" component={WallScreen} />
            <Stack.Screen name="Map" component={MapScreen} />
            <Stack.Screen name="Plan" component={PlanScreen} />
            <Stack.Screen name="Us" component={UsScreen} />
          </Stack.Navigator>
        </View>
      </View>
      <BannerHost />
    </View>
  );
}

export function RootNavigator() {
  const { colors, isDark } = useTheme();
  const hydrated = useAppStore((s) => s.hydrated);
  const onboarded = useAppStore((s) => s.onboarded);
  const navigationRef = React.useMemo(() => createNavigationContainerRef(), []);
  const [active, setActive] = React.useState('Home');

  const navTheme: Theme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.background,
      card: colors.card,
      text: colors.text,
      primary: colors.rose,
      border: colors.border,
    },
  };

  if (!hydrated) {
    return (
      <View style={[styles.splash, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.rose} />
      </View>
    );
  }

  if (!onboarded) {
    return (
      <NavigationContainer theme={navTheme}>
        <OnboardingScreen />
      </NavigationContainer>
    );
  }

  return (
    <NavigationContainer
      theme={navTheme}
      ref={navigationRef}
      onStateChange={(state) => {
        if (state) setActive(state.routes[state.index]?.name ?? 'Home');
      }}
    >
      <DesktopShell
        active={active}
        onSelect={(name) => {
          if (navigationRef.isReady()) navigationRef.navigate(name as never);
        }}
      />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row' },
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sidebar: { width: 232, borderRightWidth: 1, paddingHorizontal: spacing.lg, paddingVertical: spacing.xl },
  logoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.xl },
  logoMark: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  logoText: { ...type.title, marginLeft: spacing.sm, fontFamily: 'Georgia, "Times New Roman", serif' },
  overline: { ...type.overline, marginBottom: spacing.sm },
  navList: { gap: 4 },
  navItem: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.md, gap: spacing.md },
  navLabel: { ...type.body, fontWeight: '600' },
  sidebarFooter: { marginTop: 'auto' },
  coupleCard: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.md, padding: spacing.md },
  coupleAvatars: { flexDirection: 'row' },
  miniAvatar: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  miniAvatarText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  coupleName: { ...type.caption, fontWeight: '700' },
  coupleSub: { ...type.caption, fontSize: 10 },
  main: { flex: 1 },
  topbar: { height: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, paddingHorizontal: spacing.xl },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  lockText: { ...type.caption },
});
