import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { PAWFECT_THEME, PET_SOUNDBOARD_PRESETS } from '@pawfect/shared';

function playWebToneIfSupported(frequencyHz: number) {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = frequencyHz === 432 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(frequencyHz, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (frequencyHz === 432 ? 1.5 : 0.35));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (frequencyHz === 432 ? 1.5 : 0.35));
  } catch {
    // ignore audio autoplay restriction
  }
}

export function PetSoundboardPanel({ compact = false }: { compact?: boolean }) {
  const [playingId, setPlayingId] = useState<string | null>(null);

  const triggerSound = (id: string, frequencyHz: number) => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    playWebToneIfSupported(frequencyHz);
    setPlayingId(id);
    setTimeout(() => {
      setPlayingId((curr) => (curr === id ? null : curr));
    }, 1100);
  };

  const items = compact ? PET_SOUNDBOARD_PRESETS.slice(0, 3) : PET_SOUNDBOARD_PRESETS;

  return (
    <View style={styles.grid}>
      {items.map((sound) => {
        const active = playingId === sound.id;
        return (
          <Pressable
            key={sound.id}
            onPress={() => triggerSound(sound.id, sound.frequencyHz)}
            style={[styles.soundCard, active ? styles.soundCardActive : undefined]}
          >
            <Text style={styles.emoji}>{sound.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>
                {sound.labelVi} {active ? '🔊 ♪♫' : ''}
              </Text>
              {!compact && <Text style={styles.desc}>{sound.purposeVi}</Text>}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 10,
  },
  soundCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1.5,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  soundCardActive: {
    backgroundColor: PAWFECT_THEME.colors.accentButterSoft,
    borderColor: PAWFECT_THEME.colors.accentButterBiscuit,
  },
  emoji: {
    fontSize: 26,
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  desc: {
    marginTop: 2,
    fontSize: 12,
    color: PAWFECT_THEME.colors.textLatte,
  },
});
