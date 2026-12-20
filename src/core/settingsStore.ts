import type { ControlMode, ThinkingStyleId, VoiceId } from './types';
import { DEFAULT_VOICE_ID } from './voices';

export interface ThinkingStyleDef {
  id: ThinkingStyleId;
  label: string;
  detail: string;
  level: 'low' | 'medium' | 'high';
}

export const THINKING_STYLES: ThinkingStyleDef[] = [
  { id: 'QUICK', label: 'Quick', detail: 'Fastest. Good for everyday tasks.', level: 'low' },
  { id: 'BALANCED', label: 'Balanced', detail: 'A little slower, better with tricky screens.', level: 'medium' },
  { id: 'DEEP', label: 'Deep', detail: 'Slowest and most careful. Uses more quota.', level: 'high' },
];

export interface MaxSettings {
  onboarded: boolean;
  voiceId: VoiceId;
  controlMode: ControlMode;
  thinkingStyle: ThinkingStyleId;
  actionDelayMs: number;
  voiceGain: number;
  wakeWord: boolean;
  actionTrail: boolean;
  powerInput: boolean;
  autoClearDays: number;
  phoneControlOn: boolean;
  diagLowThinking: boolean;
}

const STORAGE_KEY = 'maxos_agent_settings';

const DEFAULTS: MaxSettings = {
  onboarded: false,
  voiceId: DEFAULT_VOICE_ID,
  controlMode: 'APPROVAL',
  thinkingStyle: 'QUICK',
  actionDelayMs: 0,
  voiceGain: 1.0,
  wakeWord: false,
  actionTrail: true,
  powerInput: false,
  autoClearDays: 0,
  phoneControlOn: true,
  diagLowThinking: false,
};

export function loadSettings(): MaxSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULTS,
      ...parsed,
      actionDelayMs: Math.max(0, Math.min(1000, Number(parsed.actionDelayMs ?? 0))),
      voiceGain: Math.max(1.0, Math.min(2.5, Number(parsed.voiceGain ?? 1.0))),
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(next: MaxSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}
