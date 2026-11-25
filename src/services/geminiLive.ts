/**
 * Live voice conversation with Gemini (Live API, speech to speech) — same approach as
 * the Windows notch: the microphone streams to Gemini, which answers out loud right
 * away, with live captions for both sides. Gemini notices when you stop talking.
 * While it speaks the mic sends silence (half-duplex) so it doesn't hear itself; tap
 * to interrupt. Calendar tools run during the call. Long calls resume automatically.
 *
 * Needs a native build (react-native-audio-api); not available on web / Expo Go.
 * Auth: the backend hands out a single-use Live token, so the Gemini key never ships in the app.
 */
import { Platform } from 'react-native';
import {
  AudioBufferQueueSourceNode,
  AudioContext,
  AudioManager,
  AudioRecorder,
} from 'react-native-audio-api';

import { backendJson, isBackendConfigured } from '@/services/backend';

export type LiveState = 'off' | 'connecting' | 'listening' | 'speaking';

export interface LiveCallbacks {
  onState: (state: LiveState, error?: string) => void;
  /** What the farmer said (grows while they talk) */
  onUserText: (text: string) => void;
  /** What the assistant is saying (grows while it speaks) */
  onModelText: (text: string) => void;
  /** One finished exchange */
  onExchange: (user: string, model: string) => void;
  /** Runs a tool the model asked for; returns the result object */
  onToolCall: (name: string, args: Record<string, unknown>) => Promise<Record<string, unknown>>;
  /** Loudness 0..1 of the farmer's mic (source 'mic') or the assistant's voice ('ai'), ~10x per second */
  onLevel?: (level: number, source: 'mic' | 'ai') => void;
}

/** Root-mean-square loudness of a float buffer, mapped to 0..1 for the UI. */
function loudness(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i += 4) sum += samples[i] * samples[i];
  const rms = Math.sqrt(sum / Math.ceil(samples.length / 4));
  return Math.min(1, rms * 6);
}

const MIC_RATE = 16000;
const SPEAKER_RATE = 24000;
const IDLE_LIMIT_MS = 90_000;
// Token-authenticated Live endpoint (the normal endpoint refuses tokens)
const WS_URL =
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained';

export function isLiveVoiceSupported(): boolean {
  return Platform.OS !== 'web' && isBackendConfigured();
}

interface LiveToken {
  token: string;
  model: string;
  expiresAt: string;
}

// ---------- small binary helpers (no extra dependencies) ----------

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_LOOKUP = (() => {
  const t = new Uint8Array(128);
  for (let i = 0; i < B64.length; i++) t[B64.charCodeAt(i)] = i;
  return t;
})();

function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + B64[n & 63];
  }
  if (i < bytes.length) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    out += i + 1 < bytes.length ? B64[(n >> 6) & 63] + '=' : '==';
  }
  return out;
}

function base64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const n =
      (B64_LOOKUP[clean.charCodeAt(i)] << 18) |
      (B64_LOOKUP[clean.charCodeAt(i + 1)] << 12) |
      ((B64_LOOKUP[clean.charCodeAt(i + 2)] ?? 0) << 6) |
      (B64_LOOKUP[clean.charCodeAt(i + 3)] ?? 0);
    if (o < out.length) out[o++] = (n >> 16) & 255;
    if (o < out.length && i + 2 < clean.length) out[o++] = (n >> 8) & 255;
    if (o < out.length && i + 3 < clean.length) out[o++] = n & 255;
  }
  return out.subarray(0, o);
}

/** UTF-8 decode (captions can contain accents). */
function utf8Decode(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; ) {
    const b = bytes[i++];
    if (b < 0x80) out += String.fromCharCode(b);
    else if (b < 0xe0) out += String.fromCharCode(((b & 0x1f) << 6) | (bytes[i++] & 0x3f));
    else if (b < 0xf0)
      out += String.fromCharCode(((b & 0x0f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f));
    else {
      const cp =
        (((b & 0x07) << 18) | ((bytes[i++] & 0x3f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f)) -
        0x10000;
      out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
    }
  }
  return out;
}

function floatToPcm16(input: Float32Array, fromRate: number): Uint8Array {
  // Linear resample to 16 kHz if the device delivered another rate.
  const ratio = fromRate / MIC_RATE;
  const outLen = Math.max(1, Math.floor(input.length / ratio));
  const view = new DataView(new ArrayBuffer(outLen * 2));
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const i0 = Math.floor(pos);
    const frac = pos - i0;
    const s = (input[i0] ?? 0) * (1 - frac) + (input[i0 + 1] ?? input[i0] ?? 0) * frac;
    const clamped = Math.max(-1, Math.min(1, s));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }
  return new Uint8Array(view.buffer);
}

