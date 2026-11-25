import { LinearGradient } from 'expo-linear-gradient';
import {
  Bell,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AiFab } from '@/components/muhinzi/AiFab';
import { TopHeader } from '@/components/muhinzi/TopHeader';
import { Card, Pill, ScalePressable, SectionHeader } from '@/components/ui/primitives';
import { Gradients, Radius, Shadows, Spacing } from '@/constants/colors';
import { t } from '@/constants/i18n';
import { TaskDraft, useApp } from '@/context/AppContext';
import { generateWeekPlanDrafts } from '@/services/farmAgent';
import {
  addDaysISO,
  CATEGORY_COLORS,
  categoryLabel,
  formatDayLabel,
  parseISODate,
  TASK_CATEGORIES,
  toISODate,
  todayISO,
} from '@/services/farmTasks';
import { FarmTask, LanguageCode, TaskCategory } from '@/types/app';
import { makeStyles, useColors } from '@/context/ThemeContext';

const RW_MONTHS = [
  'Mutarama', 'Gashyantare', 'Werurwe', 'Mata', 'Gicurasi', 'Kamena',
  'Nyakanga', 'Kanama', 'Nzeri', 'Ukwakira', 'Ugushyingo', 'Ukuboza',
];
const WEEKDAYS: Record<LanguageCode, string[]> = {
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  rw: ['Mbe', 'Kab', 'Gat', 'Kan', 'Gtn', 'Gtd', 'Cyu'],
  fr: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
};
const TIME_OPTIONS = ['', '07:00', '12:00', '17:00'];

function monthTitle(year: number, month: number, lang: LanguageCode): string {
  if (lang === 'rw') return `${RW_MONTHS[month]} ${year}`;
  const label = new Date(year, month, 1).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', {
    month: 'long',
    year: 'numeric',
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** 6 rows x 7 days, weeks starting Monday. */
function buildMonthGrid(year: number, month: number): string[] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - offset);
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return toISODate(d);
  });
}

interface EditorState {
  id?: string;
  title: string;
  category: TaskCategory;
  date: string;
  time: string;
  notes: string;
}

