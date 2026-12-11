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
  ChevronDown,
  CloudSun,
  Leaf,
  MessageSquareText,
  Mic,
  MicOff,
  PhoneOff,
  Repeat,
  Sparkles,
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
import { buildCompanionPrompt, buildOpeningLine } from '@/services/companion';
import { isElevenLabsConfigured, synthesizeSpeech, transcribeSpeech, voiceName } from '@/services/elevenlabs';
import { executeAgentTool, FARM_TOOL_DECLARATIONS, runFarmAgent } from '@/services/farmAgent';
import { diaryContextForAi, diaryStore } from '@/services/farmDiary';
import { transcribeAudioWithGemini } from '@/services/gemini';
import { isLiveVoiceSupported, LiveState, LiveVoiceSession } from '@/services/geminiLive';
import { loadNotes } from '@/services/storage';
import { AgentAction, ChatMessage } from '@/types/app';

/**
 * Live voice call with Muhinzi. A full-screen "call" with a reactive orb, live
 * captions, suggestions, mute, transcript and end-call controls.
 * Gemini Live (speech-to-speech) on phones; on web / if Live fails, a standard
 * record → answer → speak loop. Voices come from the server (Kore / ElevenLabs).
 */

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

// Orb colours per state (always-dark call screen)
const ORB_COLORS: Record<'listening' | 'speaking' | 'busy' | 'idle' | 'muted', readonly [string, string, string]> = {
  listening: ['#B6F7A8', '#4CC46A', '#1E7A44'],
  speaking: ['#9BE3FF', '#2FA4E0', '#0F6B7A'],
  busy: ['#56645A', '#34423A', '#1E2A22'],
  idle: ['#4C8F52', '#2C5F36', '#173B23'],
  muted: ['#6B5F5F', '#4A3F3F', '#2A2222'],
};
const GLOW: Record<keyof typeof ORB_COLORS, string> = {
  listening: 'rgba(124, 242, 154, 0.35)',
  speaking: 'rgba(94, 200, 255, 0.35)',
  busy: 'rgba(160, 180, 165, 0.18)',
  idle: 'rgba(124, 242, 154, 0.18)',
  muted: 'rgba(255, 138, 128, 0.2)',
};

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
  const [levelAnim] = useState(() => new Animated.Value(0));
  const [muted, setMuted] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);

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
      onLevel: (level) => {
        Animated.timing(levelAnim, { toValue: level, duration: 90, useNativeDriver: true }).start();
      },
    });
    sessionRef.current = session;
    await session.start({
      systemPrompt: buildCompanionPrompt({ profile, weather, tasks, alerts, notes, recent, diary: diaryContextForAi(await diaryStore.load()), mode: 'voice' }),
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
          Animated.timing(pulseAnim, { toValue: 1.06, duration: 900, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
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
    setMuted(false);
    setShowTranscript(false);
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

  // Standard mode: drive the orb from the recorder's metering
  useEffect(() => {
    if (!liveMode) levelAnim.setValue(level);
  }, [level, liveMode, levelAnim]);

  const toggleMute = () => {
    setMuted((m) => {
      sessionRef.current?.setMuted(!m);
      return !m;
    });
  };

  /** Tapped a suggestion: ask it as if spoken. */
  const askSuggestion = (text: string) => {
    setErrorMsg(null);
    if (liveMode) {
      if (sessionRef.current?.active) sessionRef.current.say(text, true);
      return;
    }
    if (phaseRef.current === 'listening') recorder.stop().catch(() => undefined);
    answer(text);
  };

  // ---------- Call UI state ----------
  const orbKey: keyof typeof ORB_COLORS =
    liveMode && muted && phase === 'listening'
      ? 'muted'
      : phase === 'listening'
        ? 'listening'
        : phase === 'speaking'
          ? 'speaking'
          : busy
            ? 'busy'
            : 'idle';

  const title =
    phase === 'connecting'
      ? dict.voiceConnecting
      : phase === 'listening'
        ? liveMode && muted
          ? dict.voiceMuted
          : dict.voiceListeningTitle
        : phase === 'speaking'
          ? dict.voiceSpeakingTitle
          : phase === 'transcribing' || phase === 'answering'
            ? dict.voiceThinkingTitle
            : dict.voiceReady;

  const lastAssistant = [...turns].reverse().find((turn) => turn.role === 'assistant');
  const captionMain = liveModel || (liveUser ? '' : lastAssistant?.text ?? '');
  const captionActions = !liveModel && !liveUser ? lastAssistant?.actions ?? [] : [];
  const showSuggestions = turns.length === 0 && !liveUser && !liveModel && phase !== 'connecting';
  const suggestions = [dict.quickWhatToday, dict.voiceRainTomorrow, dict.quickPlanWeek];
  const engineLabel = liveMode ? `Live · Kore` : serverVoice;

  // Rings grow with loudness (mic while listening, voice while speaking)
  const ring = (i: number) => ({
    transform: [
      {
        scale: Animated.add(
          pulseAnim,
          levelAnim.interpolate({ inputRange: [0, 1], outputRange: [0.02 * i, 0.22 + 0.16 * i] })
        ),
      },
    ],
    opacity: levelAnim.interpolate({ inputRange: [0, 1], outputRange: [0.32 - i * 0.08, 0.7 - i * 0.15] }),
  });

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={handleEnd}>
      <LinearGradient colors={['#06140D', '#0B2A1C', '#0C3A3C']} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }} style={styles.flex}>
        <SafeAreaView style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={handleEnd} style={styles.roundBtn} hitSlop={10} accessibilityLabel={dict.endVoiceChat}>
              <ChevronDown size={22} color="#E6F2E8" strokeWidth={2.4} />
            </Pressable>
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>Muhinzi</Text>
              <View style={styles.headerStatus}>
                <View style={[styles.statusDot, phase !== 'idle' && styles.statusDotLive]} />
                <Text style={styles.headerSub} numberOfLines={1}>
                  {engineLabel}
                </Text>
              </View>
            </View>
            <View style={styles.weatherChip}>
              <CloudSun size={14} color="#BFE9C7" strokeWidth={2.2} />
              <Text style={styles.weatherText}>{weather.temperature}°</Text>
            </View>
          </View>

          {/* Orb */}
          <View style={styles.stage}>
            <View style={[styles.glow, { backgroundColor: GLOW[orbKey] }]} />
            {[2, 1, 0].map((i) => (
              <Animated.View
                key={i}
                pointerEvents="none"
                style={[styles.ring, { borderColor: ORB_COLORS[orbKey][1] }, ring(i)]}
              />
            ))}
            <Pressable
              onPress={handleOrbPress}
              disabled={busy}
              style={({ pressed }) => [pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={statusText}>
              <LinearGradient colors={ORB_COLORS[orbKey]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.orb}>
                <View style={styles.orbShine} />
                {busy ? (
                  <ActivityIndicator size="large" color="#FFFFFF" />
                ) : phase === 'speaking' ? (
                  <Leaf size={46} color="#FFFFFF" strokeWidth={2} />
                ) : liveMode && muted ? (
                  <MicOff size={42} color="#FFFFFF" strokeWidth={2.2} />
                ) : (
                  <Mic size={42} color="#FFFFFF" strokeWidth={2.2} />
                )}
              </LinearGradient>
            </Pressable>
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.hint}>{statusText}</Text>

          {/* Live captions */}
          <View style={styles.captions}>
            {!!liveUser && (
              <Text style={styles.captionUser} numberOfLines={2}>
                “{liveUser}”
              </Text>
            )}
            {!!captionMain && (
              <ScrollView style={styles.captionScroll} contentContainerStyle={styles.captionScrollContent} showsVerticalScrollIndicator={false}>
                <Text style={styles.captionMain}>{captionMain}</Text>
              </ScrollView>
            )}
            {captionActions.map((action, idx) => (
              <View key={idx} style={styles.actionChip}>
                <CalendarCheck size={14} color="#BFF5C8" strokeWidth={2.4} />
                <Text style={styles.actionText} numberOfLines={1}>
                  {action.kind === 'plan_created'
                    ? dict.actionPlanned.replace('{n}', action.label)
                    : `${action.kind === 'task_completed' ? dict.actionDone : action.kind === 'task_deleted' ? dict.actionRemoved : dict.actionAdded}: ${action.label}`}
                </Text>
              </View>
            ))}
            {showSuggestions && (
              <View style={styles.suggestions}>
                <Text style={styles.suggestLabel}>{dict.voiceTryAsking}</Text>
                {suggestions.map((s) => (
                  <Pressable
                    key={s}
                    onPress={() => askSuggestion(s)}
                    style={({ pressed }) => [styles.suggestChip, pressed && styles.pressed]}>
                    <Sparkles size={13} color="#BFE9C7" strokeWidth={2.4} />
                    <Text style={styles.suggestText} numberOfLines={1}>
                      {s}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          {!!errorMsg && (
            <View style={styles.errorPill}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          )}

          {/* Controls */}
          <View style={styles.controls}>
            {liveMode ? (
              <ControlButton
                icon={muted ? <MicOff size={22} color="#FFFFFF" /> : <Mic size={22} color="#FFFFFF" />}
                label={muted ? dict.voiceUnmute : dict.voiceMute}
                active={muted}
                onPress={toggleMute}
              />
            ) : (
              <ControlButton
                icon={<Repeat size={22} color="#FFFFFF" />}
                label={dict.voiceHandsFree}
                active={handsFree}
                onPress={() => setHandsFree((v) => !v)}
              />
            )}
            <View style={styles.endWrap}>
              <Pressable
                onPress={handleEnd}
                style={({ pressed }) => [styles.endBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={dict.endVoiceChat}>
                <PhoneOff size={28} color="#FFFFFF" strokeWidth={2.2} />
              </Pressable>
              <Text style={styles.controlLabel}>{dict.voiceEnd}</Text>
            </View>
            <ControlButton
              icon={<MessageSquareText size={22} color="#FFFFFF" />}
              label={dict.voiceTranscript}
              badge={turns.length > 0 ? Math.ceil(turns.length / 2) : undefined}
              onPress={() => setShowTranscript(true)}
            />
          </View>
        </SafeAreaView>

        {/* Transcript sheet */}
        {showTranscript && (
          <View style={styles.sheetBackdrop}>
            <Pressable style={styles.flex} onPress={() => setShowTranscript(false)} />
            <View style={styles.sheet}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>{dict.voiceTranscript}</Text>
                <Pressable onPress={() => setShowTranscript(false)} style={styles.roundBtnSmall} hitSlop={10}>
                  <X size={18} color="#E6F2E8" />
                </Pressable>
              </View>
              <ScrollView ref={scrollRef} contentContainerStyle={styles.sheetList} showsVerticalScrollIndicator={false}>
                {turns.map((turn) =>
                  turn.role === 'user' ? (
                    <View key={turn.id} style={styles.userBubble}>
                      <Text style={styles.userBubbleText}>{turn.text}</Text>
                    </View>
                  ) : (
                    <View key={turn.id} style={styles.aiBubble}>
                      <View style={styles.aiBubbleHeader}>
                        <Sparkles size={13} color="#A8F0A0" />
                        <Text style={styles.aiBubbleLabel}>Muhinzi</Text>
                      </View>
                      <Text style={styles.aiBubbleText}>{turn.text}</Text>
                    </View>
                  )
                )}
              </ScrollView>
            </View>
          </View>
        )}
      </LinearGradient>
    </Modal>
  );
}

function ControlButton({
  icon,
  label,
  active,
  badge,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  badge?: number;
  onPress: () => void;
}) {
  return (
    <View style={styles.controlWrap}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.controlBtn, active && styles.controlBtnActive, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: !!active }}>
        {icon}
        {!!badge && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        )}
      </Pressable>
      <Text style={styles.controlLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 22 },

  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 8 },
  roundBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundBtnSmall: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800', letterSpacing: 0.3 },
  headerStatus: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#6B7A6E' },
  statusDotLive: { backgroundColor: '#7CFC8A' },
  headerSub: { color: '#9FB8A6', fontSize: 12, fontWeight: '700' },
  weatherChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  weatherText: { color: '#E6F2E8', fontSize: 13, fontWeight: '800' },

  stage: { height: 280, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  glow: { position: 'absolute', width: 260, height: 260, borderRadius: 130, opacity: 0.9 },
  ring: { position: 'absolute', width: 168, height: 168, borderRadius: 84, borderWidth: 2 },
  orb: {
    width: 150,
    height: 150,
    borderRadius: 75,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    boxShadow: '0px 18px 40px rgba(0,0,0,0.45)',
  },
  orbShine: {
    position: 'absolute',
    top: 10,
    left: 22,
    width: 70,
    height: 40,
    borderRadius: 35,
    backgroundColor: 'rgba(255,255,255,0.22)',
    transform: [{ rotate: '-20deg' }],
  },

  title: { color: '#FFFFFF', fontSize: 24, fontWeight: '800', textAlign: 'center', letterSpacing: -0.3 },
  hint: { color: '#9FB8A6', fontSize: 14, fontWeight: '600', textAlign: 'center', marginTop: 6 },

  captions: { flex: 1, marginTop: 18, alignItems: 'center', gap: 10 },
  captionUser: { color: '#A8F0A0', fontSize: 15, fontStyle: 'italic', textAlign: 'center', opacity: 0.9 },
  captionScroll: { alignSelf: 'stretch', flexGrow: 0, maxHeight: 190 },
  captionScrollContent: { flexGrow: 1, justifyContent: 'center' },
  captionMain: { color: '#F4FAF5', fontSize: 20, lineHeight: 28, fontWeight: '600', textAlign: 'center' },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: '100%',
    backgroundColor: 'rgba(168, 240, 160, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(168, 240, 160, 0.25)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  actionText: { color: '#D8F8DD', fontSize: 13, fontWeight: '700', flexShrink: 1 },

  suggestions: { alignSelf: 'stretch', alignItems: 'center', gap: 8 },
  suggestLabel: {
    color: '#7F9886',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  suggestChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: '100%',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  suggestText: { color: '#E6F2E8', fontSize: 14, fontWeight: '700', flexShrink: 1 },

  errorPill: {
    alignSelf: 'center',
    backgroundColor: 'rgba(255, 138, 128, 0.14)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginBottom: 10,
  },
  errorText: { color: '#FFB4AB', fontSize: 13, fontWeight: '700', textAlign: 'center' },

  controls: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-around',
    paddingTop: 10,
    paddingBottom: 18,
  },
  controlWrap: { alignItems: 'center', gap: 8, width: 84 },
  controlBtn: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlBtnActive: { backgroundColor: 'rgba(168, 240, 160, 0.28)' },
  controlLabel: { color: '#B9CDBE', fontSize: 12, fontWeight: '700' },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: '#4CC46A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#06140D', fontSize: 11, fontWeight: '800' },
  endWrap: { alignItems: 'center', gap: 8, width: 84 },
  endBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#E5484D',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 10px 24px rgba(229, 72, 77, 0.45)',
  },

  sheetBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    maxHeight: '70%',
    backgroundColor: '#0F1F17',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 28,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sheetTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  sheetList: { gap: 10, paddingBottom: 8 },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '86%',
    backgroundColor: Colors.primary,
    borderRadius: 18,
    borderBottomRightRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userBubbleText: { color: '#FFFFFF', fontSize: 15, lineHeight: 21 },
  aiBubble: {
    alignSelf: 'flex-start',
    maxWidth: '92%',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 18,
    borderBottomLeftRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
  },
  aiBubbleHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  aiBubbleLabel: { color: '#A8F0A0', fontSize: 12, fontWeight: '800' },
  aiBubbleText: { color: '#F4FAF5', fontSize: 15, lineHeight: 22 },

  pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
});
