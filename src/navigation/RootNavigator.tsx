import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer, DarkTheme, DefaultTheme, Theme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { useTheme } from '../theme/useTheme';
import { HomeScreen } from '../features/home/HomeScreen';
import { WallScreen } from '../features/wall/WallScreen';
import { MapScreen } from '../features/map/MapScreen';
import { PlanScreen } from '../features/plan/PlanScreen';
import { UsScreen } from '../features/us/UsScreen';
import { OnboardingScreen } from '../features/onboarding/OnboardingScreen';
import { BannerHost } from '../components/ui/BannerHost';

const Tab = createBottomTabNavigator();

function MainTabs() {
  const { colors, isDark } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.rose,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
        },
        tabBarIcon: ({ color, size }) => {
          const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
            Home: 'heart',
            Wall: 'chatbubble-ellipses',
            Map: 'map',
            Plan: 'calendar',
            Us: 'people',
          };
          return <Ionicons name={icons[route.name] ?? 'heart'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Wall" component={WallScreen} />
      <Tab.Screen name="Map" component={MapScreen} />
      <Tab.Screen name="Plan" component={PlanScreen} />
      <Tab.Screen name="Us" component={UsScreen} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { colors, isDark } = useTheme();
  const hydrated = useAppStore((s) => s.hydrated);
  const onboarded = useAppStore((s) => s.onboarded);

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

  return (
    <NavigationContainer theme={navTheme}>
      {onboarded ? <MainTabs /> : <OnboardingScreen />}
      <BannerHost />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
