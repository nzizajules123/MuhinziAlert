/**
 * Farm Agent: the AI advisor can now ACT on the farmer's calendar through
 * Gemini function calling (add / complete / reschedule / delete tasks, plan the week).
 * Without a Gemini key or network it falls back to an offline assistant that still
 * understands "plan my week" and "remind me to …".
 */
import { buildCompanionPrompt } from '@/services/companion';
import {
  buildRichSystemContext,
  GEMINI_MODELS,
  getSmartFallbackReply,
  isGeminiConfigured,
  requestGemini,
} from '@/services/gemini';
import {
  addDaysISO,
  buildRuleBasedWeekPlan,
  dedupeDrafts,
  formatDayLabel,
  isTaskCategory,
  isValidISODate,
  isValidTime,
  TASK_CATEGORIES,
  todayISO,
} from '@/services/farmTasks';
import {
  addRecord,
  COST_CATEGORIES,
  CostCategory,
  diaryContextForAi,
  diaryStore,
  formatKg,
  formatRwf,
  plotForCrop,
} from '@/services/farmDiary';
import { addNote, loadNotes, removeNote } from '@/services/storage';
import {
  AgentAction,
  AlertItem,
  ChatMessage,
  FarmProfile,
  FarmTask,
  LanguageCode,
  TaskCategory,
  WeatherData,
} from '@/types/app';

export type AgentTaskDraft = Omit<
  FarmTask,
  'id' | 'done' | 'createdAt' | 'notificationId' | 'source'
> & { source?: FarmTask['source'] };

export interface FarmAgentTools {
  getTasks: () => FarmTask[];
  addTasks: (drafts: AgentTaskDraft[]) => Promise<FarmTask[]>;
  toggleTaskDone: (id: string, done?: boolean) => Promise<FarmTask | null>;
  deleteTask: (id: string) => Promise<FarmTask | null>;
  updateTask: (id: string, patch: Partial<AgentTaskDraft>) => Promise<FarmTask | null>;
}

export interface FarmAgentResult {
  text: string;
  poweredByGemini: boolean;
  actions: AgentAction[];
}

type Part = Record<string, unknown>;
type Turn = { role: string; parts: Part[] };

const L = (lang: LanguageCode, en: string, rw: string, fr: string) =>
  lang === 'rw' ? rw : lang === 'fr' ? fr : en;

export const FARM_TOOL_DECLARATIONS = [
      {
        name: 'add_farm_task',
        description:
          "Add one task or reminder to the farmer's calendar. The farmer gets a phone reminder at that time. Call once per task.",
        parameters: {
          type: 'OBJECT',
          properties: {
            title: { type: 'STRING', description: 'Short action, e.g. "Apply compost to beans"' },
            date: { type: 'STRING', description: 'Day as YYYY-MM-DD, resolved from TODAY' },
            time: { type: 'STRING', description: 'Optional 24h time HH:mm, e.g. 07:00' },
            category: { type: 'STRING', enum: [...TASK_CATEGORIES] },
            crop: { type: 'STRING', description: 'Optional crop name' },
            notes: { type: 'STRING', description: 'Optional one-line reason or advice' },
          },
          required: ['title', 'date', 'category'],
        },
      },
      {
        name: 'complete_farm_task',
        description: 'Mark a calendar task as done using its id.',
        parameters: {
          type: 'OBJECT',
          properties: { task_id: { type: 'STRING' } },
          required: ['task_id'],
        },
      },
      {
        name: 'reschedule_farm_task',
        description: 'Move a task to another day or time (for example because of heavy rain).',
        parameters: {
          type: 'OBJECT',
          properties: {
            task_id: { type: 'STRING' },
            date: { type: 'STRING', description: 'YYYY-MM-DD' },
            time: { type: 'STRING', description: 'Optional HH:mm' },
          },
          required: ['task_id', 'date'],
        },
      },
      {
        name: 'delete_farm_task',
        description: 'Remove a task from the calendar using its id.',
        parameters: {
          type: 'OBJECT',
          properties: { task_id: { type: 'STRING' } },
          required: ['task_id'],
        },
      },
      {
        name: 'remember_note',
        description:
          "Save something important the farmer mentioned (a problem, plan, goal, purchase or decision) so you can follow up later.",
        parameters: {
          type: 'OBJECT',
          properties: { text: { type: 'STRING', description: 'Short note, e.g. "Beans in lower field have yellow leaves"' } },
          required: ['text'],
        },
      },
      {
        name: 'forget_note',
        description: 'Remove a saved note when it is solved or no longer relevant (use its id or a few words of it).',
        parameters: {
          type: 'OBJECT',
          properties: { note: { type: 'STRING', description: 'The note id, or words from the note' } },
          required: ['note'],
        },
      },
      {
        name: 'add_farm_record',
        description:
          "Write money spent, a harvest or a sale into the farmer's farm diary (for example \"I spent 20,000 on fertilizer for beans\", \"we harvested 300 kg of maize\", \"sold 100 kg of beans for 90,000\"). Call it straight away when they tell you such a fact.",
        parameters: {
          type: 'OBJECT',
          properties: {
            kind: { type: 'STRING', enum: ['cost', 'harvest', 'sale'] },
            crop: { type: 'STRING', description: 'Crop the record is for, in English if possible (e.g. beans, maize)' },
            plot_name: { type: 'STRING', description: 'Optional plot/field name the farmer used' },
            amount_rwf: { type: 'NUMBER', description: 'Money in Rwandan francs (cost or sale)' },
            quantity_kg: { type: 'NUMBER', description: 'Kilograms harvested or sold' },
            category: { type: 'STRING', enum: [...COST_CATEGORIES], description: 'For costs' },
            date: { type: 'STRING', description: 'YYYY-MM-DD, default today' },
            note: { type: 'STRING' },
          },
          required: ['kind', 'crop'],
        },
      },
      {
        name: 'plan_week',
        description:
          'Create a weather-aware 7-day work plan (planting, fertilizer, weeding, drainage, field checks) and add it to the calendar.',
        parameters: {
          type: 'OBJECT',
          properties: { focus: { type: 'STRING', description: 'Optional crop or goal to focus on' } },
        },
      },
];

