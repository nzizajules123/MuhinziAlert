import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { MessageCircle, MessageSquareText, Phone, Share2, Stethoscope, UserRound } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Platform, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Chip, Field, OfflineBanner, ScreenHeader, useToolStyles } from '@/components/muhinzi/ToolKit';
import { Card, IconBadge, Pill } from '@/components/ui/primitives';
import { Radius, Spacing } from '@/constants/colors';
import { t } from '@/constants/i18n';
import { tt } from '@/constants/toolsText';
import { useApp } from '@/context/AppContext';
import { makeStyles, useColors } from '@/context/ThemeContext';
import {
  contactLinks,
  ExpertContact,
  expertMessage,
  expertStore,
  getExpertCase,
  isValidPhone,
  useExpert,
} from '@/services/expert';

const ROLES: ExpertContact['role'][] = ['agronomist', 'extension', 'promoter', 'vet', 'other'];

export default function ExpertScreen() {
  const Colors = useColors();
  const ts = useToolStyles();
  const styles = useStyles();
  const { profile } = useApp();
  const lang = profile.language;
  const text = tt(lang);
  const dict = t(lang);
  const contact = useExpert();
  const [expertCase] = useState(getExpertCase);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<ExpertContact['role']>('agronomist');
  const [tried, setTried] = useState(false);

  const defaultMessage = useMemo(() => expertMessage(profile, contact, expertCase), [profile, contact, expertCase]);
  const [message, setMessage] = useState<string | null>(null);
  const body = message ?? defaultMessage;
  const showForm = editing || !contact;

  const startEdit = () => {
    setName(contact?.name ?? '');
    setPhone(contact?.phone ?? '');
    setRole(contact?.role ?? 'agronomist');
    setEditing(true);
  };

  const saveContact = async () => {
    setTried(true);
    if (!isValidPhone(phone)) return;
    await expertStore.set({ name: name.trim(), phone: phone.trim(), role });
    setEditing(false);
    setTried(false);
  };

  const links = contact ? contactLinks(contact.phone, body) : null;
  const open = (url: string) => Linking.openURL(url).catch(() => undefined);
  const share = () => {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && !navigator.share) {
      navigator.clipboard?.writeText(body).catch(() => undefined);
      return;
    }
    Share.share({ message: body }).catch(() => undefined);
  };

  const d = expertCase?.diagnosis;

  return (
    <SafeAreaView style={ts.safeArea} edges={['top']}>
      <ScreenHeader title={text.expertTitle} subtitle={text.expertSub} />
      <OfflineBanner />
      <ScrollView contentContainerStyle={ts.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {d && (
          <Card style={styles.caseCard}>
            <Text style={styles.kicker}>{text.aboutThisCase}</Text>
            <View style={ts.row}>
              {expertCase?.imageUrl ? (
                <Image source={{ uri: expertCase.imageUrl }} style={styles.thumb} contentFit="cover" />
              ) : (
                <IconBadge tone="warn" size={52}>
                  <Stethoscope size={22} color={Colors.warning} />
                </IconBadge>
              )}
              <View style={ts.flex}>
                <Text style={ts.h3}>{d.problem}</Text>
                <Text style={ts.muted}>{d.plant}</Text>
                <View style={[ts.wrap, { marginTop: 6 }]}>
                  <Pill
                    label={`${dict.dxConfidence}: ${d.confidence === 'high' ? dict.levelHigh : d.confidence === 'medium' ? dict.levelMedium : dict.levelLow}`}
                    tone={d.confidence === 'low' ? 'warn' : 'neutral'}
                  />
                  <Pill
                    label={`${dict.dxSeverity}: ${d.severity === 'high' ? dict.levelHigh : d.severity === 'medium' ? dict.levelMedium : dict.levelLow}`}
                    tone={d.severity === 'high' ? 'danger' : 'neutral'}
                  />
                </View>
              </View>
            </View>
            {!!d.seekHelp && <Text style={ts.body}>{d.seekHelp}</Text>}
          </Card>
        )}

        {/* Saved contact */}
        <Text style={ts.h2}>{text.yourContact}</Text>
        {showForm ? (
          <Card style={styles.form}>
            {!contact && <Text style={ts.body}>{text.noContact}</Text>}
            <Field label={text.contactName} value={name} onChangeText={setName} />
            <Field
              label={text.contactPhone}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="+250 7XX XXX XXX"
              error={tried && !isValidPhone(phone) ? text.invalidPhone : null}
            />
            <View style={ts.wrap}>
              {ROLES.map((r) => (
                <Chip key={r} label={text[`role_${r}` as const]} selected={role === r} onPress={() => setRole(r)} />
              ))}
            </View>
            <View style={ts.row}>
              {contact && (
                <View style={ts.flex}>
                  <Button label={text.cancel} variant="soft" onPress={() => setEditing(false)} />
                </View>
              )}
              <View style={ts.flex}>
                <Button label={text.save} onPress={saveContact} />
              </View>
            </View>
            <Text style={ts.small}>💡 {text.findContact}</Text>
          </Card>
        ) : (
          contact &&
          links && (
            <Card style={styles.form}>
              <View style={ts.row}>
                <IconBadge tone="good" size={46}>
                  <UserRound size={22} color={Colors.success} />
                </IconBadge>
                <View style={ts.flex}>
                  <Text style={ts.h3}>{contact.name || contact.phone}</Text>
                  <Text style={ts.muted}>
                    {text[`role_${contact.role}` as const]} · {contact.phone}
                  </Text>
                </View>
                <Button label={text.changeContact} variant="soft" compact onPress={startEdit} />
              </View>
              <View style={styles.actions}>
                <View style={ts.flex}>
                  <Button label={text.call} icon={<Phone size={17} color={Colors.textWhite} />} onPress={() => open(links.call)} />
                </View>
                <View style={ts.flex}>
                  <Button label={text.sms} variant="soft" icon={<MessageSquareText size={17} color={Colors.primary} />} onPress={() => open(links.sms)} />
                </View>
                <View style={ts.flex}>
                  <Button label={text.whatsapp} variant="soft" icon={<MessageCircle size={17} color={Colors.primary} />} onPress={() => open(links.whatsapp)} />
                </View>
              </View>
            </Card>
          )
        )}

        {/* Message that goes with SMS / WhatsApp / share */}
        <Text style={ts.h2}>{text.yourMessage}</Text>
        <TextInput
          value={body}
          onChangeText={setMessage}
          multiline
          style={styles.message}
          placeholderTextColor={Colors.textMuted}
        />
        <Button label={text.shareAnyone} variant="soft" icon={<Share2 size={17} color={Colors.primary} />} onPress={share} />
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
    caseCard: { gap: Spacing.md },
    kicker: { fontSize: 11, fontWeight: '800', letterSpacing: 1, color: Colors.textSecondary, textTransform: 'uppercase' },
    thumb: { width: 64, height: 64, borderRadius: Radius.md, backgroundColor: Colors.pillBg },
    form: { gap: Spacing.md },
    actions: { flexDirection: 'row', gap: Spacing.sm },
    message: {
      minHeight: 130,
      borderWidth: 1.5,
      borderColor: Colors.border,
      borderRadius: Radius.md,
      padding: 14,
      fontSize: 15,
      lineHeight: 21,
      color: Colors.textPrimary,
      backgroundColor: Colors.card,
      textAlignVertical: 'top',
    },
  })
);
