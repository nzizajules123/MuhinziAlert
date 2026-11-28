import { Camera, ImagePlus, MessageSquareText, SquarePen, Stethoscope, Trash2, X } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/colors';
import { t } from '@/constants/i18n';
import { makeStyles, useColors } from '@/context/ThemeContext';
import { ChatSession, LanguageCode } from '@/types/app';

function relativeDate(iso: string, lang: LanguageCode): string {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const locale = lang === 'fr' ? 'fr-FR' : 'en-US';
  return sameDay
    ? d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
}

/** Bottom sheet listing saved AI chats: open one, delete one, or start a new chat. */
export function ChatHistorySheet({
  visible,
  sessions,
  currentId,
  lang,
  onClose,
  onOpen,
  onDelete,
  onNewChat,
}: {
  visible: boolean;
  sessions: ChatSession[];
  currentId: string;
  lang: LanguageCode;
  onClose: () => void;
  onOpen: (session: ChatSession) => void;
  onDelete: (session: ChatSession) => void;
  onNewChat: () => void;
}) {
  const Colors = useColors();
  const styles = useStyles();
  const dict = t(lang);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>{dict.chatHistory}</Text>
            <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn} accessibilityLabel={dict.dismiss}>
              <X size={18} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <Pressable
            onPress={onNewChat}
            style={({ pressed }) => [styles.newChatBtn, pressed && styles.pressed]}
            accessibilityRole="button">
            <SquarePen size={18} color={Colors.textWhite} strokeWidth={2.4} />
            <Text style={styles.newChatText}>{dict.newChat}</Text>
          </Pressable>

          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {sessions.length === 0 ? (
              <Text style={styles.empty}>{dict.noChats}</Text>
            ) : (
              sessions.map((s) => {
                const isCurrent = s.id === currentId;
                const hasScan = s.messages.some((m) => m.diagnosis);
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => onOpen(s)}
                    style={({ pressed }) => [styles.row, isCurrent && styles.rowCurrent, pressed && styles.pressed]}>
                    <View style={[styles.rowIcon, hasScan && { backgroundColor: Colors.successSoft }]}>
                      {hasScan ? (
                        <Stethoscope size={17} color={Colors.success} strokeWidth={2.3} />
                      ) : (
                        <MessageSquareText size={17} color={Colors.primary} strokeWidth={2.3} />
                      )}
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {s.title}
                      </Text>
                      <Text style={styles.rowMeta}>
                        {relativeDate(s.updatedAt, lang)} · {dict.messagesCount.replace('{n}', String(s.messages.length))}
                        {isCurrent ? ` · ${dict.currentChat}` : ''}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => onDelete(s)}
                      hitSlop={10}
                      style={styles.deleteBtn}
                      accessibilityLabel={dict.deleteChat}>
                      <Trash2 size={16} color={Colors.danger} strokeWidth={2.2} />
                    </Pressable>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Bottom sheet: take a plant photo or pick one from the gallery. */
export function PlantPhotoSheet({
  visible,
  lang,
  onClose,
  onPick,
}: {
  visible: boolean;
  lang: LanguageCode;
  onClose: () => void;
  onPick: (source: 'camera' | 'library') => void;
}) {
  const Colors = useColors();
  const styles = useStyles();
  const dict = t(lang);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={[styles.rowIcon, { backgroundColor: Colors.successSoft }]}>
              <Stethoscope size={18} color={Colors.success} strokeWidth={2.3} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.title}>{dict.plantDoctorTitle}</Text>
              <Text style={styles.rowMeta}>{dict.plantDoctorDesc}</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn} accessibilityLabel={dict.dismiss}>
              <X size={18} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.sourceRow}>
            <Pressable
              onPress={() => onPick('camera')}
              style={({ pressed }) => [styles.sourceBtn, styles.sourcePrimary, pressed && styles.pressed]}>
              <Camera size={26} color={Colors.textWhite} strokeWidth={2.2} />
              <Text style={styles.sourceTextPrimary}>{dict.takePhoto}</Text>
            </Pressable>
            <Pressable
              onPress={() => onPick('library')}
              style={({ pressed }) => [styles.sourceBtn, pressed && styles.pressed]}>
              <ImagePlus size={26} color={Colors.primary} strokeWidth={2.2} />
              <Text style={styles.sourceText}>{dict.chooseGallery}</Text>
            </Pressable>
          </View>

          <Text style={styles.tip}>💡 {dict.photoTip}</Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    backdrop: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
    sheet: {
      maxHeight: '80%',
      backgroundColor: Colors.card,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      padding: Spacing.xl,
      paddingBottom: 30,
      gap: Spacing.md,
    },
    handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: Colors.border },
    header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
    title: { flex: 1, fontSize: 19, fontWeight: '800', color: Colors.textPrimary },
    closeBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: Colors.pillBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    newChatBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: Colors.primary,
      borderRadius: Radius.md,
      paddingVertical: 13,
    },
    newChatText: { color: Colors.textWhite, fontSize: 15, fontWeight: '800' },
    list: { flexGrow: 0 },
    listContent: { gap: 8, paddingBottom: 6 },
    empty: { textAlign: 'center', color: Colors.textMuted, fontSize: 14, paddingVertical: 24 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 12,
      borderRadius: Radius.md,
      backgroundColor: Colors.cardSubtle,
    },
    rowCurrent: { borderWidth: 1.5, borderColor: Colors.primary },
    rowIcon: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: Colors.mintSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
    rowMeta: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
    deleteBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: Colors.dangerSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sourceRow: { flexDirection: 'row', gap: 10 },
    sourceBtn: {
      flex: 1,
      alignItems: 'center',
      gap: 8,
      paddingVertical: 18,
      borderRadius: Radius.lg,
      borderWidth: 1.5,
      borderColor: Colors.mintBorder,
      backgroundColor: Colors.mintSoft,
    },
    sourcePrimary: { backgroundColor: Colors.primary, borderColor: Colors.primary },
    sourceText: { fontSize: 14, fontWeight: '800', color: Colors.primary },
    sourceTextPrimary: { fontSize: 14, fontWeight: '800', color: Colors.textWhite },
    tip: { fontSize: 13, lineHeight: 19, color: Colors.textSecondary },
    pressed: { opacity: 0.85 },
  })
);