const AGENT_TOOLS = [{ functionDeclarations: FARM_TOOL_DECLARATIONS }];

async function callGeminiRaw(
  payload: Record<string, unknown>,
  preferredModel?: string
): Promise<{ content: Turn; model: string } | null> {
  if (!isGeminiConfigured()) return null;
  const models = preferredModel ? [preferredModel] : GEMINI_MODELS;

  for (const model of models) {
    try {
      const data = await requestGemini(model, payload, 22000);
      if (!data) continue;
      const parts = data?.candidates?.[0]?.content?.parts;
      if (Array.isArray(parts) && parts.length > 0) {
        return { content: { role: 'model', parts }, model };
      }
    } catch {
      // try next model
    }
  }
  return null;
}

const textOf = (parts: Part[]) =>
  parts
    .map((p) => (typeof p.text === 'string' && !p.thought ? p.text : ''))
    .join('')
    .trim();

function normalizeCategory(value: unknown): TaskCategory {
  return isTaskCategory(value) ? value : 'other';
}

function describeTask(task: FarmTask, lang: LanguageCode): string {
  return `${task.title} · ${formatDayLabel(task.date, lang)}${task.time ? ` ${task.time}` : ''}`;
}

export interface ToolContext {
  tools: FarmAgentTools;
  profile: FarmProfile;
  weather: WeatherData;
  actions: AgentAction[];
}

