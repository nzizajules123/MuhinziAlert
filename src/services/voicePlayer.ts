/**
 * One shared "read aloud" player for the app (Listen buttons, chat answers).
 * Audio comes from the backend voice (ElevenLabs or Gemini "Kore"), never the phone's voice.
 */
import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import { synthesizeSpeech } from '@/services/elevenlabs';
import { LanguageCode } from '@/types/app';

let current: AudioPlayer | null = null;
let currentDone: (() => void) | null = null;
let requestId = 0;

function release() {
  const player = current;
  current = null;
  if (player) {
    try {
      player.pause();
      player.remove();
    } catch {
      // already released
    }
  }
}

/** Stops whatever is being read aloud. */
export function stopAloud() {
  requestId++;
  release();
  const done = currentDone;
  currentDone = null;
  done?.();
}

/**
 * Reads text aloud with the server voice. `onDone` runs when playback ends, is
 * stopped, or fails. Resolves false if no audio could be produced.
 */
export async function speakAloud(text: string, lang: LanguageCode, onDone?: () => void): Promise<boolean> {
  stopAloud();
  const myRequest = ++requestId;
  currentDone = onDone ?? null;

  try {
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
  } catch {
    // ignore
  }
  const uri = await synthesizeSpeech(text, lang);
  if (myRequest !== requestId) return false; // stopped or replaced while loading
  if (!uri) {
    stopAloud();
    return false;
  }
  try {
    const player = createAudioPlayer({ uri });
    current = player;
    player.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish && current === player) stopAloud();
    });
    player.play();
    return true;
  } catch {
    stopAloud();
    return false;
  }
}