function pcm16ToFloat(bytes: Uint8Array): Float32Array<ArrayBuffer> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = new Float32Array(Math.floor(bytes.byteLength / 2));
  for (let i = 0; i < out.length; i++) out[i] = view.getInt16(i * 2, true) / 0x8000;
  return out;
}

// ---------- session ----------

export class LiveVoiceSession {
  private ws: WebSocket | null = null;
  private recorder: AudioRecorder | null = null;
  private ctx: AudioContext | null = null;
  private queue: AudioBufferQueueSourceNode | null = null;
  private pendingBuffers = 0;
  private muted = false;
  private dropModelAudio = false;
  private state: LiveState = 'off';
  private prompt = '';
  private opening: string | null = null;
  private tools: object[] = [];
  private voiceName = 'Kore';
  private resumeHandle: string | null = null;
  private auth: LiveToken | null = null;
  private resuming = false;
  private mutedUntil = 0;
  private lastActivity = 0;
  private idleTimer: ReturnType<typeof setInterval> | null = null;
  private userLine = '';
  private modelLine = '';
  private turnUser = '';

  constructor(private cb: LiveCallbacks) {}

  get active() {
    return this.state !== 'off';
  }

  private set(state: LiveState, error?: string) {
    if (this.state === state && !error) return;
    this.state = state;
    this.cb.onState(state, error);
  }

  async start(opts: { systemPrompt: string; opening?: string; tools?: object[]; voiceName?: string }) {
    if (this.active) return;
    this.prompt = opts.systemPrompt;
    this.opening = opts.opening ?? null;
    this.tools = opts.tools ?? [];
    this.voiceName = opts.voiceName ?? 'Kore';
    this.resumeHandle = null;
    this.auth = null;
    this.set('connecting');

    try {
      const permission = await AudioManager.requestRecordingPermissions();
      if (permission !== 'Granted') {
        this.set('off', 'microphone');
        return;
      }
      try {
        AudioManager.setSystemOptions({
          ios: { category: 'playAndRecord', mode: 'voiceChat', options: ['defaultToSpeaker', 'allowBluetoothHFP'] },
          android: { mode: 'inCommunication' },
        });
      } catch {
        // older Android: defaults are fine
      }
      await AudioManager.setAudioSessionActivity(true).catch(() => undefined);
      this.startAudio();
      await this.connect(null);
    } catch (err) {
      this.cleanup();
      this.set('off', err instanceof Error ? err.message : 'start failed');
    }
  }

  /** Stop the assistant talking (tap to interrupt). */
  interrupt() {
    this.queue?.clearBuffers();
    this.pendingBuffers = 0;
    this.dropModelAudio = true;
    this.mutedUntil = 0;
    if (this.state === 'speaking') this.set('listening');
  }

  /**
   * Send a typed message into the live conversation. `fromFarmer` makes it count as the
   * farmer's turn (shown as their caption and saved in the exchange); internal prompts don't.
   */
  say(text: string, fromFarmer = false) {
    if (fromFarmer) {
      this.queue?.clearBuffers();
      this.pendingBuffers = 0;
      this.modelLine = '';
      this.userLine = text;
      this.dropModelAudio = false;
      this.lastActivity = Date.now();
      this.cb.onUserText(text);
    }
    this.send({ clientContent: { turns: [{ role: 'user', parts: [{ text }] }], turnComplete: true } });
  }

  /** Mute the microphone (Gemini then hears silence). */
  setMuted(muted: boolean) {
    this.muted = muted;
  }