/** Runs one tool call against the calendar and records what happened. */
export async function executeAgentTool(
  name: string,
  args: Record<string, unknown>,
  ctx: ToolContext
): Promise<Record<string, unknown>> {
  const { tools, profile, weather, actions } = ctx;
  const lang = profile.language;

  switch (name) {
    case 'add_farm_task': {
      const title = String(args.title ?? '').trim().slice(0, 90);
      if (!title) return { ok: false, error: 'title is required' };
      const date = isValidISODate(args.date) ? args.date : addDaysISO(todayISO(), 1);
      const [task] = await tools.addTasks([
        {
          title,
          date,
          time: isValidTime(args.time) ? args.time : undefined,
          category: normalizeCategory(args.category),
          crop: typeof args.crop === 'string' ? args.crop : undefined,
          notes: typeof args.notes === 'string' ? args.notes.slice(0, 160) : undefined,
          source: 'ai',
        },
      ]);
      actions.push({ kind: 'task_added', label: describeTask(task, lang), taskIds: [task.id] });
      return { ok: true, task_id: task.id, date: task.date, reminder_set: Boolean(task.notificationId) };
    }
    case 'complete_farm_task': {
      const task = await tools.toggleTaskDone(String(args.task_id ?? ''), true);
      if (!task) return { ok: false, error: 'task not found' };
      actions.push({ kind: 'task_completed', label: task.title, taskIds: [task.id] });
      return { ok: true };
    }
    case 'reschedule_farm_task': {
      if (!isValidISODate(args.date)) return { ok: false, error: 'date must be YYYY-MM-DD' };
      const task = await tools.updateTask(String(args.task_id ?? ''), {
        date: args.date,
        ...(isValidTime(args.time) ? { time: args.time } : {}),
      });
      if (!task) return { ok: false, error: 'task not found' };
      actions.push({ kind: 'task_added', label: describeTask(task, lang), taskIds: [task.id] });
      return { ok: true, date: task.date };
    }
    case 'delete_farm_task': {
      const task = await tools.deleteTask(String(args.task_id ?? ''));
      if (!task) return { ok: false, error: 'task not found' };
      actions.push({ kind: 'task_deleted', label: task.title, taskIds: [task.id] });
      return { ok: true };
    }
    case 'plan_week': {
      const drafts = dedupeDrafts(buildRuleBasedWeekPlan(profile, weather), tools.getTasks());
      const created = await tools.addTasks(drafts.map((d) => ({ ...d, source: 'ai' as const })));
      if (created.length > 0) {
        actions.push({
          kind: 'plan_created',
          label: String(created.length),
          taskIds: created.map((t) => t.id),
        });
      }
      return { ok: true, added: created.map((t) => ({ id: t.id, date: t.date, title: t.title })) };
    }
    case 'add_farm_record': {
      const kind = args.kind === 'harvest' || args.kind === 'sale' ? args.kind : 'cost';
      const crop = String(args.crop ?? '').trim().slice(0, 40);
      if (!crop) return { ok: false, error: 'crop is required' };
      const amount = Number(args.amount_rwf);
      const qty = Number(args.quantity_kg);
      if (kind !== 'harvest' && !(amount > 0)) return { ok: false, error: 'amount_rwf is required' };
      if (kind === 'harvest' && !(qty > 0)) return { ok: false, error: 'quantity_kg is required' };
      const plot = await plotForCrop(crop, typeof args.plot_name === 'string' ? args.plot_name.slice(0, 40) : undefined);
      const category = COST_CATEGORIES.includes(args.category as CostCategory) ? (args.category as CostCategory) : 'other';
      const record = await addRecord({
        plotId: plot.id,
        date: isValidISODate(args.date) ? args.date : todayISO(),
        kind,
        category: kind === 'cost' ? category : undefined,
        amount: amount > 0 ? Math.round(amount) : undefined,
        quantityKg: qty > 0 ? qty : undefined,
        note: typeof args.note === 'string' ? args.note.slice(0, 120) : undefined,
      });
      const what =
        kind === 'harvest'
          ? formatKg(qty)
          : `${formatRwf(amount)}${qty > 0 ? ` · ${formatKg(qty)}` : ''}`;
      actions.push({ kind: 'record_added', label: `${plot.name}: ${what}`, taskIds: [record.id] });
      return { ok: true, plot: plot.name, record_id: record.id };
    }
    case 'remember_note': {
      const text = String(args.text ?? '').trim();
      if (!text) return { ok: false, error: 'text is required' };
      const note = await addNote(text);
      return { ok: true, note_id: note.id };
    }
    case 'forget_note': {
      const note = await removeNote(String(args.note ?? ''));
      return note ? { ok: true } : { ok: false, error: 'note not found' };
    }
    default:
      return { ok: false, error: `unknown tool ${name}` };
  }
}

// ---------- Offline assistant ----------

const PLAN_WORDS = ['plan', 'week', 'gahunda', 'icyumweru', 'planifie', 'semaine', 'programme'];
const REMIND_WORDS = ['remind', 'add task', 'add a task', 'schedule', 'ibutsa', 'ongeraho', 'rappelle', 'ajoute'];

function guessCategory(text: string): TaskCategory {
  const q = text.toLowerCase();
  if (/(fertili|compost|manure|ifumbire|engrais|fumier)/.test(q)) return 'fertilizer';
  if (/(weed|bagara|désherb|desherb)/.test(q)) return 'weeding';
  if (/(spray|pesticide|umuti|traite|pulvéris)/.test(q)) return 'spraying';
  if (/(water|irrigat|uhira|arros)/.test(q)) return 'irrigation';
  if (/(harvest|sarura|récolt|recolt)/.test(q)) return 'harvest';
  if (/(plant|sow|semer|semis|\btera\b)/.test(q)) return 'planting';
  if (/(check|inspect|scout|genzura|inspecter)/.test(q)) return 'scouting';
  return 'other';
}

