import {
  AudioPlayer,
  createAudioPlayer,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { File } from 'expo-file-system';
import { LinearGradient } from 'expo-linear-gradient';
import {
  CalendarCheck,
  Headphones,
  Mic,
  PhoneOff,
  Repeat,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { isElevenLabsConfigured, synthesizeSpeech, transcribeSpeech, voiceName } from '@/services/elevenlabs';
import { buildCompanionPrompt, buildOpeningLine } from '@/services/companion';
import { executeAgentTool, FARM_TOOL_DECLARATIONS, runFarmAgent } from '@/services/farmAgent';
import { isLiveVoiceSupported, LiveState, LiveVoiceSession } from '@/services/geminiLive';
import { loadNotes } from '@/services/storage';
import { transcribeAudioWithGemini } from '@/services/gemini';
import { AgentAction, ChatMessage } from '@/types/app';

type VoicePhase = 'idle' | 'connecting' | 'listening' | 'transcribing' | 'answering' | 'speaking';

interface VoiceTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  actions?: AgentAction[];
}

interface LiveVoiceChatModalProps {
  visible: boolean;
  onClose: () => void;
  onExchange: (transcript: string, reply: string, actions: AgentAction[]) => void;
  /** Earlier chat so the voice assistant keeps context. */
  history?: ChatMessage[];
}

// Silence detection (dBFS from the recorder's metering)
const SPEECH_DB = -42;
const SILENCE_MS = 1500;
const NO_SPEECH_TIMEOUT_MS = 9000;
const MAX_RECORDING_MS = 30000;

async function uriToBase64(uri: string): Promise<{ base64: string; mimeType: string }> {
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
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
  const base64 = await new File(uri).base64();
  const mimeType = uri.endsWith('.wav') ? 'audio/wav' : uri.endsWith('.3gp') ? 'audio/3gpp' : 'audio/mp4';
  return { base64, mimeType };
}

export function LiveVoiceChatModal({ visible, onClose, onExchange, history = [] }: LiveVoiceChatModalProps) {
  const {
    profile,
    weather,
    alerts,
    getTasks,
    addTasks,
    toggleTaskDone,
    deleteTask,
    updateTask,
  } = useApp();
  const dict = t(profile.language);

  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true });
  const recorderState = useAudioRecorderState(recorder, 150);

  const [phase, setPhaseState] = useState<VoicePhase>('idle');
  const phaseRef = useRef<VoicePhase>('idle');
  const setPhase = (next: VoicePhase) => {
    phaseRef.current = next;
    setPhaseState(next);
  };

  const [turns, setTurns] = useState<VoiceTurn[]>([]);
  const turnsRef = useRef<VoiceTurn[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [handsFree, setHandsFree] = useState(true);
  const handsFreeRef = useRef(true);
  const visibleRef = useRef(visible);
  const playerRef = useRef<AudioPlayer | null>(null);
  const listenStartedAt = useRef(0);
  const heardSpeech = useRef(false);
  const lastLoudAt = useRef(0);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [serverVoice, setServerVoice] = useState(isElevenLabsConfigured() ? 'ElevenLabs' : 'Kore');
  useEffect(() => {
    voiceName().then((name) => name && setServerVoice(name));
  }, []);

  // ----- Gemini Live (like the notch): talk naturally, it answers right away -----
  const [liveMode, setLiveMode] = useState(isLiveVoiceSupported);
  const [liveUser, setLiveUser] = useState('');
  const [liveModel, setLiveModel] = useState('');
  const sessionRef = useRef<LiveVoiceSession | null>(null);
  const liveActions = useRef<AgentAction[]>([]);

  const [pulseAnim] = useState(() => new Animated.Value(1));

  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);
  useEffect(() => {
    handsFreeRef.current = handsFree;
  }, [handsFree]);

  // ---------- Playback ----------

  const releasePlayer = useCallback(() => {
    const player = playerRef.current;
    playerRef.current = null;
    if (player) {
      try {
        player.pause();
        player.remove();
      } catch {
        // already released
      }
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    releasePlayer();
  }, [releasePlayer]);

  // Declared before use via ref to avoid circular hooks.
  const startListeningRef = useRef<() => void>(() => undefined);

  const finishSpeaking = useCallback(() => {
    releasePlayer();
    if (phaseRef.current !== 'speaking') return;
    setPhase('idle');
    if (handsFreeRef.current && visibleRef.current) {
      setTimeout(() => startListeningRef.current(), 350);
    }
  }, [releasePlayer]);

  // No phone voice: if the server voice is unavailable, show the answer as text only.
  const voiceUnavailable = useCallback(() => {
    setErrorMsg(dict.voiceUnavailable);
    finishSpeaking();
  }, [dict.voiceUnavailable, finishSpeaking]);

  const speak = useCallback(
    async (text: string) => {
      stopSpeaking();
      setPhase('speaking');
      try {
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      } catch {
        // ignore
      }
      const uri = await synthesizeSpeech(text, profile.language);
      if (phaseRef.current !== 'speaking') return; // interrupted meanwhile
      if (!uri) {
        voiceUnavailable();
        return;
      }
      try {
        const player = createAudioPlayer({ uri });
        playerRef.current = player;
        player.addListener('playbackStatusUpdate', (status) => {
          if (status.didJustFinish) finishSpeaking();
        });
        player.play();
      } catch {
        voiceUnavailable();
      }
    },
    [profile.language, stopSpeaking, voiceUnavailable, finishSpeaking]
  );

  // ---------- Conversation ----------

  const pushTurn = (turn: VoiceTurn) => {
    turnsRef.current = [...turnsRef.current, turn];
    setTurns(turnsRef.current);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
  };

  const answer = async (question: string) => {
    setPhase('answering');
    const earlier: ChatMessage[] = [
      ...history.filter((m) => !m.id.startsWith('init')),
      ...turnsRef.current.map((turn) => ({
        id: turn.id,
        role: turn.role,
        text: turn.text,
        timestamp: 'Voice',
      })),
    ];
    pushTurn({ id: `vu-${Date.now()}`, role: 'user', text: question });

    const res = await runFarmAgent({
      question,
      profile,
      weather,
      history: earlier,
      alerts,
      detail: 'short',
      tools: { getTasks, addTasks, toggleTaskDone, deleteTask, updateTask },
    });
    pushTurn({ id: `va-${Date.now()}`, role: 'assistant', text: res.text, actions: res.actions });
    onExchange(question, res.text, res.actions);
    if (visibleRef.current) await speak(res.text);
  };

  const stopAndProcess = async () => {
    if (phaseRef.current !== 'listening') return;
    setPhase('transcribing');
    try {
      await recorder.stop();
      const uri = recorder.uri;
      if (!uri) throw new Error('no audio');

      const { base64, mimeType } = await uriToBase64(uri);
      // Gemini first (understands Kinyarwanda), ElevenLabs Scribe as backup.
      const transcript =
        (await transcribeAudioWithGemini(base64, mimeType, profile.language)) ??
        (await transcribeSpeech(base64, mimeType, profile.language));

      if (!transcript) {
        setErrorMsg(dict.voiceNotHeard);
        setPhase('idle');
        return;
      }
      await answer(transcript);
    } catch {
      setErrorMsg(dict.voiceNotHeard);
      setPhase('idle');
    }
  };

  const startListening = async () => {
    if (!visibleRef.current) return;
    setErrorMsg(null);
    stopSpeaking();
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        setErrorMsg(dict.micPermissionDenied);
        setPhase('idle');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      listenStartedAt.current = Date.now();
      lastLoudAt.current = Date.now();
      heardSpeech.current = false;
      setPhase('listening');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start microphone');
      setPhase('idle');
    }
  };
  useEffect(() => {
    startListeningRef.current = startListening;
  });

  // Auto-stop when the farmer pauses (needs metering; on web you tap to stop).
  const metering = recorderState.metering;
  useEffect(() => {
    if (phase !== 'listening') return;
    const now = Date.now();
    const elapsed = now - listenStartedAt.current;
    if (elapsed > MAX_RECORDING_MS) {
      stopAndProcess();
      return;
    }
    if (typeof metering !== 'number') return;
    if (metering > SPEECH_DB) {
      heardSpeech.current = true;
      lastLoudAt.current = now;
    } else if (heardSpeech.current && now - lastLoudAt.current > SILENCE_MS) {
      stopAndProcess();
    } else if (!heardSpeech.current && elapsed > NO_SPEECH_TIMEOUT_MS) {
      // Nobody spoke: stop quietly instead of looping forever.
      recorder.stop().catch(() => undefined);
      setPhase('idle');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metering, recorderState.durationMillis, phase]);

  const startLive = async () => {
    if (sessionRef.current?.active) return;
    setErrorMsg(null);
    setPhase('connecting');
    const notes = await loadNotes();
    const tasks = getTasks();
    const recent: ChatMessage[] = [
      ...history.filter((m) => !m.id.startsWith('init')),
      ...turnsRef.current.map((turn) => ({ id: turn.id, role: turn.role, text: turn.text, timestamp: 'Voice' })),
    ];
    const toolCtx = {
      tools: { getTasks, addTasks, toggleTaskDone, deleteTask, updateTask },
      profile,
      weather,
      actions: liveActions.current,
    };
    const session = new LiveVoiceSession({
      onState: (state: LiveState, error?: string) => {
        if (state === 'off') {
          sessionRef.current = null;
          setLiveUser('');
          setLiveModel('');
          setPhase('idle');
          if (error === 'microphone') setErrorMsg(dict.micPermissionDenied);
          else if (error) {
            // Live is unavailable (quota, network, device): fall back to the standard voice chat.
            setErrorMsg(dict.voiceLiveFailed);
            setLiveMode(false);
          } else if (visibleRef.current) setErrorMsg(dict.voiceEnded);
          return;
        }
        setPhase(state);
      },
      onUserText: (text) => {
        setLiveUser(text);
        setLiveModel('');
        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
      },
      onModelText: (text) => {
        setLiveModel(text);
        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
      },
      onExchange: (user, model) => {
        const actions = liveActions.current.splice(0);
        pushTurn({ id: `vu-${Date.now()}`, role: 'user', text: user });
        pushTurn({ id: `va-${Date.now()}`, role: 'assistant', text: model, actions });
        setLiveUser('');
        setLiveModel('');
        onExchange(user, model, actions);
      },
      onToolCall: (name, args) => executeAgentTool(name, args, toolCtx),
    });
    sessionRef.current = session;
    await session.start({
      systemPrompt: buildCompanionPrompt({ profile, weather, tasks, alerts, notes, recent, mode: 'voice' }),
      opening: buildOpeningLine({ tasks, alerts, notes }),
      tools: FARM_TOOL_DECLARATIONS,
    });
  };

  // Live calls start by themselves when the screen opens, like a phone call.
  useEffect(() => {
    if (visible && liveMode) startLive();
    if (!visible) sessionRef.current?.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, liveMode]);

  useEffect(() => () => sessionRef.current?.stop(), []);

  // Stop audio if the modal is hidden from outside (UI state is reset in handleEnd)
  useEffect(() => {
    if (!visible) {
      stopSpeaking();
      if (phaseRef.current === 'listening') recorder.stop().catch(() => undefined);
      phaseRef.current = 'idle';
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  useEffect(() => () => releasePlayer(), [releasePlayer]);

  // Pulse animation
  useEffect(() => {
    if (phase === 'listening' || phase === 'speaking') {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.16, duration: 650, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 650, useNativeDriver: true }),
        ])
      );
      loop.start();
      return () => loop.stop();
    }
    pulseAnim.setValue(1);
  }, [phase, pulseAnim]);

  const handleOrbPress = () => {
    if (liveMode) {
      if (phase === 'speaking') sessionRef.current?.interrupt();
      else if (phase === 'idle') startLive();
      return;
    }
    if (phase === 'idle') startListening();
    else if (phase === 'listening') stopAndProcess();
    else if (phase === 'speaking') {
      // Interrupt and let the farmer talk
      setPhase('idle');
      stopSpeaking();
      startListening();
    }
  };

  const handleEnd = async () => {
    sessionRef.current?.stop();
    stopSpeaking();
    if (phaseRef.current === 'listening') {
      await recorder.stop().catch(() => undefined);
    }
    setPhase('idle');
    setErrorMsg(null);
    onClose();
  };

  const busy = phase === 'transcribing' || phase === 'answering' || phase === 'connecting';
  const statusText = liveMode
    ? phase === 'connecting'
      ? dict.voiceConnecting
      : phase === 'listening'
        ? dict.voiceJustTalk
        : phase === 'speaking'
          ? dict.voiceTapInterrupt
          : dict.voiceRestart
    : phase === 'listening'
      ? typeof metering === 'number'
        ? dict.voiceAutoStopHint
        : dict.listening
      : phase === 'transcribing'
        ? dict.voiceTranscribing
        : phase === 'answering'
          ? dict.voiceAnswering
          : phase === 'speaking'
            ? dict.speaking
            : dict.tapToSpeak;

  // Simple live level meter while listening
  const level =
    phase === 'listening' && typeof metering === 'number'
      ? Math.max(0.08, Math.min(1, (metering + 60) / 50))
      : 0;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={handleEnd}>
      <SafeAreaView style={styles.container}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <View style={styles.livePill}>
            <View style={[styles.liveDot, phase !== 'idle' && styles.liveDotActive]} />
            <Text style={styles.livePillText} numberOfLines={1}>
              {dict.liveVoiceChat} · {profile.district} {weather.temperature}°C
            </Text>
          </View>
          <Pressable onPress={handleEnd} style={styles.closeBtn} hitSlop={10} accessibilityLabel={dict.endVoiceChat}>
            <X size={22} color={Colors.textWhite} />
          </Pressable>
        </View>

        <View style={styles.chipRow}>
          {!liveMode && (
          <Pressable
            onPress={() => setHandsFree((v) => !v)}
            style={[styles.chip, handsFree && styles.chipOn]}
            accessibilityRole="switch"
            accessibilityState={{ checked: handsFree }}>
            <Repeat size={13} color={handsFree ? Colors.notchBg : Colors.notchMintText} strokeWidth={2.4} />
            <Text style={[styles.chipText, handsFree && styles.chipTextOn]}>{dict.voiceHandsFree}</Text>
          </Pressable>
          )}
          <View style={styles.chip}>
            <Headphones size={13} color={Colors.notchMintText} strokeWidth={2.4} />
            <Text style={styles.chipText}>{liveMode ? `${dict.voiceLive} · Kore` : serverVoice}</Text>
          </View>
        </View>

        {/* Conversation */}
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.conversationArea}
          showsVerticalScrollIndicator={false}>
          {turns.length === 0 && !liveUser && !liveModel ? (
            <View style={styles.hintWrap}>
              <Text style={styles.hintTitle}>MuhinziAlert Voice AI</Text>
              <Text style={styles.hintSub}>{dict.voiceChatHint}</Text>
              <Text style={styles.hintSmall}>
                {dict.quickWhatToday} · {dict.quickRemind}
              </Text>
            </View>
          ) : (
            <View style={styles.exchangeList}>
              {turns.map((turn) =>
                turn.role === 'user' ? (
                  <View key={turn.id} style={styles.transcriptCard}>
                    <Text style={styles.transcriptLabel}>{dict.voiceYou}</Text>
                    <Text style={styles.transcriptText}>{turn.text}</Text>
                  </View>
                ) : (
                  <View key={turn.id} style={styles.replyCard}>
                    <View style={styles.replyHeader}>
                      <Sparkles size={14} color={Colors.notchMintText} />
                      <Text style={styles.replyLabel}>MuhinziAlert AI</Text>
                    </View>
                    <Text style={styles.replyText}>{turn.text}</Text>
                    {turn.actions?.map((action, idx) => (
                      <View key={idx} style={styles.actionRow}>
                        <CalendarCheck size={14} color={Colors.notchMintText} strokeWidth={2.4} />
                        <Text style={styles.actionText} numberOfLines={2}>
                          {action.kind === 'plan_created'
                            ? dict.actionPlanned.replace('{n}', action.label)
                            : `${action.kind === 'task_completed' ? dict.actionDone : action.kind === 'task_deleted' ? dict.actionRemoved : dict.actionAdded}: ${action.label}`}
                        </Text>
                      </View>
                    ))}
                  </View>
                )
              )}
            </View>
          )}
          {(liveUser || liveModel) && (
            <View style={[styles.exchangeList, turns.length > 0 && styles.liveCaptions]}>
              {!!liveUser && (
                <View style={[styles.transcriptCard, styles.captionLive]}>
                  <Text style={styles.transcriptLabel}>{dict.voiceYou}</Text>
                  <Text style={styles.transcriptText}>{liveUser}</Text>
                </View>
              )}
              {!!liveModel && (
                <View style={[styles.replyCard, styles.captionLive]}>
                  <View style={styles.replyHeader}>
                    <Sparkles size={14} color={Colors.notchMintText} />
                    <Text style={styles.replyLabel}>MuhinziAlert AI</Text>
                  </View>
                  <Text style={styles.replyText}>{liveModel}</Text>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {/* Voice orb */}
        <View style={styles.orbSection}>
          {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

          <Animated.View style={[styles.orbRing, { transform: [{ scale: pulseAnim }] }]}>
            {level > 0 && (
              <View style={[styles.levelRing, { transform: [{ scale: 1 + level * 0.35 }], opacity: 0.25 + level * 0.5 }]} />
            )}
            <Pressable
              onPress={handleOrbPress}
              disabled={busy}
              style={({ pressed }) => [pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={statusText}>
              <LinearGradient
                colors={phase === 'listening' ? ['#D32F2F', '#E65100'] : [Colors.aiGreen, Colors.aiTeal, Colors.aiBlue]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.orbCircle}>
                {busy ? (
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

        <View style={styles.footer}>
          <Pressable style={({ pressed }) => [styles.endBtn, pressed && styles.pressed]} onPress={handleEnd}>
            <PhoneOff size={19} color={Colors.textWhite} strokeWidth={2.2} />
            <Text style={styles.endBtnText}>{dict.endVoiceChat}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: Colors.notchBg,
    paddingHorizontal: 20,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingBottom: 10,
    gap: 10,
  },
  livePill: {
    flex: 1,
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
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#6B7468' },
  liveDotActive: { backgroundColor: '#7CFC8A' },
  livePillText: { flex: 1, color: Colors.notchMintText, fontSize: 13, fontWeight: '700' },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2B3028',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#3E453A',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipOn: { backgroundColor: Colors.notchMintText, borderColor: Colors.notchMintText },
  chipText: { color: Colors.notchMintText, fontSize: 12, fontWeight: '800' },
  chipTextOn: { color: Colors.notchBg },
  conversationArea: { flexGrow: 1, justifyContent: 'flex-end', paddingVertical: 12 },
  hintWrap: { alignItems: 'center', gap: 10, paddingHorizontal: 16, flexGrow: 1, justifyContent: 'center' },
  hintTitle: { color: Colors.textWhite, fontSize: 24, fontWeight: '800', textAlign: 'center' },
  hintSub: { color: '#B8C2B4', fontSize: 15, textAlign: 'center', lineHeight: 22 },
  hintSmall: { color: '#8C978A', fontSize: 13, textAlign: 'center', lineHeight: 19, marginTop: 4 },
  exchangeList: { gap: 12 },
  liveCaptions: { marginTop: 12 },
  captionLive: { opacity: 0.92, borderStyle: 'dashed' },
  transcriptCard: {
    alignSelf: 'flex-end',
    maxWidth: '86%',
    backgroundColor: Colors.primary,
    borderRadius: 18,
    borderBottomRightRadius: 6,
    padding: 14,
    gap: 4,
  },
  transcriptLabel: { color: Colors.mint, fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  transcriptText: { color: Colors.textWhite, fontSize: 15, lineHeight: 21 },
  replyCard: {
    alignSelf: 'flex-start',
    maxWidth: '92%',
    backgroundColor: '#2A2F27',
    borderRadius: 18,
    borderBottomLeftRadius: 6,
    padding: 16,
    borderWidth: 1,
    borderColor: '#3C4338',
    gap: 6,
  },
  replyHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  replyLabel: { color: Colors.notchMintText, fontSize: 12, fontWeight: '800' },
  replyText: { color: Colors.textWhite, fontSize: 16, lineHeight: 23 },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(168, 240, 160, 0.1)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginTop: 2,
  },
  actionText: { flex: 1, color: Colors.notchMintText, fontSize: 13, fontWeight: '700' },
  orbSection: { alignItems: 'center', gap: 16, paddingVertical: 16 },
  errorText: { color: '#FF8A80', fontSize: 13, textAlign: 'center', fontWeight: '600' },
  orbRing: {
    width: 146,
    height: 146,
    borderRadius: 73,
    backgroundColor: 'rgba(168, 240, 160, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelRing: {
    position: 'absolute',
    width: 146,
    height: 146,
    borderRadius: 73,
    borderWidth: 3,
    borderColor: '#FF8A65',
  },
  orbCircle: {
    width: 118,
    height: 118,
    borderRadius: 59,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.45)',
    boxShadow: '0px 8px 22px rgba(0, 134, 206, 0.4)',
  },
  statusText: { color: '#E5EAE2', fontSize: 16, fontWeight: '700', textAlign: 'center', paddingHorizontal: 12 },
  footer: { paddingBottom: 16, paddingTop: 4, alignItems: 'center' },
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
  endBtnText: { color: Colors.textWhite, fontSize: 15, fontWeight: '700' },
  pressed: { opacity: 0.85 },
});