export default function CalendarScreen() {
  const Colors = useColors();
  const styles = useStyles();
  const {
    profile,
    weather,
    tasks,
    addTasks,
    updateTask,
    toggleTaskDone,
    deleteTask,
    settings,
  } = useApp();
  const lang = profile.language;
  const dict = t(lang);
  const today = todayISO();

  const [selected, setSelected] = useState(today);
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [planning, setPlanning] = useState(false);
  const [planStatus, setPlanStatus] = useState<string | null>(null);

  const grid = useMemo(() => buildMonthGrid(cursor.year, cursor.month), [cursor]);
  const tasksByDay = useMemo(() => {
    const map = new Map<string, FarmTask[]>();
    for (const task of tasks) {
      const list = map.get(task.date) ?? [];
      list.push(task);
      map.set(task.date, list);
    }
    return map;
  }, [tasks]);
  const forecastByDay = useMemo(
    () => new Map(weather.forecast.map((d) => [d.date, d])),
    [weather.forecast]
  );

  const dayTasks = tasksByDay.get(selected) ?? [];
  const overdue = tasks.filter((task) => !task.done && task.date < today);
  const upcoming = tasks.filter(
    (task) => !task.done && task.date > today && task.date <= addDaysISO(today, 7) && task.date !== selected
  );
  const selectedForecast = forecastByDay.get(selected);

  const shiftMonth = (delta: number) => {
    setCursor(({ year, month }) => {
      const d = new Date(year, month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const jumpToToday = () => {
    const d = new Date();
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
    setSelected(today);
  };

  const selectDay = (iso: string) => {
    setSelected(iso);
    const d = parseISODate(iso);
    if (d.getMonth() !== cursor.month || d.getFullYear() !== cursor.year) {
      setCursor({ year: d.getFullYear(), month: d.getMonth() });
    }
  };

  const handlePlanWeek = async () => {
    setPlanning(true);
    setPlanStatus(null);
    try {
      const { drafts } = await generateWeekPlanDrafts(profile, weather, tasks);
      const created = await addTasks(drafts);
      setPlanStatus(
        created.length > 0
          ? dict.planAdded.replace('{n}', String(created.length))
          : dict.planNothing
      );
      if (created[0]) selectDay(created[0].date);
    } finally {
      setPlanning(false);
    }
  };

  const openNew = () =>
    setEditor({ title: '', category: 'planting', date: selected, time: '07:00', notes: '' });

  const openEdit = (task: FarmTask) =>
    setEditor({
      id: task.id,
      title: task.title,
      category: task.category,
      date: task.date,
      time: task.time ?? '',
      notes: task.notes ?? '',
    });

  const saveEditor = async () => {
    if (!editor || !editor.title.trim()) return;
    const draft: TaskDraft = {
      title: editor.title.trim(),
      category: editor.category,
      date: editor.date,
      time: editor.time || undefined,
      notes: editor.notes.trim() || undefined,
      crop: profile.crops[0],
    };
    if (editor.id) await updateTask(editor.id, draft);
    else await addTasks([draft]);
    selectDay(editor.date);
    setEditor(null);
  };

  const removeEditorTask = async () => {
    if (editor?.id) await deleteTask(editor.id);
    setEditor(null);
  };

  const renderTask = (task: FarmTask, showDate = false) => {
    const color = CATEGORY_COLORS[task.category];
    return (
      <Card key={task.id} padded={false} style={styles.taskCard}>
        <Pressable
          onPress={() => toggleTaskDone(task.id)}
          hitSlop={8}
          style={[styles.checkCircle, task.done && { backgroundColor: color, borderColor: color }]}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: task.done }}>
          {task.done && <Check size={15} color={Colors.textWhite} strokeWidth={3} />}
        </Pressable>
        <Pressable style={styles.taskBody} onPress={() => openEdit(task)}>
          <Text style={[styles.taskTitle, task.done && styles.taskTitleDone]} numberOfLines={2}>
            {task.title}
          </Text>
          <View style={styles.taskMetaRow}>
            <View style={[styles.categoryDot, { backgroundColor: color }]} />
            <Text style={styles.taskMeta}>
              {categoryLabel(task.category, lang)}
              {showDate ? ` · ${formatDayLabel(task.date, lang)}` : ''}
              {task.time ? ` · ${task.time}` : ''}
            </Text>
            {task.source === 'ai' && (
              <View style={styles.aiTag}>
                <Sparkles size={10} color={Colors.aiTeal} strokeWidth={2.6} />
                <Text style={styles.aiTagText}>AI</Text>
              </View>
            )}
            {task.notificationId && !task.done && (
              <Bell size={12} color={Colors.textMuted} strokeWidth={2.4} />
            )}
          </View>
          {!!task.notes && (
            <Text style={styles.taskNotes} numberOfLines={2}>
              {task.notes}
            </Text>
          )}
        </Pressable>
      </Card>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <TopHeader title={dict.farmCalendar} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* AI planner */}
        <ScalePressable onPress={handlePlanWeek} disabled={planning} accessibilityRole="button">
          <LinearGradient
            colors={Gradients.ai}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.planCard}>
            <View style={styles.planIcon}>
              {planning ? (
                <ActivityIndicator color={Colors.textWhite} />
              ) : (
                <Sparkles size={22} color={Colors.textWhite} strokeWidth={2.2} />
              )}
            </View>
            <View style={styles.flex}>
              <Text style={styles.planTitle}>{planning ? dict.planning : dict.planMyWeek}</Text>
              <Text style={styles.planSub}>{planStatus ?? dict.planMyWeekSub}</Text>
            </View>
            <ChevronRight size={20} color={Colors.textOnDarkMuted} />
          </LinearGradient>
        </ScalePressable>

        {/* Month grid */}
        <Card style={styles.monthCard}>
          <View style={styles.monthHeader}>
            <Pressable onPress={() => shiftMonth(-1)} hitSlop={10} style={styles.navBtn}>
              <ChevronLeft size={18} color={Colors.textPrimary} strokeWidth={2.4} />
            </Pressable>
            <Pressable onPress={jumpToToday} style={styles.monthTitleWrap}>
              <Text style={styles.monthTitle}>{monthTitle(cursor.year, cursor.month, lang)}</Text>
            </Pressable>
            <Pressable onPress={() => shiftMonth(1)} hitSlop={10} style={styles.navBtn}>
              <ChevronRight size={18} color={Colors.textPrimary} strokeWidth={2.4} />
            </Pressable>
          </View>

          <View style={styles.weekRow}>
            {WEEKDAYS[lang].map((d) => (
              <Text key={d} style={styles.weekday}>
                {d}
              </Text>
            ))}
          </View>

          <View style={styles.grid}>
            {grid.map((iso) => {
              const d = parseISODate(iso);
              const inMonth = d.getMonth() === cursor.month;
              const isSelected = iso === selected;
              const isToday = iso === today;
              const items = tasksByDay.get(iso) ?? [];
              const rainy = (forecastByDay.get(iso)?.rainChance ?? 0) >= 60;
              return (
                <Pressable key={iso} style={styles.cell} onPress={() => selectDay(iso)}>
                  <View
                    style={[
                      styles.dayCircle,
                      isToday && styles.dayToday,
                      isSelected && styles.daySelected,
                    ]}>
                    <Text
                      style={[
                        styles.dayText,
                        !inMonth && styles.dayTextMuted,
                        isToday && styles.dayTextToday,
                        isSelected && styles.dayTextSelected,
                      ]}>
                      {d.getDate()}
                    </Text>
                  </View>
                  <View style={styles.dotRow}>
                    {items.slice(0, 3).map((task) => (
                      <View
                        key={task.id}
                        style={[
                          styles.dot,
                          { backgroundColor: task.done ? Colors.border : CATEGORY_COLORS[task.category] },
                        ]}
                      />
                    ))}
                    {items.length === 0 && rainy && <View style={styles.rainMark} />}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Card>

        {/* Selected day */}
        <View style={styles.dayHeader}>
          <View style={styles.flex}>
            <Text style={styles.dayHeaderTitle}>{formatDayLabel(selected, lang, { long: true })}</Text>
            {selectedForecast ? (
              <View style={styles.forecastChip}>
                <CloudRain size={13} color={Colors.weatherBlueDark} strokeWidth={2.4} />
                <Text style={styles.forecastChipText}>
                  {selectedForecast.tempMax}° · {selectedForecast.rainChance}% · {selectedForecast.rainMm}mm
                </Text>
              </View>
            ) : (
              <Text style={styles.dayHeaderSub}>
                {dict.tasksCount.replace('{n}', String(dayTasks.length))}
              </Text>
            )}
          </View>
          <ScalePressable style={styles.addBtn} onPress={openNew} accessibilityLabel={dict.addTask}>
            <Plus size={18} color={Colors.textWhite} strokeWidth={2.6} />
            <Text style={styles.addBtnText}>{dict.addTask}</Text>
          </ScalePressable>
        </View>

        {dayTasks.length > 0 ? (
          <View style={styles.taskList}>{dayTasks.map((task) => renderTask(task))}</View>
        ) : (
          <View style={styles.emptyState}>
            <CalendarDays size={28} color={Colors.textMuted} strokeWidth={1.8} />
            <Text style={styles.emptyTitle}>{dict.noTasksDay}</Text>
            <Text style={styles.emptyHint}>{dict.noTasksHint}</Text>
          </View>
        )}

        {overdue.length > 0 && (
          <>
            <SectionHeader title={dict.overdue} meta={String(overdue.length)} />
            <View style={[styles.taskList, styles.flushTop]}>
              {overdue.map((task) => renderTask(task, true))}
            </View>
          </>
        )}

        {upcoming.length > 0 && (
          <>
            <SectionHeader title={dict.upcoming} meta={dict.tasksCount.replace('{n}', String(upcoming.length))} />
            <View style={[styles.taskList, styles.flushTop]}>
              {upcoming.map((task) => renderTask(task, true))}
            </View>
          </>
        )}
      </ScrollView>

      <AiFab />

      {/* Add / edit task sheet */}
      <Modal
        visible={editor !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setEditor(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setEditor(null)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            {editor && (
              <>
                <View style={styles.sheetHandle} />
                <View style={styles.sheetHeader}>
                  <Text style={styles.sheetTitle}>{editor.id ? dict.editTask : dict.addTask}</Text>
                  <Pressable onPress={() => setEditor(null)} hitSlop={10} style={styles.closeBtn}>
                    <X size={18} color={Colors.textSecondary} />
                  </Pressable>
                </View>

                <Text style={styles.fieldLabel}>{dict.taskTitle}</Text>
                <TextInput
                  value={editor.title}
                  onChangeText={(title) => setEditor({ ...editor, title })}
                  placeholder={dict.taskTitlePlaceholder}
                  placeholderTextColor={Colors.textMuted}
                  style={styles.input}
                  autoFocus={!editor.id}
                />

                <Text style={styles.fieldLabel}>{dict.categoryLabel}</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}>
                  {TASK_CATEGORIES.map((category) => {
                    const active = editor.category === category;
                    const color = CATEGORY_COLORS[category];
                    return (
                      <Pressable
                        key={category}
                        onPress={() => setEditor({ ...editor, category })}
                        style={[
                          styles.chip,
                          active && { backgroundColor: color, borderColor: color },
                        ]}>
                        <View style={[styles.categoryDot, { backgroundColor: active ? Colors.textWhite : color }]} />
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {categoryLabel(category, lang)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <View style={styles.row}>
                  <View style={styles.flex}>
                    <Text style={styles.fieldLabel}>{dict.dateLabel}</Text>
                    <View style={styles.stepper}>
                      <Pressable
                        onPress={() => setEditor({ ...editor, date: addDaysISO(editor.date, -1) })}
                        hitSlop={8}
                        style={styles.stepBtn}>
                        <ChevronLeft size={18} color={Colors.textPrimary} />
                      </Pressable>
                      <Text style={styles.stepValue} numberOfLines={1}>
                        {formatDayLabel(editor.date, lang)}
                      </Text>
                      <Pressable
                        onPress={() => setEditor({ ...editor, date: addDaysISO(editor.date, 1) })}
                        hitSlop={8}
                        style={styles.stepBtn}>
                        <ChevronRight size={18} color={Colors.textPrimary} />
                      </Pressable>
                    </View>
                  </View>
                </View>

                <Text style={styles.fieldLabel}>{dict.timeLabel}</Text>
                <View style={styles.chipRowWrap}>
                  {TIME_OPTIONS.map((time) => {
                    const active = editor.time === time;
                    return (
                      <Pressable
                        key={time || 'any'}
                        onPress={() => setEditor({ ...editor, time })}
                        style={[styles.chip, active && styles.chipActive]}>
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {time || dict.anyTime}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.fieldLabel}>{dict.notesLabel}</Text>
                <TextInput
                  value={editor.notes}
                  onChangeText={(notes) => setEditor({ ...editor, notes })}
                  placeholder={dict.notesPlaceholder}
                  placeholderTextColor={Colors.textMuted}
                  style={[styles.input, styles.notesInput]}
                  multiline
                />

                {settings.taskReminders && (
                  <Pill label={dict.reminderOn} tone="good" style={styles.reminderPill} />
                )}

                <View style={styles.sheetActions}>
                  {editor.id && (
                    <ScalePressable style={styles.deleteBtn} onPress={removeEditorTask}>
                      <Trash2 size={17} color={Colors.danger} strokeWidth={2.4} />
                    </ScalePressable>
                  )}
                  <ScalePressable
                    style={[styles.saveBtn, !editor.title.trim() && styles.saveBtnDisabled]}
                    onPress={saveEditor}
                    disabled={!editor.title.trim()}>
                    <Check size={18} color={Colors.textWhite} strokeWidth={2.6} />
                    <Text style={styles.saveBtnText}>{dict.save}</Text>
                  </ScalePressable>
                </View>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  scrollContent: {
    paddingHorizontal: Spacing.screen,
    paddingTop: Spacing.xs,
    paddingBottom: 110,
    gap: Spacing.lg,
  },
  flushTop: { marginTop: -Spacing.xs },

  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    ...Shadows.colored('rgba(15, 107, 122, 0.3)'),
  },
  planIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  planTitle: { color: Colors.textWhite, fontSize: 16, fontWeight: '800' },
  planSub: { color: Colors.textOnDarkMuted, fontSize: 13, marginTop: 2 },

  monthCard: { paddingHorizontal: 10, paddingVertical: 14 },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 10,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.pillBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitleWrap: { flex: 1, alignItems: 'center' },
  monthTitle: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary },
  weekRow: { flexDirection: 'row', marginBottom: 4 },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 3 },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayToday: { borderWidth: 1.5, borderColor: Colors.primary },
  daySelected: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  dayText: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  dayTextMuted: { color: Colors.borderStrong },
  dayTextToday: { color: Colors.primary },
  dayTextSelected: { color: Colors.textWhite },
  dotRow: { flexDirection: 'row', gap: 3, height: 6, marginTop: 2, alignItems: 'center' },
  dot: { width: 5, height: 5, borderRadius: 3 },
  rainMark: { width: 10, height: 3, borderRadius: 2, backgroundColor: Colors.rainMark },

  dayHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  dayHeaderTitle: { fontSize: 19, fontWeight: '800', color: Colors.textPrimary },
  dayHeaderSub: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  forecastChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: Colors.weatherBlueLight,
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 4,
  },
  forecastChipText: { fontSize: 12, fontWeight: '700', color: Colors.weatherBlueDark },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 10,
    ...Shadows.colored('rgba(31, 94, 36, 0.3)'),
  },
  addBtnText: { color: Colors.textWhite, fontSize: 13, fontWeight: '800' },

  taskList: { gap: 10 },
  taskCard: { flexDirection: 'row', alignItems: 'flex-start', padding: 14, gap: 12 },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  taskBody: { flex: 1, gap: 4 },
  taskTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  taskTitleDone: { color: Colors.textMuted, textDecorationLine: 'line-through' },
  taskMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  categoryDot: { width: 8, height: 8, borderRadius: 4 },
  taskMeta: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  aiTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.aiTagBg,
    borderRadius: Radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  aiTagText: { fontSize: 10, fontWeight: '800', color: Colors.aiTeal },
  taskNotes: { fontSize: 13, color: Colors.textMuted, lineHeight: 18 },

  emptyState: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: Spacing.xl,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.border,
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: Colors.textSecondary },
  emptyHint: { fontSize: 13, color: Colors.textMuted, textAlign: 'center', paddingHorizontal: 24 },

  modalBackdrop: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: Spacing.xl,
    paddingBottom: 34,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.border,
    marginBottom: Spacing.lg,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm },
  sheetTitle: { flex: 1, fontSize: 19, fontWeight: '800', color: Colors.textPrimary },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.pillBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: Spacing.md,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1.2,
    borderColor: Colors.border,
    backgroundColor: Colors.cardSubtle,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  notesInput: { minHeight: 64, textAlignVertical: 'top' },
  chipRow: { gap: 8, paddingRight: 8 },
  chipRowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.2,
    borderColor: Colors.border,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: Colors.card,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary },
  chipTextActive: { color: Colors.textWhite },
  row: { flexDirection: 'row', gap: Spacing.md },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: Colors.border,
    backgroundColor: Colors.cardSubtle,
    borderRadius: Radius.md,
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  reminderPill: { marginTop: Spacing.md },
  sheetActions: { flexDirection: 'row', gap: 10, marginTop: Spacing.lg },
  deleteBtn: {
    width: 52,
    borderRadius: Radius.md,
    backgroundColor: Colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 15,
  },
  saveBtnDisabled: { opacity: 0.5 },
  saveBtnText: { color: Colors.textWhite, fontSize: 15, fontWeight: '800' },
})
);