function guessDate(text: string): string {
  const q = text.toLowerCase();
  const today = todayISO();
  if (/(today|uyu munsi|aujourd)/.test(q)) return today;
  const names: string[][] = [
    ['sunday', 'dimanche', 'cyumweru'],
    ['monday', 'lundi', 'mbere'],
    ['tuesday', 'mardi', 'kabiri'],
    ['wednesday', 'mercredi', 'gatatu'],
    ['thursday', 'jeudi', 'kane'],
    ['friday', 'vendredi', 'gatanu'],
    ['saturday', 'samedi', 'gatandatu'],
  ];
  const idx = names.findIndex((aliases) => aliases.some((a) => q.includes(a)));
  if (idx >= 0) {
    const diff = (idx - new Date().getDay() + 7) % 7 || 7;
    return addDaysISO(today, diff);
  }
  return addDaysISO(today, 1);
}

async function runOfflineAgent(
  question: string,
  profile: FarmProfile,
  weather: WeatherData,
  tools: FarmAgentTools
): Promise<FarmAgentResult> {
  const q = question.toLowerCase();
  const lang = profile.language;
  const actions: AgentAction[] = [];
  const ctx: ToolContext = { tools, profile, weather, actions };

  if (PLAN_WORDS.some((k) => q.includes(k))) {
    await executeAgentTool('plan_week', {}, ctx);
    const count = actions[0]?.taskIds.length ?? 0;
    const text =
      count === 0
        ? L(
            lang,
            'Your week plan is already in your calendar, nothing new to add.',
            "Gahunda y'iki cyumweru isanzwe iri kuri kalendari yawe.",
            'Votre plan de la semaine est déjà dans le calendrier.'
          )
        : L(
            lang,
            `I planned ${count} tasks around the 7-day forecast and added them to your farm calendar with reminders.`,
            `Nateguye imirimo ${count} hashingiwe ku iteganyagihe ry'iminsi 7, nyishyira kuri kalendari yawe.`,
            `J'ai planifié ${count} tâches selon la météo des 7 prochains jours, avec rappels.`
          );
    return { text, poweredByGemini: false, actions };
  }

  if (REMIND_WORDS.some((k) => q.includes(k))) {
    const cleaned = question
      .replace(/^(please\s+)?(remind me to|remind me|add (a )?task( to)?|schedule|ibutsa|rappelle-moi de|ajoute)\s*/i, '')
      .trim();
    const title = (cleaned || question).replace(/^./, (c) => c.toUpperCase()).slice(0, 80);
    await executeAgentTool(
      'add_farm_task',
      { title, date: guessDate(question), category: guessCategory(question), time: '07:00' },
      ctx
    );
    const label = actions[0]?.label ?? title;
    return {
      text: L(
        lang,
        `Done! Added to your calendar: ${label}. I'll remind you on your phone.`,
        `Byakozwe! Nashyize kuri kalendari: ${label}. Nzakwibutsa kuri telefoni.`,
        `C'est fait ! Ajouté au calendrier : ${label}. Je vous le rappellerai.`
      ),
      poweredByGemini: false,
      actions,
    };
  }

  return { text: getSmartFallbackReply(question, profile, weather), poweredByGemini: false, actions };
}

// ---------- Public API ----------

/**
 * The upgraded advisor: answers with full farm context (profile, live forecast,
 * climate zone, calendar, alerts) and can take actions on the calendar.
 */
