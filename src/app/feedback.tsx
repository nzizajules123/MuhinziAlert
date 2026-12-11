import { CheckCircle2, Lightbulb, MessageSquareHeart, Send, Star, ThumbsUp, WifiOff } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Chip, EmptyState, OfflineBanner, ScreenHeader, useToolStyles } from '@/components/muhinzi/ToolKit';
import { Card, Pill } from '@/components/ui/primitives';
import { Radius, Spacing } from '@/constants/colors';
import { fill, tt } from '@/constants/toolsText';
import { useApp } from '@/context/AppContext';
import { makeStyles, useColors } from '@/context/ThemeContext';
import { FeatureIdea, FeedbackCategory, fetchIdeas, localizedText, sendFeedback, toggleIdeaVote } from '@/services/community';
import { useOnline } from '@/services/connectivity';

const CATEGORIES: FeedbackCategory[] = ['idea', 'problem', 'praise', 'other'];

export default function FeedbackScreen() {
  const Colors = useColors();
  const ts = useToolStyles();
  const styles = useStyles();
  const { profile } = useApp();
  const lang = profile.language;
  const text = tt(lang);
  const online = useOnline();

  const [ideas, setIdeas] = useState<FeatureIdea[] | null>(null);
  const [ideasFailed, setIdeasFailed] = useState(false);
  const [busyVote, setBusyVote] = useState<string | null>(null);

  const [category, setCategory] = useState<FeedbackCategory>('idea');
  const [rating, setRating] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<'sent' | 'failed' | null>(null);

  useEffect(() => {
    let active = true;
    fetchIdeas().then((items) => {
      if (!active) return;
      setIdeas(items ?? []);
      setIdeasFailed(items === null);
    });
    return () => {
      active = false;
    };
  }, [online]);

  const vote = async (idea: FeatureIdea) => {
    setBusyVote(idea.id);
    // Show the change straight away, then use the server's count
    setIdeas((list) => list?.map((i) => (i.id === idea.id ? { ...i, voted: !i.voted, votes: i.votes + (i.voted ? -1 : 1) } : i)) ?? null);
    const res = await toggleIdeaVote(idea.id);
    setIdeas((list) =>
      list?.map((i) => (i.id === idea.id ? (res ? { ...i, voted: res.voted, votes: res.votes } : idea) : i)) ?? null
    );
    setBusyVote(null);
  };

  const submit = async () => {
    if (message.trim().length < 3) return;
    setSending(true);
    setResult(null);
    const ok = await sendFeedback({ category, message: message.trim(), rating, profile });
    setSending(false);
    setResult(ok ? 'sent' : 'failed');
    if (ok) {
      setMessage('');
      setRating(null);
    }
  };

  const statusTone = (s: FeatureIdea['status']) => (s === 'done' ? 'good' : s === 'building' ? 'info' : s === 'planned' ? 'warn' : 'neutral');

  return (
    <SafeAreaView style={ts.safeArea} edges={['top']}>
      <ScreenHeader title={text.feedbackTitle} subtitle={text.feedbackSub} />
      <OfflineBanner />
      <ScrollView contentContainerStyle={ts.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Feature votes */}
        <View>
          <Text style={ts.h2}>{text.voteTitle}</Text>
          <Text style={ts.muted}>{text.voteSub}</Text>
        </View>
        {ideas === null ? (
          <ActivityIndicator color={Colors.primary} style={styles.loader} />
        ) : ideas.length === 0 ? (
          <Card>
            <EmptyState
              icon={ideasFailed ? <WifiOff size={28} color={Colors.textMuted} /> : <Lightbulb size={28} color={Colors.textMuted} />}
              text={ideasFailed ? text.needInternet : text.noIdeas}
            />
          </Card>
        ) : (
          ideas.map((idea) => (
            <Card key={idea.id} style={styles.idea}>
              <View style={ts.flex}>
                <Text style={ts.h3}>{localizedText(idea.title, lang)}</Text>
                {!!localizedText(idea.description, lang) && <Text style={ts.muted}>{localizedText(idea.description, lang)}</Text>}
                <View style={[ts.wrap, styles.ideaMeta]}>
                  {idea.status !== 'open' && <Pill label={text[`ideaStatus_${idea.status}` as const]} tone={statusTone(idea.status)} />}
                  <Text style={ts.small}>{fill(text.votes, { n: idea.votes })}</Text>
                </View>
              </View>
              <Pressable
                onPress={() => vote(idea)}
                disabled={busyVote === idea.id || !online}
                style={({ pressed }) => [styles.voteBtn, idea.voted && styles.voteBtnOn, pressed && styles.pressed, !online && styles.disabled]}
                accessibilityRole="button"
                accessibilityState={{ selected: idea.voted }}
                accessibilityLabel={`${text.vote}: ${localizedText(idea.title, lang)}`}>
                <ThumbsUp size={18} color={idea.voted ? Colors.textWhite : Colors.primary} strokeWidth={2.4} />
                <Text style={[styles.voteText, idea.voted && styles.voteTextOn]}>{idea.voted ? text.voted : text.vote}</Text>
              </Pressable>
            </Card>
          ))
        )}

        {/* Free feedback */}
        <Text style={ts.h2}>{text.sendFeedbackTitle}</Text>
        <Card style={styles.form}>
          <View style={ts.wrap}>
            {CATEGORIES.map((c) => (
              <Chip key={c} label={text[`fb_${c}` as const]} selected={category === c} onPress={() => setCategory(c)} />
            ))}
          </View>

          <Text style={ts.muted}>{text.rateApp}</Text>
          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable key={n} onPress={() => setRating(rating === n ? null : n)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${n}/5`}>
                <Star size={32} color={Colors.sun} fill={rating && n <= rating ? Colors.sun : 'transparent'} strokeWidth={1.8} />
              </Pressable>
            ))}
          </View>

          <TextInput
            value={message}
            onChangeText={(v) => {
              setMessage(v);
              setResult(null);
            }}
            placeholder={text.feedbackPlaceholder}
            placeholderTextColor={Colors.textMuted}
            multiline
            maxLength={1000}
            style={styles.input}
          />

          {result === 'sent' && (
            <View style={styles.sent}>
              <CheckCircle2 size={18} color={Colors.success} />
              <Text style={[ts.body, ts.flex]}>{text.feedbackThanks}</Text>
            </View>
          )}
          {result === 'failed' && <Text style={styles.failed}>{text.feedbackFailed}</Text>}

          <Button
            label={sending ? text.loading : text.sendFeedback}
            icon={<Send size={16} color={Colors.textWhite} />}
            onPress={submit}
            disabled={sending || message.trim().length < 3 || !online}
          />
          <View style={ts.row}>
            <MessageSquareHeart size={14} color={Colors.textMuted} />
            <Text style={ts.small}>{online ? text.feedbackPrivacy : text.needInternet}</Text>
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
    loader: { paddingVertical: 24 },
    pressed: { opacity: 0.8 },
    disabled: { opacity: 0.5 },
    idea: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
    ideaMeta: { marginTop: 8, alignItems: 'center' },
    voteBtn: {
      alignItems: 'center',
      gap: 4,
      minWidth: 70,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: Radius.md,
      borderWidth: 1.5,
      borderColor: Colors.mintBorder,
      backgroundColor: Colors.mintSoft,
    },
    voteBtnOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
    voteText: { fontSize: 12, fontWeight: '800', color: Colors.primary },
    voteTextOn: { color: Colors.textWhite },
    form: { gap: Spacing.md },
    stars: { flexDirection: 'row', gap: 8 },
    input: {
      minHeight: 110,
      borderWidth: 1.5,
      borderColor: Colors.border,
      borderRadius: Radius.md,
      padding: 14,
      fontSize: 15,
      lineHeight: 21,
      color: Colors.textPrimary,
      backgroundColor: Colors.cardSubtle,
      textAlignVertical: 'top',
    },
    sent: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: Radius.md, backgroundColor: Colors.successSoft },
    failed: { fontSize: 13, fontWeight: '700', color: Colors.danger },
  })
);
