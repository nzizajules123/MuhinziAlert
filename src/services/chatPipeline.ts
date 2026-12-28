/**
 * What happens when the farmer sends a question or a plant photo to the AI. Shared by the
 * chat screen (online) and the offline queue (messages sent without internet go out later).
 */
import { t } from '@/constants/i18n';
import { FarmAgentTools, runFarmAgent } from '@/services/farmAgent';
import {
  completeFollowUp,
  createFollowUp,
  FollowUp,
  needsFollowUp,
  setFollowUpTask,
} from '@/services/followUps';
import { diagnosePlant, diagnosisToText, PlantPhoto, savePlantScan, uploadPlantPhoto } from '@/services/plantDoctor';
import { AlertItem, ChatMessage, FarmProfile, PlantDiagnosis, ScannerDomain, WeatherData } from '@/types/app';

export interface ChatContext {
  profile: FarmProfile;
  weather: WeatherData;
  alerts: AlertItem[];
  detail: 'short' | 'detailed';
  tools: FarmAgentTools;
}

let seq = 0;
export const chatMsgId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

const L = (lang: FarmProfile['language'], en: string, rw: string, fr: string) => (lang === 'rw' ? rw : lang === 'fr' ? fr : en);

export async function answerQuestion(question: string, history: ChatMessage[], ctx: ChatContext): Promise<ChatMessage> {
  const res = await runFarmAgent({
    question,
    profile: ctx.profile,
    weather: ctx.weather,
    history: history.filter((m) => !m.id.startsWith('init') && !m.pending),
    alerts: ctx.alerts,
    detail: ctx.detail,
    tools: ctx.tools,
  });
  return {
    id: chatMsgId('a'),
    role: 'assistant',
    text: res.text,
    timestamp: 'Now',
    live: res.poweredByGemini,
    actions: res.actions,
  };
}

export interface PhotoAnswer {
  /** Hosted photo link (ImgBB) when the upload worked */
  imageUrl?: string;
  diagnosis: PlantDiagnosis | null;
  reply: ChatMessage;
  /** New follow-up created for this diagnosis */
  followUp?: FollowUp;
}

/**
 * Upload + AI diagnosis at the same time, save the scan for neighbour alerts, and plan a
 * follow-up photo in 3 days when the plant is sick. `followUp` = this photo is that follow-up.
 */
export async function answerPhoto(params: {
  photo: PlantPhoto;
  note?: string;
  chatId: string;
  ctx: ChatContext;
  followUp?: FollowUp | null;
  domain?: ScannerDomain;
}): Promise<PhotoAnswer> {
  const { photo, note, chatId, ctx, followUp, domain } = params;
  const lang = ctx.profile.language;

  const [uploaded, diagnosis] = await Promise.all([
    uploadPlantPhoto(photo).catch(() => null),
    diagnosePlant({
      photo,
      profile: ctx.profile,
      weather: ctx.weather,
      note,
      domain,
      previous: followUp ? { diagnosis: followUp.previous, date: followUp.diagnosedOn } : undefined,
    }),
  ]);

  if (!diagnosis) {
    return {
      imageUrl: uploaded?.displayUrl,
      diagnosis: null,
      reply: { id: chatMsgId('a'), role: 'assistant', text: t(lang).plantDiagFailed, timestamp: 'Now' },
    };
  }

  // Only the follow-up check gets a "better / same / worse" verdict
  const result: PlantDiagnosis = followUp ? diagnosis : { ...diagnosis, progress: undefined, progressNote: undefined };
  if (uploaded) savePlantScan({ profile: ctx.profile, image: uploaded, diagnosis: result, chatId, domain });

  if (followUp) {
    await completeFollowUp(followUp.id, result.progress ?? 'unknown');
    if (followUp.taskId) await ctx.tools.toggleTaskDone(followUp.taskId, true).catch(() => null);
  }

  let created: FollowUp | undefined;
  if (needsFollowUp(result)) {
    created = await createFollowUp({ chatId, diagnosis: result, imageUrl: uploaded?.displayUrl });
    const [task] = await ctx.tools.addTasks([
      {
        title: L(
          lang,
          `Re-check ${result.plant}: take a new photo`,
          `Ongera usuzume ${result.plant}: fata indi foto`,
          `Revérifier ${result.plant} : nouvelle photo`
        ),
        date: created.dueDate,
        time: '08:00',
        category: 'scouting',
        crop: result.plant,
        notes: L(
          lang,
          `${result.problem}. Take a new photo of the same plant to see if the treatment is working.`,
          `${result.problem}. Fata ifoto nshya y'icyo gihingwa urebe niba umuti uri gukora.`,
          `${result.problem}. Prenez une nouvelle photo de la même plante pour voir si le traitement marche.`
        ),
        link: `/advisor?followup=${created.id}`,
        source: 'ai',
      },
    ]).catch(() => []);
    if (task) await setFollowUpTask(created.id, task.id);
  }

  return {
    imageUrl: uploaded?.displayUrl,
    diagnosis: result,
    followUp: created,
    reply: {
      id: chatMsgId('a'),
      role: 'assistant',
      text: diagnosisToText(result, lang),
      timestamp: 'Now',
      live: true,
      diagnosis: result,
    },
  };
}