  stop() {
    if (!this.active) return;
    this.cleanup();
    this.set('off');
  }

  // ----- audio -----

  private startAudio() {
    this.ctx = new AudioContext({ sampleRate: SPEAKER_RATE, androidOutputProfile: 'voiceCommunication' });
    this.queue = this.ctx.createBufferQueueSource();
    this.queue.connect(this.ctx.destination);
    this.queue.onbufferended = ({ isLastBufferInQueue }) => {
      this.pendingBuffers = Math.max(0, this.pendingBuffers - 1);
      if (isLastBufferInQueue || this.pendingBuffers === 0) {
        this.pendingBuffers = 0;
        this.mutedUntil = Date.now() + 350; // let the room go quiet before listening again
        if (this.state === 'speaking') this.set('listening');
      }
    };
    this.queue.start(this.ctx.currentTime);

    this.recorder = new AudioRecorder({ androidInputPreset: 'voiceCommunication', iosVoiceProcessing: true });
    const silence = new Uint8Array(MIC_RATE / 10 * 2); // 100 ms of zeros
    this.recorder.onAudioReady(
      { sampleRate: MIC_RATE, bufferLength: MIC_RATE / 10, channelCount: 1 },
      ({ buffer }) => {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
        const talking = this.pendingBuffers > 0 || Date.now() < this.mutedUntil;
        const samples = buffer.getChannelData(0);
        if (!talking) this.cb.onLevel?.(this.muted ? 0 : loudness(samples), 'mic');
        const pcm = talking || this.muted ? silence : floatToPcm16(samples, buffer.sampleRate || MIC_RATE);
        this.send({ realtimeInput: { audio: { data: bytesToBase64(pcm), mimeType: 'audio/pcm;rate=16000' } } });
      }
    );
    this.recorder.start().then((r) => {
      if (r.status === 'error') {
        this.cleanup();
        this.set('off', r.message);
      }
    });

    this.lastActivity = Date.now();
    this.idleTimer = setInterval(() => {
      if (Date.now() - this.lastActivity > IDLE_LIMIT_MS) this.stop();
    }, 5000);
  }

  private playPcm(bytes: Uint8Array) {
    if (!this.ctx || !this.queue || this.dropModelAudio) return;
    const samples = pcm16ToFloat(bytes);
    if (samples.length === 0) return;
    this.cb.onLevel?.(loudness(samples), 'ai');
    const buffer = this.ctx.createBuffer(1, samples.length, SPEAKER_RATE);
    buffer.copyToChannel(samples, 0);
    this.queue.enqueueBuffer(buffer);
    this.pendingBuffers++;
    if (this.state === 'listening') this.set('speaking');
  }

  // ----- websocket -----

