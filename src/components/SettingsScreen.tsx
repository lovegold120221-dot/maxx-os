import { useState } from 'react';
import { THINKING_STYLES, type MaxSettings } from '../core/settingsStore';
import { isSecret } from '../core/memoryStore';
import type { ControlMode, Page, ThinkingStyleId, VoiceId } from '../core/types';
import { LinkRow, Note, ScreenHeader, Section, SwitchRow, VoicePicker } from './Parts';
import { getVoice } from '../core/voices';

interface SettingsScreenProps {
  settings: MaxSettings;
  sessionActive: boolean;
  noteCount: number;
  instructions: string;
  onSaveInstructions: (text: string) => boolean;
  onUpdateSettings: (patch: Partial<MaxSettings>) => void;
  onClearConversation: () => void;
  onNavigate: (page: Page) => void;
  onShutdown: () => void;
}

export function SettingsScreen({
  settings,
  sessionActive,
  noteCount,
  instructions,
  onSaveInstructions,
  onUpdateSettings,
  onClearConversation,
  onNavigate,
  onShutdown,
}: SettingsScreenProps) {
  const [draftInst, setDraftInst] = useState(instructions);
  const [savedInst, setSavedInst] = useState(instructions);
  const [refusedInst, setRefusedInst] = useState(false);
  const [confirmAuto, setConfirmAuto] = useState(false);
  const [confirmShutdown, setConfirmShutdown] = useState(false);
  const [clearedToast, setClearedToast] = useState(false);

  const voice = getVoice(settings.voiceId);

  const handleSaveInst = () => {
    if (isSecret(draftInst)) {
      setRefusedInst(true);
      return;
    }
    const ok = onSaveInstructions(draftInst);
    if (ok) {
      setSavedInst(draftInst);
      setRefusedInst(false);
    } else {
      setRefusedInst(true);
    }
  };

  return (
    <div className="min-h-full max-w-2xl mx-auto px-4 sm:px-6 py-4 space-y-4 pb-12">
      <ScreenHeader title="Settings" onBack={() => onNavigate('HOME')} />

      <Section title="Voice & language">
        <VoicePicker
          selected={settings.voiceId}
          disabled={sessionActive}
          onChange={(voiceId: VoiceId) => onUpdateSettings({ voiceId })}
        />
        <div className="pt-2 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[15px] text-[#F3EFE9]">Loudness</span>
            <span className="text-[13px] font-mono-code text-[#B0AAA2] tabular-nums">
              {Math.round(settings.voiceGain * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={2.5}
            step={0.1}
            value={settings.voiceGain}
            onChange={(e) => onUpdateSettings({ voiceGain: Number(e.target.value) })}
            className="w-full accent-[#FF8A3D]"
          />
          <Note>
            {Math.round(settings.voiceGain * 100)}% of normal volume. Very high settings can sound
            rough.
          </Note>
        </div>
        <SwitchRow
          title='"Hey Max"'
          checked={settings.wakeWord}
          onChange={(wakeWord) => onUpdateSettings({ wakeWord })}
        />
        <Note>
          Listens for &quot;Hey Max&quot; while this tab is open using your browser&apos;s speech
          recognition when voice mode is supported.
        </Note>
      </Section>

      <Section title="Thinking">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {THINKING_STYLES.map((t) => {
            const active = t.id === settings.thinkingStyle;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onUpdateSettings({ thinkingStyle: t.id as ThinkingStyleId })}
                className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1C1F24] border-[#FF8A3D]'
                    : 'bg-[#0B0C0E]/50 border-[#F3EFE9]/10 hover:border-[#F3EFE9]/25'
                }`}
              >
                <div className={`text-[14px] font-semibold break-words ${active ? 'text-[#FF8A3D]' : 'text-[#F3EFE9]'}`}>
                  {t.label}
                </div>
                <div className="text-[12px] text-[#B0AAA2] mt-0.5 break-words">{t.detail}</div>
              </button>
            );
          })}
        </div>
        <Note>How carefully Max plans longer tasks. Talking always stays quick.</Note>
      </Section>

      <Section title="Working together">
        <div className="space-y-2">
          <span className="text-[15px] text-[#F3EFE9]">Pause before actions</span>
          <div className="flex flex-wrap gap-2">
            {[
              { ms: 0, label: 'Fast' },
              { ms: 400, label: 'Steady' },
              { ms: 900, label: 'Slow' },
            ].map(({ ms, label }) => {
              const selected = settings.actionDelayMs === ms;
              return (
                <button
                  key={ms}
                  type="button"
                  onClick={() => onUpdateSettings({ actionDelayMs: ms })}
                  className={`px-4 py-1.5 rounded-full text-[13px] font-medium border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#FF8A3D] text-[#0B0C0E] border-[#FF8A3D]'
                      : 'bg-[#0B0C0E]/40 text-[#F3EFE9] border-[#F3EFE9]/15 hover:border-[#F3EFE9]/30'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="space-y-2 pt-2">
          <label htmlFor="custom-inst" className="block text-[14px] text-[#F3EFE9]">
            Custom instructions
          </label>
          <textarea
            id="custom-inst"
            rows={3}
            value={draftInst}
            onChange={(e) => {
              setDraftInst(e.target.value.slice(0, 500));
              setRefusedInst(false);
            }}
            placeholder="Use Taglish and explain each step."
            className="w-full rounded-xl bg-[#0B0C0E] border border-[#F3EFE9]/15 p-3 text-[14px] text-[#F3EFE9] placeholder:text-[#8C867F] focus:outline-none focus:border-[#FF8A3D]"
          />
          <Note>
            {refusedInst
              ? 'Remove private codes and secrets first.'
              : 'Stored locally in your browser and sent when a new session starts.'}
          </Note>
          <button
            type="button"
            disabled={draftInst === savedInst}
            onClick={handleSaveInst}
            className="px-4 py-2 rounded-xl border border-[#F3EFE9]/20 text-[13px] font-medium text-[#F3EFE9] disabled:opacity-40 hover:bg-[#1C1F24] cursor-pointer"
          >
            {draftInst === savedInst ? 'Saved' : 'Save instructions'}
          </button>
        </div>
      </Section>

      <Section title="Max remembers">
        <LinkRow
          title="Notes"
          value={noteCount === 0 ? 'None yet' : String(noteCount)}
          onClick={() => onNavigate('NOTES')}
        />
      </Section>

      <Section title="Safety">
        <label className="flex items-start gap-3 py-1 cursor-pointer">
          <input
            type="radio"
            name="controlMode"
            checked={settings.controlMode === 'APPROVAL'}
            onChange={() => onUpdateSettings({ controlMode: 'APPROVAL' as ControlMode })}
            className="mt-1 accent-[#FF8A3D]"
          />
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-semibold text-[#F3EFE9] break-words">
              Ask me first (recommended)
            </div>
            <Note>
              Max asks before sending messages, making payments, deleting things, changing account
              settings or typing passwords. Payments also need an on-screen Approve tap.
            </Note>
          </div>
        </label>
        <label className="flex items-start gap-3 py-1 cursor-pointer">
          <input
            type="radio"
            name="controlMode"
            checked={settings.controlMode === 'AUTONOMOUS'}
            onChange={() => {
              if (settings.controlMode !== 'AUTONOMOUS') setConfirmAuto(true);
            }}
            className="mt-1 accent-[#FF8A3D]"
          />
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-semibold text-[#F3EFE9] break-words">Full control</div>
            <Note>
              Max acts without asking. Hard blocks still apply for protected screens, permissions,
              and invented passwords.
            </Note>
          </div>
        </label>
      </Section>

      <Section title="Phone control">
        <div className="text-[15px] font-semibold text-[#FF8A3D]">
          {settings.phoneControlOn ? 'On (web simulator)' : 'Off'}
        </div>
        <SwitchRow
          title="Show what I'm doing"
          checked={settings.actionTrail}
          onChange={(actionTrail) => onUpdateSettings({ actionTrail })}
        />
        <SwitchRow
          title="Power input"
          checked={settings.powerInput}
          onChange={(powerInput) => onUpdateSettings({ powerInput })}
        />
        <Note>
          Deterministic SafetyGuard rules and ConfirmationBroker checks run before every tool
          action, even in the browser.
        </Note>
      </Section>

      <Section title="Connections">
        <LinkRow
          title="Max Browser"
          value="Privacy-checked web view"
          onClick={() => onNavigate('BROWSER')}
        />
        <LinkRow
          title="Max Vault"
          value="Passwords saved locally"
          onClick={() => onNavigate('VAULT')}
        />
        <LinkRow
          title="Brains"
          value="Models for Operator, Vision, Studio & Coding"
          onClick={() => onNavigate('BRAINS')}
        />
        <LinkRow
          title="Max OS for Mac"
          value="Desktop orb, captions & DMG kit"
          onClick={() => onNavigate('MACOS')}
        />
      </Section>

      <Section title="Create">
        <LinkRow
          title="Max Studio"
          value="Draw, 3D, documents, sheets & slides"
          onClick={() => onNavigate('STUDIO')}
        />
        <LinkRow
          title="Max Studio · Code"
          value="Files, editor & live web preview"
          onClick={() => onNavigate('CODE')}
        />
      </Section>

      <Section title="Privacy">
        <div className="space-y-2">
          <div className="text-[15px] text-[#F3EFE9]">Auto-clear conversation</div>
          <div className="flex flex-wrap gap-2">
            {[
              { days: 0, label: 'Off' },
              { days: 1, label: '1 day' },
              { days: 7, label: '7 days' },
              { days: 30, label: '30 days' },
            ].map(({ days, label }) => {
              const selected = settings.autoClearDays === days;
              return (
                <button
                  key={days}
                  type="button"
                  onClick={() => onUpdateSettings({ autoClearDays: days })}
                  className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium border cursor-pointer ${
                    selected
                      ? 'bg-[#FF8A3D] text-[#0B0C0E] border-[#FF8A3D]'
                      : 'bg-[#0B0C0E]/40 text-[#F3EFE9] border-[#F3EFE9]/15'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        <LinkRow
          title="Clear conversation"
          value={clearedToast ? 'Cleared' : 'Forget current session'}
          onClick={() => {
            onClearConversation();
            setClearedToast(true);
            setTimeout(() => setClearedToast(false), 2000);
          }}
        />
      </Section>

      <Section title="Account">
        <LinkRow title="Usage" onClick={() => onNavigate('USAGE')} />
      </Section>

      <Section title="Diagnostics">
        <LinkRow title="What Max did last" onClick={() => onNavigate('DIAGNOSTICS')} />
        <SwitchRow
          title="LOW thinking"
          checked={settings.diagLowThinking}
          onChange={(diagLowThinking) => onUpdateSettings({ diagLowThinking })}
        />
      </Section>

      <Section title="Developer">
        <LinkRow
          title="MAX Capability Observer"
          value="Locked"
          onClick={() => onNavigate('OBSERVER')}
        />
      </Section>

      <Section title="System">
        <LinkRow
          title="Shut Down App"
          value="Stop session & turn off wake word"
          onClick={() => setConfirmShutdown(true)}
        />
      </Section>

      <Section title="About">
        <LinkRow title="About Max OS" onClick={() => onNavigate('ABOUT')} />
      </Section>

      {confirmAuto && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="max-menu max-w-md w-full p-6 space-y-4 overflow-hidden">
            <h3 className="font-display text-xl font-semibold text-[#F3EFE9] break-words">
              Give {voice.displayName} full control?
            </h3>
            <Note>
              Max will perform sensitive actions without asking first. Hard blocks still apply for
              enabling accessibility or granting permissions, changing Max OS settings, blind taps on
              secure screens, and invented passwords.
            </Note>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmAuto(false)}
                className="px-4 py-2 rounded-xl text-[14px] text-[#B0AAA2] hover:bg-[#2A2E35] cursor-pointer"
              >
                Keep asking
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmAuto(false);
                  onUpdateSettings({ controlMode: 'AUTONOMOUS' });
                }}
                className="px-4 py-2 rounded-xl bg-[#FF8A3D] text-[#0B0C0E] text-[14px] font-semibold cursor-pointer"
              >
                Give full control
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmShutdown && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="max-menu max-w-md w-full p-6 space-y-4 overflow-hidden">
            <h3 className="font-display text-xl font-semibold text-[#F3EFE9] break-words">
              Shut down Max OS?
            </h3>
            <Note>
              This stops any running session and turns off &quot;Hey Max&quot;. You can start Max
              again any time.
            </Note>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmShutdown(false)}
                className="px-4 py-2 rounded-xl text-[14px] text-[#B0AAA2] hover:bg-[#2A2E35] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmShutdown(false);
                  onShutdown();
                }}
                className="px-4 py-2 rounded-xl bg-[#FF8A8A] text-[#0B0C0E] text-[14px] font-semibold cursor-pointer"
              >
                Shut down
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
