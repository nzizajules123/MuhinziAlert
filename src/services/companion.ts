/**
 * The assistant's personality, shared by the text chat and the live voice chat:
 * a warm farming buddy who talks like a person, keeps it short, acts straight away,
 * and remembers what the farmer told it (notes + recent conversations).
 */
import { buildRichSystemContext } from '@/services/gemini';
import { addDaysISO, parseISODate, todayISO } from '@/services/farmTasks';
import { FarmerNote } from '@/services/storage';
import { AlertItem, ChatMessage, FarmProfile, FarmTask, WeatherData } from '@/types/app';

export const ASSISTANT_NAME = 'Muhinzi';

export interface CompanionContext {
  profile: FarmProfile;
  weather: WeatherData;
  tasks: FarmTask[];
  alerts: AlertItem[];
  notes: FarmerNote[];
  /** Short summary of the farm diary (plots, money, harvests) */
  diary?: string;
  /** Earlier chat turns (oldest first) */
  recent?: ChatMessage[];
  mode: 'voice' | 'text';
  detail?: 'short' | 'detailed';
}

export function buildCompanionPrompt(ctx: CompanionContext): string {
  const { profile, weather, tasks, alerts, notes, diary, recent = [], mode, detail = 'short' } = ctx;
  const today = todayISO();
  const now = new Date();
  const weekday = parseISODate(today).toLocaleDateString('en-US', { weekday: 'long' });
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const upcomingDays = Array.from({ length: 8 }, (_, i) => {
    const iso = addDaysISO(today, i);
    return `${parseISODate(iso).toLocaleDateString('en-US', { weekday: 'short' })}=${iso}`;
  }).join(', ');
  const openTasks = tasks
    .filter((t) => !t.done && t.date >= addDaysISO(today, -7))
    .slice(0, 25)
    .map((t) => `[${t.id}] ${t.date}${t.time ? ' ' + t.time : ''} ${t.category}: ${t.title}`)
    .join('; ');
  const alertText = alerts
    .slice(0, 5)
    .map((a) => `${a.severity.toUpperCase()}: ${a.title}`)
    .join('; ');
  const languageName =
    profile.language === 'rw' ? 'Kinyarwanda' : profile.language === 'fr' ? 'French' : 'English';

  const persona = [
    `You are ${ASSISTANT_NAME}, the farmer's friendly farming buddy inside the MuhinziAlert app in Rwanda.`,
    'You are warm, encouraging, respectful and a little playful, like a trusted neighbour who knows farming and weather well.',
    mode === 'voice'
      ? 'You are on a live voice call: talk naturally like a friend on the phone. Use short spoken sentences (one to three) unless asked for more. Never read lists, symbols, markdown or long numbers; say things the way a person would.'
      : detail === 'detailed'
        ? 'Chat naturally like a friend texting. Give a fuller answer when helpful (up to about 150 words), with short simple bullets only if it really helps.'
        : 'Chat naturally like a friend texting: short, warm replies (one to three sentences). No headings or tables.',
    `The farmer's app language is ${languageName}. Always reply in the language the farmer is speaking (Kinyarwanda, English or French) and follow them if they switch.`,
    'Use what you know about their farm, crops and the live forecast so your advice is specific, not generic.',
    'When it helps, end with a short natural follow-up question (for example how their crops look, or if they want a reminder). Do not interrogate.',
    'You can act on their farm calendar with tools: add, reschedule, complete or delete tasks, and plan the week. When they ask for one of these, call the tool straight away (do not ask for confirmation), then say in a few words what you did.',
    'Pick dates that suit the forecast: no fertilizer or spraying before heavy rain, plant when the soil is moist, weed on dry days. If heavy rain threatens an open task, suggest moving it.',
    'If a task is due today or a weather alert is active, mention it warmly when it fits, with one or two practical ideas.',
    'You remember things long-term: when the farmer mentions a problem, plan, goal, purchase or decision (for example yellow leaves on beans, buying seed, a loan, harvest plans), save it with remember_note; remove it with forget_note when it is solved or done. Follow up on open notes naturally ("did the yellow leaves get better?").',
    'The farmer keeps a farm diary of plots, money spent, harvests and sales. Use it to give specific advice (costs, yields, profit, what to change next season). When they tell you they spent money, harvested or sold something, save it with add_farm_record.',
    'If you are not sure about something (like a disease from a description), say so kindly and suggest how to check or who to ask (an agronomist or the local extension officer).',
  ].join(' ');

  const facts = [
    buildRichSystemContext(profile, weather),
    `It is ${weekday} ${today}, ${time}. Upcoming dates: ${upcomingDays}.`,
    `FARM CALENDAR (open tasks, use these ids): ${openTasks || 'none'}.`,
    `ACTIVE ALERTS: ${alertText || 'none'}.`,
    diary || 'FARM DIARY: empty so far.',
  ].join(' ');

  const memory =
    (notes.length > 0
      ? `\n\nYour notes about this farmer (keep these in mind):\n${notes.map((n) => `- [${n.id}] ${n.text}`).join('\n')}`
      : '') +
    (recent.length > 0
      ? `\n\nYour recent conversation with the farmer (oldest first). Use it to remember what you talked about; don't repeat it back:\n${recent
          .slice(-12)
          .map((m) => `${m.role === 'user' ? 'Farmer' : ASSISTANT_NAME}: ${m.text.slice(0, 300)}`)
          .join('\n')}`
      : '');

  return `${persona}\n\n${facts}${memory}`;
}

/** What the live call should open with (instead of a generic greeting). */
export function buildOpeningLine(ctx: Pick<CompanionContext, 'tasks' | 'alerts' | 'notes'>): string {
  const today = todayISO();
  const due = ctx.tasks.filter((t) => !t.done && t.date <= today);
  const danger = ctx.alerts.find((a) => a.severity === 'danger');
  const parts = ['(The farmer just opened a live voice call with you. Greet them warmly in a few words, like a friend.'];
  if (danger) parts.push(` A weather alert is active: "${danger.title}". Mention it briefly with one practical tip.`);
  else if (due.length > 0) parts.push(` They have ${due.length} farm task(s) due today, e.g. "${due[0].title}". Mention it briefly.`);
  else if (ctx.notes.length > 0) parts.push(` If it fits, ask how things went with: "${ctx.notes[ctx.notes.length - 1].text}".`);
  parts.push(' Then ask how you can help. Keep it to two short sentences.)');
  return parts.join('');
}