  private async connect(resumeHandle: string | null) {
    this.resuming = resumeHandle !== null;
    // A fresh conversation needs a new single-use token; resuming reuses it.
    const stillValid = this.auth && Date.parse(this.auth.expiresAt) - Date.now() > 60_000;
    if (!resumeHandle || !stillValid) {
      this.auth = await backendJson<LiveToken>('/ai/live-token', {}, 15000);
    }
    if (!this.auth?.token) throw new Error('live token unavailable');
    const model = this.auth.model;
    const ws = new WebSocket(`${WS_URL}?access_token=${encodeURIComponent(this.auth.token)}`);
    ws.binaryType = 'arraybuffer';
    this.ws = ws;

    ws.onopen = () => {
      this.send({
        setup: {
          model: `models/${model}`,
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: this.voiceName } } },
          },
          systemInstruction: { parts: [{ text: this.prompt }] },
          contextWindowCompression: { slidingWindow: {} },
          sessionResumption: resumeHandle ? { handle: resumeHandle } : {},
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          ...(this.tools.length ? { tools: [{ functionDeclarations: this.tools }] } : {}),
        },
      });
    };
    ws.onmessage = (event) => {
      try {
        const text =
          typeof event.data === 'string' ? event.data : utf8Decode(new Uint8Array(event.data as ArrayBuffer));
        this.handle(JSON.parse(text));
      } catch {
        // ignore malformed frames
      }
    };
    ws.onerror = () => undefined;
    ws.onclose = (event) => {
      if (this.ws !== ws) return; // replaced by a resumed connection
      if (!this.active) return;
      const reason = event.reason || '';
      this.cleanup();
      this.set('off', event.code === 1000 ? undefined : reason || 'connection closed');
    };
  }

  private send(msg: unknown) {
    const ws = this.ws;
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(msg));
      } catch {
        // socket closing
      }
    }
  }

  private async resume() {
    const handle = this.resumeHandle;
    if (!handle) {
      this.stop();
      return;
    }
    const old = this.ws;
    this.ws = null;
    old?.close();
    this.set('connecting');
    await this.connect(handle);
  }

  private async runTools(calls: { id?: string; name: string; args?: Record<string, unknown> }[]) {
    const functionResponses = [];
    for (const call of calls) {
      let response: Record<string, unknown>;
      try {
        response = await this.cb.onToolCall(call.name, call.args ?? {});
      } catch (err) {
        response = { ok: false, error: err instanceof Error ? err.message : 'failed' };
      }
      functionResponses.push({ id: call.id, name: call.name, response });
    }
    this.lastActivity = Date.now();
    this.send({ toolResponse: { functionResponses } });
  }

  private handle(msg: any) {
    if (msg.setupComplete) {
      this.lastActivity = Date.now();
      this.set('listening');
      if (!this.resuming) {
        this.say(
          this.opening ??
            '(The farmer just opened a live voice call with you. Greet them in a few words.)'
        );
      }
      return;
    }
    if (msg.sessionResumptionUpdate?.newHandle && msg.sessionResumptionUpdate.resumable !== false) {
      this.resumeHandle = msg.sessionResumptionUpdate.newHandle;
      return;
    }
    if (msg.goAway) {
      this.resume();
      return;
    }
    if (msg.toolCall?.functionCalls) {
      this.runTools(msg.toolCall.functionCalls);
      return;
    }
    const sc = msg.serverContent;
    if (!sc) return;

    if (sc.interrupted) {
      this.queue?.clearBuffers();
      this.pendingBuffers = 0;
      this.modelLine = '';
      this.set('listening');
    }
    if (sc.inputTranscription?.text) {
      if (this.modelLine) {
        this.modelLine = '';
        this.userLine = '';
      }
      this.dropModelAudio = false; // farmer spoke: accept the next answer
      this.userLine += sc.inputTranscription.text;
      this.lastActivity = Date.now();
      this.cb.onUserText(this.userLine.trim());
    }
    for (const part of sc.modelTurn?.parts ?? []) {
      if (part.inlineData?.data) {
        this.playPcm(base64ToBytes(part.inlineData.data));
        this.lastActivity = Date.now();
      }
    }
    if (sc.outputTranscription?.text && !this.dropModelAudio) {
      if (!this.modelLine) {
        this.turnUser = this.userLine.trim();
        this.userLine = '';
      }
      this.modelLine += sc.outputTranscription.text;
      this.cb.onModelText(this.modelLine.trim());
    }
    if (sc.turnComplete) {
      const said = this.modelLine.trim();
      if (said && this.turnUser) this.cb.onExchange(this.turnUser, said);
      this.turnUser = '';
      this.modelLine = '';
      this.dropModelAudio = false;
    }
  }

  private cleanup() {
    if (this.idleTimer) clearInterval(this.idleTimer);
    this.idleTimer = null;
    try {
      this.recorder?.clearOnAudioReady();
      this.recorder?.stop();
    } catch {
      // ignore
    }
    this.recorder = null;
    try {
      this.queue?.clearBuffers();
      this.queue?.stop();
    } catch {
      // ignore
    }
    this.queue = null;
    this.ctx?.close().catch(() => undefined);
    this.ctx = null;
    this.pendingBuffers = 0;
    AudioManager.setAudioSessionActivity(false).catch(() => undefined);
    const ws = this.ws;
    this.ws = null;
    try {
      ws?.close(1000, 'bye');
    } catch {
      // ignore
    }
    this.userLine = '';
    this.modelLine = '';
    this.turnUser = '';
  }
}