export async function runFarmAgent(params: {
  question: string;
  profile: FarmProfile;
  weather: WeatherData;
  history: ChatMessage[];
  alerts: AlertItem[];
  tools: FarmAgentTools;
  detail: 'short' | 'detailed';
}): Promise<FarmAgentResult> {
  const { question, profile, weather, history, alerts, tools, detail } = params;

  if (!isGeminiConfigured()) {
    return runOfflineAgent(question, profile, weather, tools);
  }

  const systemInstruction = buildCompanionPrompt({
    profile,
    weather,
    tasks: tools.getTasks(),
    alerts,
    notes: await loadNotes(),
    diary: diaryContextForAi(await diaryStore.load()),
    mode: 'text',
    detail,
  });
  const contents: Turn[] = history
    .filter((m) => m.text)
    .slice(-10)
    .map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] }));
  contents.push({ role: 'user', parts: [{ text: question }] });

  const actions: AgentAction[] = [];
  const ctx: ToolContext = { tools, profile, weather, actions };
  let model: string | undefined;

  for (let round = 0; round < 5; round++) {
    const result = await callGeminiRaw(
      {
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents,
        tools: AGENT_TOOLS,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: detail === 'detailed' ? 1600 : 900,
        },
      },
      model
    );
    if (!result) break;
    model = result.model;

    const calls = result.content.parts
      .map((p) => p.functionCall as { name?: string; args?: Record<string, unknown> } | undefined)
      .filter((c): c is { name: string; args?: Record<string, unknown> } => Boolean(c?.name));

    if (calls.length === 0) {
      const text = textOf(result.content.parts);
      if (text) return { text, poweredByGemini: true, actions };
      break;
    }

    // Send the model turn back exactly as returned (it may carry thought signatures).
    contents.push(result.content);
    const responses: Part[] = [];
    for (const call of calls) {
      const response = await executeAgentTool(call.name, call.args ?? {}, ctx);
      responses.push({ functionResponse: { name: call.name, response } });
    }
    contents.push({ role: 'user', parts: responses });
  }

  if (actions.length > 0) {
    return {
      text: L(
        profile.language,
        'Done. Check your farm calendar.',
        'Byakozwe. Reba kalendari yawe.',
        "C'est fait. Consultez votre calendrier."
      ),
      poweredByGemini: true,
      actions,
    };
  }
  return runOfflineAgent(question, profile, weather, tools);
}

/** "Plan my week" button: Gemini JSON plan when available, else the rule-based plan. */
export async function generateWeekPlanDrafts(
  profile: FarmProfile,
  weather: WeatherData,
  existing: FarmTask[]
): Promise<{ drafts: AgentTaskDraft[]; poweredByGemini: boolean }> {
  const fallback = () => ({
    drafts: dedupeDrafts(buildRuleBasedWeekPlan(profile, weather), existing).map((d) => ({
      ...d,
      source: 'ai' as const,
    })),
    poweredByGemini: false,
  });
  if (!isGeminiConfigured()) return fallback();

  const today = todayISO();
  const lastDay = addDaysISO(today, 7);
  const languageName =
    profile.language === 'rw' ? 'Kinyarwanda' : profile.language === 'fr' ? 'French' : 'English';
  const openTasks =
    existing
      .filter((t) => !t.done && t.date >= today)
      .map((t) => `${t.date} ${t.category}: ${t.title}`)
      .join('; ') || 'none';

  const result = await callGeminiRaw({
    system_instruction: {
      parts: [
        {
          text:
            buildRichSystemContext(profile, weather) +
            ` TODAY is ${today}. Existing open tasks: ${openTasks}.` +
            ` Create a practical 7-day farm work plan (4 to 7 tasks, dates ${today}..${lastDay}) for the farmer's crops that fits the daily forecast.` +
            ` Do not duplicate existing tasks. Write titles and notes in ${languageName}.`,
        },
      ],
    },
    contents: [{ role: 'user', parts: [{ text: 'Plan my farm work for the next 7 days.' }] }],
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 1400,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            title: { type: 'STRING' },
            date: { type: 'STRING' },
            time: { type: 'STRING' },
            category: { type: 'STRING', enum: [...TASK_CATEGORIES] },
            crop: { type: 'STRING' },
            notes: { type: 'STRING' },
          },
          required: ['title', 'date', 'category'],
        },
      },
    },
  });

  const raw = result ? textOf(result.content.parts) : '';
  if (!raw) return fallback();
  try {
    const parsed = JSON.parse(raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim()) as Part[];
    const drafts: AgentTaskDraft[] = parsed
      .filter((p) => isValidISODate(p.date) && p.date >= today && p.date <= lastDay && p.title)
      .slice(0, 8)
      .map((p) => ({
        title: String(p.title).slice(0, 90),
        date: p.date as string,
        time: isValidTime(p.time) ? p.time : undefined,
        category: normalizeCategory(p.category),
        crop: typeof p.crop === 'string' ? p.crop : undefined,
        notes: typeof p.notes === 'string' ? p.notes.slice(0, 160) : undefined,
        source: 'ai' as const,
      }));
    const unique = dedupeDrafts(drafts, existing);
    return unique.length > 0 ? { drafts: unique, poweredByGemini: true } : fallback();
  } catch {
    return fallback();
  }
}
