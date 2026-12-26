import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
} from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../../components/ui/Card';
import { PrimaryButton, GhostButton } from '../../components/ui/Buttons';
import { EmptyState } from '../../components/ui/EmptyState';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, type } from '../../theme/tokens';
import { VoiceNote } from '../../domain/models';
import { durationMsToLabel } from '../../services/time';

interface Props {
  visible: boolean;
  onClose: () => void;
}

/** Thin wrapper around the shared modal shell pattern used by the Us hub. */
function ModalShell({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    // Local import of Modal via require keeps this file free of a circular UI dependency.
    <RNModal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={colors.text} />
            </Pressable>
          </View>
          {children}
        </View>
      </View>
    </RNModal>
  );
}

import { Modal as RNModal } from 'react-native';

export function VoiceNotesModal({ visible, onClose }: Props) {
  const { colors } = useTheme();
  const notes = useAppStore((s) => s.voiceNotes);
  const profiles = useAppStore((s) => s.profiles);
  const addVoiceNote = useAppStore((s) => s.addVoiceNote);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording, setRecording] = useState(false);

  const startRecording = async () => {
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) return;
    try {
      await recorder.prepareToRecordAsync();
      recorder.record();
      setRecording(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {
      setRecording(false);
    }
  };

  const stopRecording = async () => {
    try {
      await recorder.stop();
      if (recorder.uri) {
        addVoiceNote(recorder.uri, Math.max(1000, Math.round(recorder.currentTime * 1000)));
      }
    } finally {
      setRecording(false);
    }
  };

  return (
    <ModalShell visible={visible} onClose={onClose} title="Voice notes">
      <Card>
        <Text style={[styles.title, { color: colors.text }]}>
          {recording ? 'Recording…' : 'Record a little hello'}
        </Text>
        {recording ? (
          <PrimaryButton title="Stop & send" onPress={stopRecording} style={{ marginTop: spacing.md }} />
        ) : (
          <PrimaryButton title="🎙️ Start recording" onPress={startRecording} style={{ marginTop: spacing.md }} />
        )}
      </Card>

      {notes.length === 0 ? (
        <EmptyState emoji="🎙️" title="No voice notes yet" body="Record your first hello." />
      ) : (
        notes.map((n) => <NoteRow key={n.id} note={n} authorName={profiles.find((p) => p.id === n.authorId)?.name ?? 'Someone'} />)
      )}
      <GhostButton title="Close" onPress={onClose} style={{ marginTop: spacing.md }} />
    </ModalShell>
  );
}

function NoteRow({ note, authorName }: { note: VoiceNote; authorName: string }) {
  const { colors } = useTheme();
  const player = useAudioPlayer(note.uri);
  const status = useAudioPlayerStatus(player);

  const toggle = () => {
    if (status.playing) {
      player.pause();
    } else {
      player.play();
    }
  };

  return (
    <Card>
      <View style={styles.rowBetween}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]}>{authorName}</Text>
          <Text style={[styles.muted, { color: colors.textMuted }]}>
            {durationMsToLabel(note.durationMs)} · {new Date(note.createdAt).toLocaleDateString()}
          </Text>
        </View>
        <Pressable
          onPress={toggle}
          style={[styles.playBtn, { backgroundColor: colors.rose }]}
        >
          <Ionicons name={status.playing ? 'pause' : 'play'} size={20} color="#FFFFFF" />
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  modal: { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: '85%', padding: spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...type.heading },
  muted: { ...type.caption, marginTop: 2 },
  playBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
