import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Camera,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  CloudRain,
  Trash2,
  Compass,
  Droplets,
  History,
  Leaf,
  Lightbulb,
  Mic,
  NotebookPen,
  Send,
  X,
  ShieldAlert,
  Sparkles,
  SquarePen,
  Sprout,
  Stethoscope,
  Volume2,
  VolumeX,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChatHistorySheet, PlantPhotoSheet } from '@/components/muhinzi/ChatSheets';
import { DiagnosisCard } from '@/components/muhinzi/DiagnosisCard';
import { LiveVoiceChatModal } from '@/components/muhinzi/LiveVoiceChatModal';
import { TopHeader } from '@/components/muhinzi/TopHeader';
import { getCropDisplayName, t } from '@/constants/i18n';
import { fill, tt } from '@/constants/toolsText';
import { useApp } from '@/context/AppContext';
import { computeFarmTelemetry } from '@/services/climateIntelligence';
import { answerPhoto, answerQuestion, ChatContext } from '@/services/chatPipeline';
import { useOnline } from '@/services/connectivity';
import { setExpertCase } from '@/services/expert';
import { formatDayLabel } from '@/services/farmTasks';
import { FollowUp, followUpStore } from '@/services/followUps';
import { fetchMarketPrices } from '@/services/market';
import { buildMeteoExplanation, getClimateSmartIdeas } from '@/services/gemini';
import { enqueue, onQueueResult } from '@/services/offlineQueue';
import { pickPlantPhoto } from '@/services/plantDoctor';
import {
  chatTitle,
  deleteSession,
  loadActiveChatId,
  loadSessions,
  newChatId,
  saveActiveChatId,
  saveSession,
} from '@/services/storage';
import { AgentAction, ChatMessage, ChatSession, PlantDiagnosis } from '@/types/app';
import { makeStyles, useColors } from '@/context/ThemeContext';

type ExtendedChatMessage = ChatMessage;

