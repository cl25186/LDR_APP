import React, { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { PrimaryButton } from '../../components/ui/Buttons';
import { TextField } from '../../components/ui/TextField';
import { Avatar } from '../../components/ui/Avatar';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, type } from '../../theme/tokens';

type Step = 'profile' | 'search' | 'request' | 'connected';

export function OnboardingScreen() {
  const { colors } = useTheme();
  const [step, setStep] = useState<Step>('profile');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarUri, setAvatarUri] = useState<string>();
  const [query, setQuery] = useState('');

  const demoUsers = useAppStore((s) => s.demoUsers);
  const profiles = useAppStore((s) => s.profiles);
  const connections = useAppStore((s) => s.connections);
  const createMainProfile = useAppStore((s) => s.createMainProfile);
  const sendConnectionRequest = useAppStore((s) => s.sendConnectionRequest);
  const acceptConnectionRequest = useAppStore((s) => s.acceptConnectionRequest);
  const finishOnboarding = useAppStore((s) => s.finishOnboarding);

  const partnerProfile = profiles.find((p) => p.id === 'partner');
  const connection = connections[0];

  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow photo access to set a profile picture.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!result.canceled) setAvatarUri(result.assets[0].uri);
  };

  const saveProfile = () => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert('Almost there', 'Add your name and phone number to continue.');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    createMainProfile(name.trim(), phone.trim(), avatarUri);
    setStep('search');
  };

  const results = demoUsers.filter(
    (d) =>
      d.name.toLowerCase().includes(query.trim().toLowerCase()) ||
      d.phone.replace(/[^0-9]/g, '').includes(query.replace(/[^0-9]/g, '')),
  );

  const sendRequest = (demo: (typeof demoUsers)[number]) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    sendConnectionRequest(demo);
    setStep('request');
  };

  if (step === 'profile') {
    return (
      <Screen scroll>
        <View style={styles.hero}>
          <Text style={[styles.bigEmoji, { color: colors.rose }]}>💞</Text>
          <Text style={[styles.title, { color: colors.text }]}>Welcome to Tether</Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>
            A private little world for the two of you — no accounts, no cloud, just us.
          </Text>
        </View>

        <SectionHeader title="Your profile" />
        <Pressable onPress={pickPhoto} style={styles.avatarRow}>
          <Avatar name={name || 'You'} size={64} />
          <Text style={[styles.avatarHint, { color: colors.roseDeep }]}>Tap to add a photo</Text>
        </Pressable>
        {avatarUri ? <Image source={{ uri: avatarUri }} style={styles.preview} /> : null}

        <TextField placeholder="Your name" value={name} onChangeText={setName} />
        <TextField placeholder="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <PrimaryButton title="Continue" onPress={saveProfile} style={{ marginTop: spacing.md }} />
      </Screen>
    );
  }

  if (step === 'search') {
    return (
      <Screen scroll>
        <SectionHeader title="Find your partner" />
        <TextField placeholder="Search by name or phone number" value={query} onChangeText={setQuery} autoCapitalize="none" />
        {query.trim() ? (
          results.map((d) => (
            <Card key={d.id} onPress={() => sendRequest(d)}>
              <View style={styles.resultRow}>
                <Avatar name={d.name} size={44} />
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text style={[styles.name, { color: colors.text }]}>{d.name}</Text>
                  <Text style={[styles.sub, { color: colors.textMuted }]}>
                    {d.city} · {d.phone}
                  </Text>
                </View>
                <Ionicons name="paper-plane" size={20} color={colors.rose} />
              </View>
            </Card>
          ))
        ) : (
          <Text style={[styles.sub, { color: colors.textMuted, marginTop: spacing.lg }]}>
            Type a name or number to search the local demo directory. Try “Maya”.
          </Text>
        )}
      </Screen>
    );
  }

  if (step === 'request') {
    return (
      <Screen scroll>
        <View style={styles.hero}>
          <Text style={styles.bigEmoji}>💌</Text>
          <Text style={[styles.title, { color: colors.text }]}>Request sent</Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>
            Waiting for {partnerProfile?.name ?? 'your partner'} to accept. In this demo, switch to their side
            to accept the request.
          </Text>
        </View>
        <PrimaryButton
          title={`Switch to ${partnerProfile?.name ?? 'Partner'} and accept`}
          onPress={() => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            acceptConnectionRequest();
            setStep('connected');
          }}
        />
      </Screen>
    );
  }

  const isConnected = connection?.status === 'accepted';
  return (
    <Screen scroll>
      <View style={styles.hero}>
        <Text style={styles.bigEmoji}>{isConnected ? '💞' : '⏳'}</Text>
        <Text style={[styles.title, { color: colors.text }]}>{isConnected ? "You're connected!" : 'Connecting…'}</Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          {isConnected
            ? `You and ${partnerProfile?.name ?? 'your partner'} are linked on this device. Every feature is ready to explore.`
            : 'Accept the request on the partner side to continue.'}
        </Text>
      </View>
      <PrimaryButton
        title="Enter Tether"
        onPress={() => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          finishOnboarding();
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', marginTop: spacing.xl, marginBottom: spacing.xl },
  bigEmoji: { fontSize: 56 },
  title: { ...type.display, marginTop: spacing.md, textAlign: 'center' },
  sub: { ...type.body, textAlign: 'center', marginTop: spacing.sm },
  avatarRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg, gap: spacing.md },
  avatarHint: { ...type.body, fontWeight: '600' },
  preview: { width: 64, height: 64, borderRadius: radius.pill, marginBottom: spacing.lg },
  resultRow: { flexDirection: 'row', alignItems: 'center' },
  name: { ...type.heading },
});
