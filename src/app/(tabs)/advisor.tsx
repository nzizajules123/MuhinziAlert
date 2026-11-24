import { LinearGradient } from 'expo-linear-gradient';
import {
  CloudRain,
  Compass,
  Droplets,
  Leaf,
  Lightbulb,
  Mic,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Sprout,
  Volume2,
  VolumeX,
} from 'lucide-react-native';
import React, { useMemo, useRef, useState } from 'react';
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

import { LiveVoiceChatModal } from '@/components/muhinzi/LiveVoiceChatModal';
import { TopHeader } from '@/components/muhinzi/TopHeader';
import { Colors } from '@/constants/colors';
import { getCropDisplayName, t } from '@/constants/i18n';
import { useApp } from '@/context/AppContext';
import { computeFarmTelemetry } from '@/services/climateIntelligence';
import {
  askGeminiFarmAdvisor,
  buildMeteoExplanation,
  getClimateSmartIdeas,
} from '@/services/gemini';
import { ChatMessage } from '@/types/app';

interface ExtendedChatMessage extends ChatMessage {
  live?: boolean;
}

export default function AdvisorScreen() {
  const { profile, weather, speakText, isSpeaking } = useApp();
  const dict = t(profile.language);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const telemetry = useMemo(
    () => computeFarmTelemetry(profile.district, weather, profile.language),
    [profile.district, weather, profile.language]
  );
  const meteo = useMemo(() => buildMeteoExplanation(profile, weather), [profile, weather]);
  const smartIdeas = useMemo(() => getClimateSmartIdeas(profile, weather), [profile, weather]);
  const primaryCrop = getCropDisplayName(profile.crops[0] ?? 'beans', profile.language);

  const initialMessages = useMemo<ExtendedChatMessage[]>(() => {
    const welcomeAi =
      profile.language === 'rw'
        ? `Muraho! Namaze kumenya ko uhingira muri ${profile.sector} (${telemetry.zone.name.rw}). Ubu turi mu ${telemetry.seasonName}, ubuhehere bw'ubutaka ni ${telemetry.soilMoistureLabel}, kandi igipimo cyo gutera ${primaryCrop} ni ${telemetry.plantingScore}/100. Mbaza ikibazo cyangwa uhitemo igitekerezo hejuru!`
        : profile.language === 'fr'
          ? `Bonjour ! J'ai identifié votre zone climatique à ${profile.sector} (${telemetry.zone.name.fr}, ${telemetry.seasonName}). Humidité du sol : ${telemetry.soilMoistureLabel}, score de semis : ${telemetry.plantingScore}/100 pour ${primaryCrop}. Posez une question ou choisissez une analyse ci-dessus !`
          : `Hello! I've identified your microclimate in ${profile.sector} (${telemetry.zone.name.en} • ${telemetry.seasonName}). Soil moisture is ${telemetry.soilMoistureLabel} with a ${telemetry.plantingScore}/100 planting score for ${primaryCrop}. Ask anything or tap an AI analysis card above!`;

    return [{ id: 'init-a', role: 'assistant', text: welcomeAi, timestamp: 'Now' }];
  }, [
    profile.language,
    profile.sector,
    telemetry.zone.name,
    telemetry.seasonName,
    telemetry.soilMoistureLabel,
    telemetry.plantingScore,
    primaryCrop,
  ]);

  const [messages, setMessages] = useState<ExtendedChatMessage[]>(initialMessages);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [showClimateDetails, setShowClimateDetails] = useState(true);

  const quickQuestions = [
    dict.quickQ1.replace('{mm}', String(weather.rainMm)),
    dict.quickQ2,
    dict.quickQ3,
  ];

  const handleVoiceExchange = (transcript: string, reply: string) => {
    const now = Date.now();
    setMessages((prev) => [
      ...prev,
      { id: `vu-${now}`, role: 'user', text: transcript, timestamp: 'Voice' },
      { id: `va-${now + 1}`, role: 'assistant', text: reply, timestamp: 'Voice', live: true },
    ]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
  };

  const handleSend = async (textToSend?: string) => {
    const prompt = (textToSend ?? input).trim();
    if (!prompt || loading) {
      return;
    }

    const userMsg: ExtendedChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: prompt,
      timestamp: 'Now',
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

    try {
      const res = await askGeminiFarmAdvisor(prompt, profile, weather, messages);
      const aiMsg: ExtendedChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: res.text,
        timestamp: 'Now',
        live: res.poweredByGemini,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    }
  };

  const handleResetChat = () => {
    setMessages(initialMessages);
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
    <SafeAreaView style={styles.safeArea} edges={['top']}>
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
              onPress={handleResetChat}
              accessibilityLabel="Reset chat">
              <RotateCcw size={16} color={Colors.textSecondary} strokeWidth={2.2} />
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
                  <View key={msg.id} style={styles.userBubble}>
                    <Text style={styles.userBubbleText}>{msg.text}</Text>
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
                  <Text style={styles.aiBubbleText}>{msg.text}</Text>
                </View>
              );
            })}

            {loading && (
              <View style={styles.loadingBubble}>
                <ActivityIndicator size="small" color={Colors.primary} />
                <Text style={styles.loadingText}>{dict.thinking}</Text>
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

        {/* Bottom Composer */}
        <View style={styles.composerBar}>
          <Pressable
            style={({ pressed }) => [styles.micBtn, pressed && styles.pressed]}
            onPress={() => setVoiceOpen(true)}
            accessibilityLabel="Start live voice chat with AI">
            <Mic size={20} color={Colors.primary} strokeWidth={2.3} />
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

      <LiveVoiceChatModal
        visible={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onExchange={handleVoiceExchange}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
});