/** Unique message id (kept outside the component so render stays pure). */
let msgSeq = 0;
const msgId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(msgSeq++).toString(36)}`;

export default function AdvisorScreen() {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const {
    profile,
    weather,
    alerts,
    settings,
    speakText,
    isSpeaking,
    getTasks,
    addTasks,
    toggleTaskDone,
    deleteTask,
    updateTask,
  } = useApp();
  const dict = t(profile.language);
  const text = tt(profile.language);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const params = useLocalSearchParams<{ followup?: string; photo?: string; domain?: string }>();
  const activeDomain =
    params.domain === 'livestock' || params.domain === 'tree' ? params.domain : 'crop';
  const online = useOnline();
  /** Set when the farmer came to take the follow-up photo of a sick plant */
  const [followUp, setFollowUp] = useState<FollowUp | null>(null);
  const chatCtx: ChatContext = {
    profile,
    weather,
    alerts,
    detail: settings.aiDetail,
    tools: { getTasks, addTasks, toggleTaskDone, deleteTask, updateTask },
  };

  const telemetry = useMemo(
    () => computeFarmTelemetry(profile.district, weather, profile.language),
    [profile.district, weather, profile.language]
  );
  const meteo = useMemo(() => buildMeteoExplanation(profile, weather), [profile, weather]);
  const smartIdeas = useMemo(() => getClimateSmartIdeas(profile, weather), [profile, weather]);
  const primaryCrop = getCropDisplayName(profile.crops[0] ?? 'beans', profile.language);

  const initialMessages = useMemo<ExtendedChatMessage[]>(() => {
    const verdict = telemetry.plantingVerdict.toLowerCase();
    const welcomeAi =
      profile.language === 'rw'
        ? `Muraho! Ndi Muhinzi, inshuti yawe mu buhinzi 🌱 Muri ${profile.sector} hari ${weather.temperature}°C n'amahirwe ${weather.rainChance}% y'imvura. Uyu munsi wifuza ko tuganira kuki?`
        : profile.language === 'fr'
          ? `Bonjour ! Moi c'est Muhinzi, votre copain de ferme 🌱 À ${profile.sector} il fait ${weather.temperature}°C avec ${weather.rainChance}% de pluie, plutôt « ${verdict} » pour ${primaryCrop.toLowerCase()}. On parle de quoi aujourd'hui ?`
          : `Hey! I'm Muhinzi, your farming buddy 🌱 It's ${weather.temperature}°C in ${profile.sector} with a ${weather.rainChance}% chance of rain, ${verdict.startsWith('ideal') ? 'a nice window' : 'worth being careful'} for ${primaryCrop.toLowerCase()}. What's on your mind today?`;

    return [{ id: 'init-a', role: 'assistant', text: welcomeAi, timestamp: 'Now' }];
  }, [
    profile.language,
    profile.sector,
    weather.temperature,
    weather.rainChance,
    telemetry.plantingVerdict,
    primaryCrop,
  ]);

  const [messages, setMessages] = useState<ExtendedChatMessage[]>(initialMessages);
  const historyLoaded = useRef(false);

  // ----- Separate conversations: start a new chat, reopen or delete old ones -----
  const [chatId, setChatId] = useState(() => newChatId());
  const chatCreatedAt = useRef(new Date().toISOString());
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, boolean>>({});

  const refreshSessions = () => loadSessions().then(setSessions);
  const chatIdRef = useRef(chatId);
  const startParams = useRef(params);
  useEffect(() => {
    chatIdRef.current = chatId;
  }, [chatId]);

  // Reopen the chat the farmer was last in. Opened from a follow-up reminder (?followup=id):
  // reopen that plant's chat and ask for the new photo. Opened with ?photo=1: go to the photo choice.
  useEffect(() => {
    let active = true;
    (async () => {
      const { followup, photo } = startParams.current;
      const [all, activeId, followUpList] = await Promise.all([loadSessions(), loadActiveChatId(), followUpStore.load()]);
      if (!active) return;
      setSessions(all);
      const fu = followup ? followUpList.find((f) => f.id === followup) : undefined;
      if (fu) setFollowUp(fu.status === 'open' ? fu : null);
      if (fu || photo) setPhotoSheetOpen(true);
      const last = all.find((s) => s.id === (fu?.chatId ?? activeId));
      if (last) {
        setChatId(last.id);
        chatCreatedAt.current = last.createdAt;
        setMessages((prev) => [...prev.filter((m) => m.id.startsWith('init')), ...last.messages]);
        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 150);
      }
      historyLoaded.current = true;
    })();
    return () => {
      active = false;
    };
  }, []);

  // Warm live market prices in the background so AI budget & profit answers use fresh local RWF/kg rates.
  useEffect(() => {
    if (!profile.district || profile.crops.length === 0) return;
    fetchMarketPrices(profile.district, profile.crops).catch(() => undefined);
  }, [profile.district, profile.crops]);

  // Save the current chat whenever it changes.
  useEffect(() => {
    if (!historyLoaded.current) return;
    const real = messages.filter((m) => !m.id.startsWith('init'));
    if (real.length === 0) return;
    saveSession({
      id: chatId,
      title: chatTitle(real, dict.newChat),
      createdAt: chatCreatedAt.current,
      updatedAt: new Date().toISOString(),
      messages: real,
    }).then(() => {
      saveActiveChatId(chatId);
      refreshSessions();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, chatId]);

  const startNewChat = () => {
    const id = newChatId();
    setChatId(id);
    chatCreatedAt.current = new Date().toISOString();
    setMessages(initialMessages);
    setInput('');
    saveActiveChatId(id);
    setHistoryOpen(false);
  };

  const openSession = (session: ChatSession) => {
    setChatId(session.id);
    chatCreatedAt.current = session.createdAt;
    setMessages([...initialMessages, ...session.messages]);
    saveActiveChatId(session.id);
    setHistoryOpen(false);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 150);
  };

  // Answers to messages sent while offline arrive here when this chat is open.
  useEffect(
    () =>
      onQueueResult((r) => {
        if (r.chatId !== chatIdRef.current) return false;
        setMessages((prev) => [
          ...prev.map((m) => (m.id === r.userMessageId ? { ...m, ...r.userPatch } : m)),
          ...r.replies,
        ]);
        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
        return true;
      }),
    []
  );

  const askExpert = (diagnosis: PlantDiagnosis, replyId: string) => {
    const idx = messages.findIndex((m) => m.id === replyId);
    const photoMsg = messages
      .slice(0, idx < 0 ? messages.length : idx)
      .reverse()
      .find((m) => m.role === 'user' && m.imageUrl);
    setExpertCase({ diagnosis, imageUrl: photoMsg?.imageUrl });
    router.push('/expert');
  };

  const removeSession = async (session: ChatSession) => {
    await deleteSession(session.id);
    if (session.id === chatId) startNewChat();
    refreshSessions();
  };
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [showClimateDetails, setShowClimateDetails] = useState(true);

  const quickQuestions = [
    dict.quickPlanWeek,
    dict.quickWhatToday,
    dict.quickRemind,
    dict.quickQ1.replace('{mm}', String(weather.rainMm)),
    dict.quickQ3,
  ];

  const handleVoiceExchange = (transcript: string, reply: string, actions: AgentAction[]) => {
    const now = Date.now();
    setMessages((prev) => [
      ...prev,
      { id: `vu-${now}`, role: 'user', text: transcript, timestamp: 'Voice' },
      { id: `va-${now + 1}`, role: 'assistant', text: reply, timestamp: 'Voice', live: true, actions },
    ]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
  };

  const handleSend = async (textToSend?: string) => {
    const prompt = (textToSend ?? input).trim();
    if (!prompt || loading) {
      return;
    }

    const userMsg: ExtendedChatMessage = {
      id: msgId('u'),
      role: 'user',
      text: prompt,
      timestamp: 'Now',
      ...(online ? {} : { pending: true }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

    // No internet: keep it and answer automatically once the phone is back online
    if (!online) {
      await enqueue({ chatId, kind: 'question', userMessage: userMsg });
      return;
    }

    setLoading(true);
    try {
      const aiMsg = await answerQuestion(prompt, messages, chatCtx);
      setMessages((prev) => [...prev, aiMsg]);
      if (settings.aiAutoSpeak && !isSpeaking) {
        speakText(aiMsg.text);
      }
    } finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    }
  };

  /** Photo of a sick plant → upload to ImgBB + AI diagnosis → card in chat → saved to Firebase. */
  const handlePlantPhoto = async (source: 'camera' | 'library') => {
    setPhotoSheetOpen(false);
    if (loading) return;
    let photo: Awaited<ReturnType<typeof pickPlantPhoto>> = null;
    try {
      photo = await pickPlantPhoto(source);
    } catch (err) {
      console.warn('[PlantDoctor] photo failed', err);
      setMessages((prev) => [...prev, { id: msgId('a'), role: 'assistant', text: dict.photoError, timestamp: 'Now' }]);
      return;
    }
    if (photo === 'denied') {
      setMessages((prev) => [...prev, { id: msgId('a'), role: 'assistant', text: dict.cameraDenied, timestamp: 'Now' }]);
      return;
    }
    if (!photo) return;

    const note = input.trim();
    setInput('');
    const activeFollowUp = followUp;
    setFollowUp(null);
    const userMsg: ExtendedChatMessage = {
      id: msgId('u'),
      role: 'user',
      text: note || dict.plantPhotoSent,
      timestamp: 'Now',
      imageUri: photo.uri,
      ...(online ? {} : { pending: true }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

    // No internet: the photo waits on the phone and is checked once back online
    if (!online) {
      await enqueue({ chatId, kind: 'photo', userMessage: userMsg, photo, note, followUpId: activeFollowUp?.id });
      return;
    }

    setLoading(true);
    setScanning(true);
    try {
      // Upload + diagnosis at the same time; plans a follow-up photo when the plant is sick
      const answer = await answerPhoto({
        photo,
        note,
        chatId,
        ctx: chatCtx,
        followUp: activeFollowUp,
        domain: activeDomain,
      });
      if (answer.imageUrl) {
        // Keep the hosted copy so the photo still shows after the phone clears its cache
        setMessages((prev) => prev.map((m) => (m.id === userMsg.id ? { ...m, imageUrl: answer.imageUrl } : m)));
      }
      const extra: ExtendedChatMessage[] = answer.followUp
        ? [
            {
              id: msgId('a'),
              role: 'assistant',
              text: fill(text.followUpPlanned, { date: formatDayLabel(answer.followUp.dueDate, profile.language) }),
              timestamp: 'Now',
            },
          ]
        : [];
      setMessages((prev) => [...prev, answer.reply, ...extra]);
      const d = answer.diagnosis;
      if (d && settings.aiAutoSpeak && !isSpeaking) speakText(`${d.problem}. ${d.summary}`);
    } finally {
      setLoading(false);
      setScanning(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    }
  };

  const renderAction = (action: AgentAction, idx: number) => {
    const label =
      action.kind === 'plan_created'
        ? dict.actionPlanned.replace('{n}', action.label)
        : action.label;
    const kindLabel =
      action.kind === 'record_added'
        ? text.recordAdded
        : action.kind === 'task_completed'
          ? dict.actionDone
          : action.kind === 'task_deleted'
            ? dict.actionRemoved
            : dict.actionAdded;
    const Icon =
      action.kind === 'record_added'
        ? NotebookPen
        : action.kind === 'task_completed'
        ? CheckCircle2
        : action.kind === 'task_deleted'
          ? Trash2
          : action.kind === 'plan_created'
            ? CalendarCheck
            : CalendarPlus;
    return (
      <View key={idx} style={styles.actionChip}>
        <View style={styles.actionChipIcon}>
          <Icon size={15} color={Colors.primary} strokeWidth={2.4} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.actionChipKind}>{kindLabel}</Text>
          <Text style={styles.actionChipText} numberOfLines={2}>
            {label}
          </Text>
        </View>
      </View>
    );
  };

  const getIdeaIcon = (id: string) => {
    if (id === 'climate-brief') {
      return <Compass size={18} color={Colors.weatherBlueDark} strokeWidth={2.2} />;
    }
    if (id === 'smart-ideas') {
      return <Lightbulb size={18} color={Colors.primary} strokeWidth={2.2} />;
    }
    return <ShieldAlert size={18} color={Colors.warning} strokeWidth={2.2} />;
  };

  const getToneColor = (tone: 'good' | 'warn' | 'danger') => {
    if (tone === 'danger') return Colors.danger;
    if (tone === 'warn') return Colors.warning;
    return Colors.primary;
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <TopHeader />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {/* Flagship AI Header */}
          <View style={styles.titleRow}>
            <Pressable
              style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              accessibilityLabel="Back">
              <ChevronLeft size={18} color={Colors.textPrimary} strokeWidth={2.4} />
            </Pressable>
            <LinearGradient
              colors={[Colors.aiGreen, Colors.aiTeal, Colors.aiBlue]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.botAvatar}>
              <Sparkles size={20} color={Colors.textWhite} strokeWidth={2.2} />
            </LinearGradient>

            <View style={styles.titleTextWrap}>
              <Text style={styles.pageTitle}>{dict.aiFarmAdvisor}</Text>
              <Text style={styles.zoneSubtitle} numberOfLines={1}>
                {telemetry.zone.name[profile.language]} • {telemetry.zone.altitude}
              </Text>
            </View>

            <Pressable
              style={({ pressed }) => [styles.voiceHeaderWrap, pressed && styles.pressed]}
              onPress={() => setVoiceOpen(true)}>
              <LinearGradient
                colors={[Colors.primary, Colors.aiTeal]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.voiceHeaderPill}>
                <Mic size={14} color={Colors.textWhite} strokeWidth={2.5} />
                <Text style={styles.voiceHeaderPillText}>{dict.liveVoiceChat}</Text>
              </LinearGradient>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}
              onPress={() => {
                refreshSessions();
                setHistoryOpen(true);
              }}
              accessibilityLabel={dict.chatHistory}>
              <History size={17} color={Colors.textSecondary} strokeWidth={2.2} />
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}
              onPress={startNewChat}
              accessibilityLabel={dict.newChat}>
              <SquarePen size={16} color={Colors.textSecondary} strokeWidth={2.2} />
            </Pressable>
          </View>

          {/* Advanced Climate & Meteo Intelligence Card */}
          <View style={styles.climateCard}>
            <Pressable
              style={styles.climateHeaderRow}
              onPress={() => setShowClimateDetails((v) => !v)}>
              <View style={styles.climateTitleGroup}>
                <CloudRain size={20} color={Colors.notchMintText} strokeWidth={2.2} />
                <View>
                  <Text style={styles.climateTitle}>{telemetry.seasonName}</Text>
                  <Text style={styles.climateSub}>
                    {telemetry.zone.soilType[profile.language]}
                  </Text>
                </View>
              </View>

              <View style={styles.liveMeteoPill}>
                <Text style={styles.liveMeteoPillText}>
                  {weather.temperature}°C • {weather.rainChance}%
                </Text>
              </View>
            </Pressable>

            {/* 3-Tile Live Climate Telemetry */}
            <View style={styles.telemetryGrid}>
              <View style={styles.telemetryTile}>
                <Sprout size={15} color={Colors.notchMintText} />
                <Text style={styles.telemetryValue}>{telemetry.plantingScore}/100</Text>
                <Text style={styles.telemetryLabel}>{telemetry.plantingVerdict}</Text>
              </View>

              <View style={styles.telemetryTile}>
                <Droplets size={15} color="#7CD4FD" />
                <Text style={styles.telemetryValue}>{telemetry.soilMoistureLabel}</Text>
                <Text style={styles.telemetryLabel}>{telemetry.cumulativeRainMm}mm / 7d</Text>
              </View>

              <View style={styles.telemetryTile}>
                <ShieldAlert
                  size={15}
                  color={
                    telemetry.diseaseRiskTone === 'good'
                      ? Colors.notchMintText
                      : getToneColor(telemetry.diseaseRiskTone)
                  }
                />
                <Text style={styles.telemetryValue}>{telemetry.diseaseRiskLabel}</Text>
                <Text style={styles.telemetryLabel}>Pest / Blight</Text>
              </View>
            </View>

            {showClimateDetails && (
              <>
                <Text style={styles.climateSummary}>
                  <Text style={styles.climateSummaryBold}>{meteo.headline} </Text>
                  {meteo.body}
                </Text>

                <Pressable
                  style={({ pressed }) => [styles.listenBtnWrap, pressed && styles.pressed]}
                  onPress={() =>
                    speakText(
                      `${telemetry.zone.name[profile.language]}. ${telemetry.seasonName}. ${meteo.fullText}`
                    )
                  }>
                  <LinearGradient
                    colors={[Colors.primary, Colors.aiTeal, Colors.weatherBlue]}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.listenBtn}>
                    {isSpeaking ? (
                      <VolumeX size={18} color={Colors.textWhite} strokeWidth={2.2} />
                    ) : (
                      <Volume2 size={18} color={Colors.textWhite} strokeWidth={2.2} />
                    )}
                    <Text style={styles.listenBtnText}>
                      {isSpeaking ? dict.stopListening : dict.listenUmva}
                    </Text>
                  </LinearGradient>
                </Pressable>
              </>
            )}
          </View>

          {/* Advanced AI Action Cards (Climate Diagnosis, Farm Ideas, Pest Radar) */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.ideasRow}>
            <Pressable
              onPress={() => setPhotoSheetOpen(true)}
              disabled={loading}
              style={({ pressed }) => [styles.ideaCard, styles.plantDoctorCard, pressed && styles.pressed]}>
              <View style={styles.ideaTopRow}>
                <View style={[styles.ideaIconWrap, styles.plantDoctorIcon]}>
                  <Stethoscope size={18} color={Colors.textWhite} strokeWidth={2.2} />
                </View>
                <View style={styles.ideaTag}>
                  <Text style={styles.ideaTagText} numberOfLines={1}>
                    📷 AI
                  </Text>
                </View>
              </View>
              <Text style={styles.ideaTitle}>{dict.plantDoctor}</Text>
              <Text style={styles.ideaDesc} numberOfLines={2}>
                {dict.plantDoctorDesc}
              </Text>
            </Pressable>
            {smartIdeas.map((idea) => (
              <Pressable
                key={idea.id}
                onPress={() => handleSend(idea.prompt)}
                disabled={loading}
                style={({ pressed }) => [styles.ideaCard, pressed && styles.pressed]}>
                <View style={styles.ideaTopRow}>
                  <View style={styles.ideaIconWrap}>{getIdeaIcon(idea.id)}</View>
                  <View style={styles.ideaTag}>
                    <Text style={styles.ideaTagText} numberOfLines={1}>
                      {idea.tag}
                    </Text>
                  </View>
                </View>
                <Text style={styles.ideaTitle}>{idea.title}</Text>
                <Text style={styles.ideaDesc} numberOfLines={2}>
                  {idea.description}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Multi-Turn AI Chat Conversation */}
          <View style={styles.chatList}>
            {messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <View key={msg.id} style={[styles.userBubble, !!(msg.imageUrl || msg.imageUri) && styles.userPhotoBubble]}>
                    {!!(msg.imageUrl || msg.imageUri) &&
                      (brokenPhotos[msg.id] ? (
                        // e.g. an iPhone HEIC photo in a browser that can't display HEIC
                        <View style={[styles.userPhoto, styles.photoPlaceholder]}>
                          <Camera size={30} color={Colors.textWhite} strokeWidth={2} />
                          <Text style={styles.photoPlaceholderText}>{dict.photoNoPreview}</Text>
                        </View>
                      ) : (
                        <Image
                          source={{ uri: msg.imageUrl || msg.imageUri }}
                          style={styles.userPhoto}
                          contentFit="cover"
                          transition={150}
                          onError={() => setBrokenPhotos((prev) => ({ ...prev, [msg.id]: true }))}
                        />
                      ))}
                    <Text style={styles.userBubbleText}>{msg.text}</Text>
                    {msg.pending && <Text style={styles.pendingText}>⏳ {text.pendingSend}</Text>}
                  </View>
                );
              }
              return (
                <View key={msg.id} style={styles.aiBubble}>
                  <View style={styles.aiBubbleHeader}>
                    <View style={styles.aiBrandRow}>
                      <Leaf size={14} color={Colors.primary} fill={Colors.primary} />
                      <Text style={styles.aiBubbleLabel}>MuhinziAlert AI</Text>
                      {msg.live && (
                        <View style={styles.liveDotBadge}>
                          <View style={styles.liveDot} />
                          <Text style={styles.liveDotText}>Gemini</Text>
                        </View>
                      )}
                    </View>

                    <Pressable
                      onPress={() => speakText(msg.text)}
                      style={styles.inlineListenBtn}
                      hitSlop={8}>
                      <Volume2 size={15} color={Colors.primary} strokeWidth={2.2} />
                    </Pressable>
                  </View>
                  {msg.diagnosis ? (
                    <DiagnosisCard
                      diagnosis={msg.diagnosis}
                      lang={profile.language}
                      onAskExpert={() => msg.diagnosis && askExpert(msg.diagnosis, msg.id)}
                    />
                  ) : (
                    <Text style={styles.aiBubbleText}>{msg.text}</Text>
                  )}
                  {msg.actions && msg.actions.length > 0 && (
                    <View style={styles.actionList}>
                      {msg.actions.map(renderAction)}
                      {msg.actions.every((a) => a.kind === 'record_added') ? (
                        <Pressable
                          onPress={() => router.push('/diary')}
                          style={({ pressed }) => [styles.openCalendarBtn, pressed && styles.pressed]}>
                          <NotebookPen size={15} color={Colors.textWhite} strokeWidth={2.4} />
                          <Text style={styles.openCalendarText}>{text.toolDiary}</Text>
                        </Pressable>
                      ) : (
                        <Pressable
                          onPress={() => router.push('/(tabs)/calendar')}
                          style={({ pressed }) => [styles.openCalendarBtn, pressed && styles.pressed]}>
                          <CalendarCheck size={15} color={Colors.textWhite} strokeWidth={2.4} />
                          <Text style={styles.openCalendarText}>{dict.openCalendar}</Text>
                        </Pressable>
                      )}
                    </View>
                  )}
                </View>
              );
            })}

            {loading && (
              <View style={styles.loadingBubble}>
                <ActivityIndicator size="small" color={Colors.primary} />
                <Text style={styles.loadingText}>{scanning ? dict.plantChecking : dict.thinking}</Text>
              </View>
            )}
          </View>

          {/* Quick-Prompt Chips */}
          <View style={styles.quickSection}>
            <Text style={styles.quickLabel}>{dict.tapAQuestion}</Text>
            <View style={styles.quickChipsWrap}>
              {quickQuestions.map((q) => (
                <Pressable
                  key={q}
                  onPress={() => handleSend(q)}
                  disabled={loading}
                  style={({ pressed }) => [styles.quickChip, pressed && styles.pressed]}>
                  <Text style={styles.quickChipText}>{q}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </ScrollView>

        {/* Follow-up photo of a sick plant */}
        {followUp && (
          <View style={styles.followBanner}>
            <Camera size={18} color={Colors.success} strokeWidth={2.3} />
            <Pressable style={styles.flex} onPress={() => setPhotoSheetOpen(true)} accessibilityRole="button">
              <Text style={styles.followBannerText}>{fill(text.followUpBanner, { plant: followUp.plant })}</Text>
            </Pressable>
            <Pressable onPress={() => setFollowUp(null)} hitSlop={10} accessibilityLabel={text.cancel}>
              <X size={18} color={Colors.textSecondary} />
            </Pressable>
          </View>
        )}

        {/* Bottom Composer */}
        <View style={styles.composerBar}>
          <Pressable
            style={({ pressed }) => [styles.micBtn, pressed && styles.pressed]}
            onPress={() => setVoiceOpen(true)}
            accessibilityLabel="Start live voice chat with AI">
            <Mic size={20} color={Colors.primary} strokeWidth={2.3} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.micBtn, pressed && styles.pressed]}
            onPress={() => setPhotoSheetOpen(true)}
            disabled={loading}
            accessibilityLabel={dict.plantDoctorTitle}>
            <Camera size={20} color={Colors.primary} strokeWidth={2.3} />
          </Pressable>

          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={dict.askPlaceholder}
            placeholderTextColor={Colors.textMuted}
            style={styles.textInput}
            returnKeyType="send"
            onSubmitEditing={() => handleSend()}
          />

          <Pressable
            style={({ pressed }) => [
              styles.sendBtn,
              (!input.trim() || loading) && styles.sendBtnDisabled,
              pressed && styles.pressed,
            ]}
            onPress={() => handleSend()}
            disabled={!input.trim() || loading}>
            <Send size={19} color={Colors.textWhite} strokeWidth={2.2} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <ChatHistorySheet
        visible={historyOpen}
        sessions={sessions}
        currentId={chatId}
        lang={profile.language}
        onClose={() => setHistoryOpen(false)}
        onOpen={openSession}
        onDelete={removeSession}
        onNewChat={startNewChat}
      />
      <PlantPhotoSheet
        visible={photoSheetOpen}
        lang={profile.language}
        onClose={() => setPhotoSheetOpen(false)}
        onPick={handlePlantPhoto}
      />

      {/* Mounted only while open, so the microphone is never touched until the farmer starts a call */}
      {voiceOpen && (
        <LiveVoiceChatModal
          visible={voiceOpen}
          onClose={() => setVoiceOpen(false)}
          onExchange={handleVoiceExchange}
          history={messages}
        />
      )}
    </SafeAreaView>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
  pendingText: {
    color: Colors.textOnDarkMuted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  followBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 12,
    marginBottom: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: Colors.successSoft,
    borderWidth: 1,
    borderColor: Colors.mintBorder,
  },
  followBannerText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  userPhotoBubble: {
    padding: 6,
    gap: 6,
  },
  photoPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.25)',
    paddingHorizontal: 16,
  },
  photoPlaceholderText: {
    color: Colors.textWhite,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  userPhoto: {
    width: 230,
    height: 230,
    borderRadius: 14,
    backgroundColor: Colors.pillBg,
  },
  plantDoctorCard: {
    borderColor: Colors.success,
    borderWidth: 1.5,
    backgroundColor: Colors.successSoft,
  },
  plantDoctorIcon: {
    backgroundColor: Colors.success,
  },
  actionList: {
    marginTop: 10,
    gap: 8,
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.mintSoft,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.actionChipBorder,
  },
  actionChipIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionChipKind: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 0.3,
  },
  actionChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  openCalendarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: Colors.primary,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  openCalendarText: {
    color: Colors.textWhite,
    fontSize: 13,
    fontWeight: '800',
  },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 20,
    gap: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  botAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleTextWrap: {
    flex: 1,
  },
  pageTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  zoneSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 1,
  },
  voiceHeaderWrap: {
    borderRadius: 18,
    overflow: 'hidden',
  },
  voiceHeaderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  voiceHeaderPillText: {
    color: Colors.textWhite,
    fontSize: 12,
    fontWeight: '700',
  },
  resetBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.pillBg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  climateCard: {
    backgroundColor: Colors.notchBg,
    borderRadius: 22,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: '#31372E',
  },
  climateHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  climateTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  climateTitle: {
    color: Colors.textWhite,
    fontSize: 15,
    fontWeight: '800',
  },
  climateSub: {
    color: Colors.notchMintText,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
  liveMeteoPill: {
    backgroundColor: Colors.weatherBlueDark,
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  liveMeteoPillText: {
    color: Colors.textWhite,
    fontSize: 12,
    fontWeight: '700',
  },
  telemetryGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  telemetryTile: {
    flex: 1,
    backgroundColor: '#292E26',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: '#3A4136',
    gap: 3,
  },
  telemetryValue: {
    color: Colors.textWhite,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
  },
  telemetryLabel: {
    color: '#B5C0B0',
    fontSize: 11,
    fontWeight: '600',
  },
  climateSummary: {
    color: '#E5EAE2',
    fontSize: 13.5,
    lineHeight: 20,
  },
  climateSummaryBold: {
    color: Colors.notchMintText,
    fontWeight: '700',
  },
  listenBtnWrap: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  listenBtn: {
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  listenBtnText: {
    color: Colors.textWhite,
    fontSize: 14,
    fontWeight: '700',
  },
  ideasRow: {
    gap: 10,
    paddingRight: 6,
  },
  ideaCard: {
    width: 215,
    backgroundColor: Colors.card,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  ideaTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ideaIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: Colors.pillBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ideaTag: {
    backgroundColor: Colors.mintSoft,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    maxWidth: 135,
  },
  ideaTagText: {
    color: Colors.primaryDark,
    fontSize: 11,
    fontWeight: '700',
  },
  ideaTitle: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  ideaDesc: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  chatList: {
    gap: 12,
  },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '84%',
    backgroundColor: Colors.primary,
    borderRadius: 18,
    borderBottomRightRadius: 4,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  userBubbleText: {
    color: Colors.textWhite,
    fontSize: 15,
    lineHeight: 21,
  },
  aiBubble: {
    alignSelf: 'flex-start',
    maxWidth: '93%',
    backgroundColor: Colors.card,
    borderRadius: 18,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 8,
  },
  aiBubbleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  aiBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  aiBubbleLabel: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  liveDotBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.mintSoft,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  liveDotText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  inlineListenBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiBubbleText: {
    color: Colors.textPrimary,
    fontSize: 15,
    lineHeight: 22,
  },
  loadingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.card,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    alignSelf: 'flex-start',
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  quickSection: {
    gap: 8,
    marginTop: 2,
  },
  quickLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  quickChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickChip: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  quickChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  composerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  micBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: Colors.mintSoft,
    borderWidth: 1.2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    flex: 1,
    height: 46,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  sendBtn: {
    width: 48,
    height: 46,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.84,
  },
})
);
