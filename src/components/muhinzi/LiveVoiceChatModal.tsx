import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { File } from 'expo-file-system';
import { LinearGradient } from 'expo-linear-gradient';
import * as Speech from 'expo-speech';
import { Mic, PhoneOff, Sparkles, Square, Volume2, X } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/colors';
import { t } from '@/constants/i18n';
import { useApp } from '@/context/AppContext';
import { askGeminiWithVoice } from '@/services/gemini';

type VoicePhase = 'idle' | 'listening' | 'thinking' | 'speaking';

interface LiveVoiceChatModalProps {
  visible: boolean;
  onClose: () => void;
  onExchange: (transcript: string, reply: string) => void;
}

async function uriToBase64(uri: string): Promise<{ base64: string; mimeType: string }> {
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    const blob = await response.blob();
    const mimeType = blob.type || 'audio/webm';
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const commaIdx = result.indexOf(',');
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    return { base64, mimeType };
  }

  const file = new File(uri);
  const base64 = await file.base64();
  const mimeType = uri.endsWith('.wav')
    ? 'audio/wav'
    : uri.endsWith('.3gp')
      ? 'audio/3gpp'
      : 'audio/mp4';
  return { base64, mimeType };
}

export function LiveVoiceChatModal({
  visible,
  onClose,
  onExchange,
}: LiveVoiceChatModalProps) {
  const { profile, weather } = useApp();
  const dict = t(profile.language);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastTranscript, setLastTranscript] = useState<string | null>(null);
  const [lastReply, setLastReply] = useState<string | null>(null);

  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (phase === 'listening' || phase === 'speaking') {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.18,
            duration: 650,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 650,
            useNativeDriver: true,
          }),
        ])
      );
      loop.start();
      return () => loop.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [phase, pulseAnim]);

  useEffect(() => {
    if (!visible) {
      Speech.stop();
      setPhase('idle');
      setErrorMsg(null);
    }
  }, [visible]);

  const speakReply = (text: string) => {
    Speech.stop();
    const speechLang =
      profile.language === 'fr' ? 'fr-FR' : profile.language === 'rw' ? 'rw-RW' : 'en-US';
    setPhase('speaking');
    Speech.speak(text, {
      language: speechLang,
      rate: 0.95,
      onDone: () => setPhase('idle'),
      onStopped: () => setPhase('idle'),
      onError: () => setPhase('idle'),
    });
  };

  const startListening = async () => {
    setErrorMsg(null);
    Speech.stop();
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        setErrorMsg(dict.micPermissionDenied);
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await recorder.prepareToRecordAsync();
      recorder.record();
      setPhase('listening');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start microphone');
      setPhase('idle');
    }
  };

  const stopAndAnalyze = async () => {
    setPhase('thinking');
    try {
      await recorder.stop();
      const uri = recorder.uri;

      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });

      if (!uri) {
        throw new Error('No audio recorded');
      }

      const { base64, mimeType } = await uriToBase64(uri);
      const result = await askGeminiWithVoice(base64, mimeType, profile, weather);

      setLastTranscript(result.transcript);
      setLastReply(result.reply);
      onExchange(result.transcript, result.reply);
      speakReply(result.reply);
    } catch {
      const fallback =
        profile.language === 'rw'
          ? `Muri ${profile.district}, imvura ni ${weather.rainChance}% (${weather.rainMm}mm). Ongera ukande mikoro ubaze ikibazo cyawe.`
          : profile.language === 'fr'
            ? `À ${profile.district}, pluie ${weather.rainChance}% (${weather.rainMm}mm). Appuyez sur le micro pour réessayer.`
            : `In ${profile.district}, rain chance is ${weather.rainChance}% (${weather.rainMm}mm). Tap the mic to ask again.`;
      setLastReply(fallback);
      speakReply(fallback);
    }
  };

  const handleOrbPress = () => {
    if (phase === 'idle') {
      startListening();
    } else if (phase === 'listening') {
      stopAndAnalyze();
    } else if (phase === 'speaking') {
      Speech.stop();
      setPhase('idle');
    }
  };

  const handleEnd = async () => {
    Speech.stop();
    if (phase === 'listening') {
      try {
        await recorder.stop();
      } catch {
        // ignore
      }
    }
    setPhase('idle');
    onClose();
  };

  const statusText =
    phase === 'listening'
      ? dict.listening
      : phase === 'thinking'
        ? dict.thinking
        : phase === 'speaking'
          ? dict.speaking
          : dict.tapToSpeak;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={handleEnd}>
      <SafeAreaView style={styles.container}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <View style={styles.livePill}>
            <Sparkles size={14} color={Colors.notchMintText} />
            <Text style={styles.livePillText}>
              {dict.liveVoiceChat} • {profile.district} {weather.temperature}°C
            </Text>
          </View>

          <Pressable onPress={handleEnd} style={styles.closeBtn} hitSlop={10}>
            <X size={22} color={Colors.textWhite} />
          </Pressable>
        </View>

        {/* Live Transcript & AI Response Area */}
        <ScrollView
          contentContainerStyle={styles.conversationArea}
          showsVerticalScrollIndicator={false}>
          {!lastTranscript && !lastReply ? (
            <View style={styles.hintWrap}>
              <Text style={styles.hintTitle}>MuhinziAlert Voice AI</Text>
              <Text style={styles.hintSub}>{dict.voiceChatHint}</Text>
            </View>
          ) : (
            <View style={styles.exchangeList}>
              {lastTranscript && (
                <View style={styles.transcriptCard}>
                  <Text style={styles.transcriptLabel}>You</Text>
                  <Text style={styles.transcriptText}>{lastTranscript}</Text>
                </View>
              )}
              {lastReply && (
                <View style={styles.replyCard}>
                  <View style={styles.replyHeader}>
                    <Sparkles size={14} color={Colors.notchMintText} />
                    <Text style={styles.replyLabel}>MuhinziAlert AI</Text>
                  </View>
                  <Text style={styles.replyText}>{lastReply}</Text>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {/* Center Voice Orb */}
        <View style={styles.orbSection}>
          {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

          <Animated.View style={[styles.orbRing, { transform: [{ scale: pulseAnim }] }]}>
            <Pressable
              onPress={handleOrbPress}
              disabled={phase === 'thinking'}
              style={({ pressed }) => [pressed && styles.pressed]}>
              <LinearGradient
                colors={
                  phase === 'listening'
                    ? ['#D32F2F', '#E65100']
                    : [Colors.aiGreen, Colors.aiTeal, Colors.aiBlue]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.orbCircle}>
                {phase === 'thinking' ? (
                  <ActivityIndicator size="large" color={Colors.textWhite} />
                ) : phase === 'listening' ? (
                  <Square size={34} color={Colors.textWhite} fill={Colors.textWhite} />
                ) : phase === 'speaking' ? (
                  <Volume2 size={40} color={Colors.textWhite} strokeWidth={2.2} />
                ) : (
                  <Mic size={40} color={Colors.textWhite} strokeWidth={2.2} />
                )}
              </LinearGradient>
            </Pressable>
          </Animated.View>

          <Text style={styles.statusText}>{statusText}</Text>
        </View>

        {/* Bottom End Call Button */}
        <View style={styles.footer}>
          <Pressable
            style={({ pressed }) => [styles.endBtn, pressed && styles.pressed]}
            onPress={handleEnd}>
            <PhoneOff size={19} color={Colors.textWhite} strokeWidth={2.2} />
            <Text style={styles.endBtnText}>{dict.endVoiceChat}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.notchBg,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingBottom: 12,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#2B3028',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#3E453A',
  },
  livePillText: {
    color: Colors.notchMintText,
    fontSize: 13,
    fontWeight: '700',
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2B3028',
    alignItems: 'center',
    justifyContent: 'center',
  },
  conversationArea: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 12,
  },
  hintWrap: {
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  hintTitle: {
    color: Colors.textWhite,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  hintSub: {
    color: '#B8C2B4',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  exchangeList: {
    gap: 14,
  },
  transcriptCard: {
    alignSelf: 'flex-end',
    maxWidth: '86%',
    backgroundColor: Colors.primary,
    borderRadius: 18,
    padding: 14,
    gap: 4,
  },
  transcriptLabel: {
    color: Colors.mint,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  transcriptText: {
    color: Colors.textWhite,
    fontSize: 15,
    lineHeight: 21,
  },
  replyCard: {
    alignSelf: 'flex-start',
    maxWidth: '92%',
    backgroundColor: '#2A2F27',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#3C4338',
    gap: 6,
  },
  replyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  replyLabel: {
    color: Colors.notchMintText,
    fontSize: 12,
    fontWeight: '800',
  },
  replyText: {
    color: Colors.textWhite,
    fontSize: 16,
    lineHeight: 23,
  },
  orbSection: {
    alignItems: 'center',
    gap: 18,
    paddingVertical: 20,
  },
  errorText: {
    color: '#FF8A80',
    fontSize: 13,
    textAlign: 'center',
    fontWeight: '600',
  },
  orbRing: {
    width: 146,
    height: 146,
    borderRadius: 73,
    backgroundColor: 'rgba(168, 240, 160, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbCircle: {
    width: 118,
    height: 118,
    borderRadius: 59,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.45)',
    shadowColor: '#0086CE',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 14,
    elevation: 10,
  },
  statusText: {
    color: '#E5EAE2',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  footer: {
    paddingBottom: 20,
    paddingTop: 6,
    alignItems: 'center',
  },
  endBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#C62828',
    borderRadius: 28,
    paddingVertical: 14,
    paddingHorizontal: 28,
  },
  endBtnText: {
    color: Colors.textWhite,
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
